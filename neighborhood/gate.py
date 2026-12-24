"""ShareSpace 手机端门岗版。启动方式见 README。"""

import argparse
import re
import secrets
from collections import defaultdict
from datetime import date, datetime, timedelta
from http.server import ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from parking import (
    CHINA, HERE, HOURLY_RATE, Handler, RequestError, connect, current_time, number, seed, stamp, transaction,
)


ASSETS = {"": "gate.html", "gate.html": "gate.html", "gate.js": "gate.js", "gate.css": "gate.css",
          "qinghe.svg": "qinghe.svg", "parked-car.svg": "parked-car.svg",
          "sharespace.png": "sharespace.png", "style.css": "style.css", "intro-ad.js": "intro-ad.js", "intro-ad.mp4": "intro-ad.mp4"}
BUFFER = 10
OWNER_PERCENT = 70
CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789"
DEMO_START = datetime(2026, 12, 11, 10, tzinfo=CHINA)
SCHEMA = """
CREATE TABLE IF NOT EXISTS gate_clock (id INTEGER PRIMARY KEY, time TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS gate_spots (
    id TEXT PRIMARY KEY REFERENCES spots(id), physical TEXT NOT NULL, clear_after TEXT
);
CREATE TABLE IF NOT EXISTS gate_rules (
    revision INTEGER PRIMARY KEY, spot TEXT NOT NULL REFERENCES spots(id), effective TEXT NOT NULL,
    owner TEXT NOT NULL REFERENCES users(name), enabled INTEGER NOT NULL, days TEXT NOT NULL,
    opens INTEGER NOT NULL, closes INTEGER NOT NULL, trip_start TEXT, trip_end TEXT
);
CREATE INDEX IF NOT EXISTS gate_rules_by_spot ON gate_rules(spot,effective,revision);
CREATE TABLE IF NOT EXISTS gate_visits (
    code TEXT PRIMARY KEY, spot TEXT NOT NULL REFERENCES spots(id), plate TEXT NOT NULL, building INTEGER NOT NULL,
    entry TEXT NOT NULL, planned TEXT NOT NULL, exit TEXT, paid TEXT, total INTEGER
);
CREATE UNIQUE INDEX IF NOT EXISTS gate_active_spot ON gate_visits(spot) WHERE exit IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS gate_active_plate ON gate_visits(plate) WHERE exit IS NULL;
CREATE TABLE IF NOT EXISTS gate_months (
    month TEXT PRIMARY KEY, settled TEXT NOT NULL, revenue INTEGER NOT NULL,
    pool INTEGER NOT NULL, property INTEGER NOT NULL, visits INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS gate_shares (
    month TEXT NOT NULL REFERENCES gate_months(month), owner TEXT NOT NULL REFERENCES users(name),
    minutes INTEGER NOT NULL, amount INTEGER NOT NULL, PRIMARY KEY(month,owner)
);
"""


def gate_seed(db, demo):
    seed(db)
    db.executescript(SCHEMA)
    with transaction(db, write=True):
        if demo:
            db.execute("INSERT OR IGNORE INTO gate_clock VALUES (1,?)", (stamp(DEMO_START),))
        if db.execute("SELECT 1 FROM gate_spots LIMIT 1").fetchone():
            return
        now = DEMO_START if demo else current_time()
        # For the classroom scenario, the sample owners opened their spots at the start of the month.
        effective = now.replace(day=1, hour=0, minute=0) if demo else now
        for row in db.execute("SELECT * FROM spots ORDER BY id").fetchall():
            physical = "empty" if demo and row["id"] in {"A-01", "A-02", "A-03", "B-01", "C-01"} else "unknown"
            db.execute("INSERT INTO gate_spots VALUES (?,?,NULL)", (row["id"], physical))
            opens, closes = row["opens"], row["closes"]
            if demo and row["id"] in {"A-01", "A-02", "A-03"}:
                opens, closes = {"A-01": (540, 660), "A-02": (540, 720), "A-03": (540, 735)}[row["id"]]
            insert_rule(db, row["id"], effective, dict(row) | {"opens": opens, "closes": closes,
                                                             "trip_start": None, "trip_end": None})


def insert_rule(db, spot, now, rule):
    db.execute(
        "INSERT INTO gate_rules (spot,effective,owner,enabled,days,opens,closes,trip_start,trip_end) "
        "VALUES (?,?,?,?,?,?,?,?,?)",
        (spot, stamp(now), *(rule[key] for key in
          ("owner", "enabled", "days", "opens", "closes", "trip_start", "trip_end"))),
    )


def rows(db):
    return [dict(row) for row in db.execute(
        "SELECT g.*,s.zone,s.building,r.owner,r.enabled,r.days,r.opens,r.closes,r.trip_start,r.trip_end "
        "FROM gate_spots g JOIN spots s ON s.id=g.id JOIN gate_rules r ON r.revision="
        "(SELECT revision FROM gate_rules WHERE spot=g.id ORDER BY effective DESC,revision DESC LIMIT 1) "
        "ORDER BY g.id"
    )]


def intervals(rule, start, end):
    if not rule["enabled"] or start >= end:
        return []
    window = []
    day = start.replace(hour=0, minute=0, second=0, microsecond=0)
    while day < end:
        day_text = day.date().isoformat()
        tomorrow = day + timedelta(days=1)
        if rule["trip_start"] and rule["trip_start"] <= day_text <= rule["trip_end"]:
            left, right = day, tomorrow
        elif str(day.weekday()) in rule["days"]:
            left = day + timedelta(minutes=rule["opens"])
            right = day + timedelta(minutes=rule["closes"])
        else:
            day = tomorrow
            continue
        left, right = max(left, start), min(right, end)
        if left < right:
            if window and window[-1][1] == left:
                window[-1] = (window[-1][0], right)
            else:
                window.append((left, right))
        day = tomorrow
    return window


def open_end(spot, now):
    windows = intervals(spot, now, now + timedelta(days=92))
    return windows[0][1] if windows and windows[0][0] == now else None


def same_minute(value):
    return value.replace(second=0, microsecond=0)


def ensure_property(identity):
    if identity["role"] != "property":
        raise RequestError("此操作需由物业确认。", 403)


def find_spot(db, data, identity):
    spot = next((row for row in rows(db) if row["id"] == data.get("spot")), None)
    if not spot or (identity["role"] == "owner" and identity["name"] != spot["owner"]):
        raise RequestError("找不到该车位或无权管理。", 404)
    return spot


def public_visit(visit, property_view=False):
    fields = ("code", "spot", "plate", "entry", "planned", "exit", "paid", "total")
    result = {field: visit[field] for field in fields}
    if not property_view:
        result["plate"] = "•••" + result["plate"][-3:]
    return result


def new_parking_code(db):
    # Called inside the admission write transaction. Keep historical codes unique too.
    for _ in range(64):
        code = "".join(secrets.choice(CODE_ALPHABET) for _ in range(6))
        if not (any(c.isupper() for c in code) and any(c.islower() for c in code)
                and any(c.isdigit() for c in code)):
            continue
        if not db.execute("SELECT 1 FROM gate_visits WHERE code=?", (code,)).fetchone():
            return code
    raise RequestError("暂时无法生成停车码，请重新派位。", 503)


def find_visit(db, code):
    key = str(code).strip()
    if re.fullmatch(r"[0-9a-fA-F]{24}", key):
        key = key.upper()  # Legacy parking codes only.
    visit = db.execute("SELECT * FROM gate_visits WHERE code=?", (key,)).fetchone()
    if visit is None:
        raise RequestError("未找到停车单，请核对停车码和字母大小写。", 404)
    return visit


def day_range(raw):
    if not isinstance(raw, str):
        raise RequestError("请选择有效的日期。")
    try:
        result = date.fromisoformat(raw)
        if result.isoformat() == raw:
            return result
    except ValueError:
        pass
    raise RequestError("请选择有效的日期。")


def month_bounds(month):
    try:
        first = datetime.strptime(str(month), "%Y-%m").replace(tzinfo=CHINA)
        if first.strftime("%Y-%m") != month:
            raise ValueError
        last = (first + timedelta(days=32)).replace(day=1)
    except (ValueError, OverflowError):
        raise RequestError("请选择有效的结算月份。") from None
    return first, last


def allocate(weights, pool):
    denominator = sum(weights.values())
    if not denominator:
        return {owner: 0 for owner in weights}
    parts = {owner: divmod(minutes * pool, denominator) for owner, minutes in weights.items()}
    amounts = {owner: part[0] for owner, part in parts.items()}
    remainder = pool - sum(amounts.values())
    for owner in sorted(parts, key=lambda key: (-parts[key][1], key))[:remainder]:
        amounts[owner] += 1
    return amounts


def month_report(db, month, now):
    first, last = month_bounds(month)
    snapshot = db.execute("SELECT * FROM gate_months WHERE month=?", (month,)).fetchone()
    if snapshot:
        return dict(snapshot) | {"final": True, "shares": [dict(row) for row in db.execute(
            "SELECT owner,minutes,amount FROM gate_shares WHERE month=? ORDER BY owner", (month,)
        )]}
    weights = {row["name"]: 0 for row in db.execute("SELECT name FROM users WHERE role='owner' ORDER BY name")}
    history = defaultdict(list)
    for row in db.execute("SELECT * FROM gate_rules WHERE effective<? ORDER BY spot,effective,revision", (stamp(last),)):
        history[row["spot"]].append(row)
    for revisions in history.values():
        for index, rule in enumerate(revisions):
            end = datetime.fromisoformat(revisions[index + 1]["effective"]) if index + 1 < len(revisions) else last
            start = datetime.fromisoformat(rule["effective"])
            for left, right in intervals(rule, max(first, start), min(last, end, now)):
                weights[rule["owner"]] += int((right - left).total_seconds() // 60)
    revenue, visits = db.execute(
        "SELECT COALESCE(SUM(total),0),COUNT(*) FROM gate_visits WHERE paid>=? AND paid<?",
        (stamp(first), stamp(last)),
    ).fetchone()
    pool = (revenue * OWNER_PERCENT + 50) // 100
    shares = allocate(weights, pool)
    return {"month": month, "settled": None, "final": False, "closed": now >= last, "revenue": revenue,
            "pool": pool, "property": revenue - pool, "visits": visits,
            "shares": [{"owner": owner, "minutes": minutes, "amount": shares[owner]}
                       for owner, minutes in weights.items()]}


class GateHandler(Handler):
    def do_GET(self):
        path = urlsplit(self.path).path.lstrip("/")
        if path.startswith("api/"):
            self.api(path, {})
            return
        if path not in ASSETS:
            self.send_error(404)
            return
        target = HERE / ASSETS[path]
        content = target.read_bytes()
        self.send_response(200)
        mime = {".svg": "image/svg+xml", ".png": "image/png", ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".mp4": "video/mp4"}[target.suffix]
        self.send_header("Content-Type", mime if target.suffix in (".mp4", ".png") else mime + "; charset=utf-8")
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def dispatch(self, db, path, data):
        if path == "api/login" and self.command == "POST" and self.server.demo:
            login = str(data.get("username", "")).strip().lower()
            aliases = {"pro": ("pro123", "property", "Property2026"),
                       "own": ("own123", "owner01", "Owner2026")}
            if login in aliases:
                short_password, username, password = aliases[login]
                if data.get("password") != short_password:
                    raise RequestError("账号或密码不正确。", 401)
                data = {"username": username, "password": password}
            elif login in ("property", "owner01"):
                raise RequestError("请用新版课堂演示账号 pro 或 own 登录。", 401)
        if path in ("api/login", "api/logout"):
            return super().dispatch(db, path, data)
        identity, _ = self.identity(db)
        now = (datetime.fromisoformat(db.execute("SELECT time FROM gate_clock WHERE id=1").fetchone()["time"])
               if self.server.demo else same_minute(current_time()))
        if path == "api/site" and self.command == "GET":
            return {"identity": identity, "now": stamp(now), "demo": self.server.demo}, None
        if self.command == "POST" and path in ("api/ticket", "api/pay"):
            visit = find_visit(db, data.get("code"))
            if path == "api/pay" and not visit["paid"]:
                if not visit["exit"]:
                    raise RequestError("请先由物业确认离场时间。", 409)
                db.execute("UPDATE gate_visits SET paid=? WHERE code=?", (stamp(now), visit["code"]))
            return public_visit(find_visit(db, visit["code"])), None
        if not identity:
            raise RequestError("请先登录。", 401)
        if path == "api/dashboard" and self.command == "GET":
            return self.dashboard(db, identity, now), None
        if self.command != "POST":
            raise RequestError("未找到该操作。", 404)
        if path == "api/report":
            report = month_report(db, data.get("month"), now)
            if identity["role"] == "owner":
                report["shares"] = [share for share in report["shares"] if share["owner"] == identity["name"]]
            return report, None
        if path == "api/rule":
            return self.rule(db, identity, now, data), None
        ensure_property(identity)
        return self.property_action(db, now, path, data), None

    def dashboard(self, db, identity, now):
        day = now.replace(hour=0, minute=0)
        spots = rows(db)
        if identity["role"] == "owner":
            spots = [spot for spot in spots if spot["owner"] == identity["name"]]
        for spot in spots:
            end = open_end(spot, now)
            spot["until"] = stamp(end) if end else None
            spot["windows"] = [[stamp(left), stamp(right)] for left, right in intervals(spot, day, day + timedelta(days=1))]
        result = {"spots": spots, "identity": identity, "now": stamp(now), "demo": self.server.demo}
        if identity["role"] == "property":
            result["visits"] = [public_visit(row, True) for row in db.execute(
                "SELECT * FROM gate_visits ORDER BY entry DESC, rowid DESC"
            )]
            result["owners"] = [row["name"] for row in db.execute("SELECT name FROM users WHERE role='owner' ORDER BY name")]
        return result

    def rule(self, db, identity, now, data):
        spot = find_spot(db, data, identity)
        if not spot["enabled"]:
            raise RequestError("请先由物业启用共享授权。", 409)
        days = data.get("days")
        if not isinstance(days, list) or any(type(day) is not int or not 0 <= day <= 6 for day in days):
            raise RequestError("请选择有效的星期。")
        spot["days"] = "".join(str(day) for day in sorted(set(days)))
        spot["opens"] = number(data.get("opens"), 0, 1439, "开放时间")
        spot["closes"] = number(data.get("closes"), spot["opens"] + 1, 1440, "结束时间")
        start, end = data.get("tripStart"), data.get("tripEnd")
        if start or end:
            start, end = day_range(start), day_range(end)
            if not start <= end <= now.date() + timedelta(days=365) or (end - start).days > 30:
                raise RequestError("请选择一年内、最长 31 天的整天出游时段。")
            if end < now.date() and (str(start), str(end)) != (spot["trip_start"], spot["trip_end"]):
                raise RequestError("请选择尚未结束的出游日期。")
            spot["trip_start"], spot["trip_end"] = str(start), str(end)
        else:
            spot["trip_start"], spot["trip_end"] = None, None
        current = db.execute("SELECT planned FROM gate_visits WHERE spot=? AND exit IS NULL", (spot["id"],)).fetchone()
        if current:
            deadline = max(now + timedelta(minutes=BUFFER), datetime.fromisoformat(current["planned"]) + timedelta(minutes=BUFFER))
            if not any(left == now and right == deadline for left, right in intervals(spot, now, deadline)):
                raise RequestError("有访客正在使用这个车位，无法缩短当前开放时段。请联系物业。", 409)
        insert_rule(db, spot["id"], now, spot)
        return {"ok": True}

    def property_action(self, db, now, path, data):
        if path == "api/clock" and self.server.demo:
            minutes = number(data.get("minutes"), 1, 45 * 1440, "演示时间步长")
            db.execute("UPDATE gate_clock SET time=? WHERE id=1", (stamp(now + timedelta(minutes=minutes)),))
            return {"ok": True}
        if path == "api/settle":
            report = month_report(db, data.get("month"), now)
            if report["final"]:
                return report
            if not report["closed"]:
                raise RequestError("月份结束后才能确认结算。", 409)
            if report["pool"] and not any(share["minutes"] for share in report["shares"]):
                raise RequestError("本月有实收但没有有效开放时长，请先由物业对账。", 409)
            db.execute("INSERT INTO gate_months VALUES (?,?,?,?,?,?)",
                       (report["month"], stamp(now), report["revenue"], report["pool"], report["property"], report["visits"]))
            db.executemany("INSERT INTO gate_shares VALUES (?,?,?,?)", [
                (report["month"], share["owner"], share["minutes"], share["amount"]) for share in report["shares"]
            ])
            return month_report(db, report["month"], now)
        if path == "api/exit":
            visit = find_visit(db, data.get("code"))
            if not visit["exit"]:
                minutes = int((now - datetime.fromisoformat(visit["entry"])).total_seconds() // 60)
                if minutes < 0:
                    raise RequestError("离场时间不能早于入场。", 409)
                total = (minutes * HOURLY_RATE + 30) // 60
                db.execute("UPDATE gate_visits SET exit=?,total=? WHERE code=?", (stamp(now), total, visit["code"]))
                db.execute("UPDATE gate_spots SET physical='clearing',clear_after=? WHERE id=?",
                           (stamp(now + timedelta(minutes=BUFFER)), visit["spot"]))
            return public_visit(find_visit(db, visit["code"]), True)
        if path not in ("api/physical", "api/registry", "api/admit"):
            raise RequestError("未找到该操作。", 404)
        spot = find_spot(db, data, {"role": "property"})
        spot_id = spot["id"]
        if path == "api/physical":
            desired = data.get("state")
            if desired not in ("empty", "unknown") or spot["physical"] == "occupied":
                raise RequestError("在停车位请先登记离场。", 409)
            if spot["physical"] == "clearing" and (desired != "empty" or stamp(now) < spot["clear_after"]):
                raise RequestError("清场缓冲结束后，才可现场确认空位。", 409)
            db.execute("UPDATE gate_spots SET physical=?,clear_after=NULL WHERE id=?", (desired, spot_id))
            return {"ok": True}
        if path == "api/registry":
            if spot["physical"] in ("occupied", "clearing"):
                raise RequestError("请在车辆离场且车位释放后修改归属或授权。", 409)
            owner = str(data.get("owner"))
            enabled = number(data.get("enabled"), 0, 1, "共享授权")
            if not db.execute("SELECT 1 FROM users WHERE name=? AND role='owner'", (owner,)).fetchone():
                raise RequestError("请选择已有业主账号。")
            if owner != spot["owner"]:
                all_spots = rows(db)
                if sum(row["owner"] == owner for row in all_spots) >= 3:
                    raise RequestError("每位业主最多绑定三个车位。", 409)
                spot.update(owner=owner, days="", trip_start=None, trip_end=None)
                db.execute("UPDATE gate_spots SET physical='unknown' WHERE id=?", (spot_id,))
            spot["enabled"] = enabled
            insert_rule(db, spot_id, now, spot)
            return {"ok": True}
        return self.admit(db, now, spot, data)

    def admit(self, db, now, spot, data):
        plate = str(data.get("plate") or "").strip().upper()
        if not 2 <= len(plate) <= 16 or any(not (char.isalnum() or char == "-") for char in plate):
            raise RequestError("请登记有效车牌。演示时可以使用 DEMO001。")
        minutes = number(data.get("minutes"), 1, 1440, "预计停留时长")
        building = number(data.get("building"), 0, 3, "来访楼栋")
        planned = now + timedelta(minutes=minutes)
        available_until = open_end(spot, now)
        if (spot["physical"] != "empty" or not available_until or
                available_until < planned + timedelta(minutes=BUFFER) or data.get("confirmed") is not True):
            raise RequestError("请核实车位已空，且共享时段覆盖预计停留和清场缓冲。", 409)
        if db.execute("SELECT 1 FROM gate_visits WHERE plate=? AND exit IS NULL", (plate,)).fetchone():
            raise RequestError("这辆车已有进行中的停车单。", 409)
        code = new_parking_code(db)
        db.execute("INSERT INTO gate_visits (code,spot,plate,building,entry,planned) VALUES (?,?,?,?,?,?)",
                   (code, spot["id"], plate, building, stamp(now), stamp(planned)))
        db.execute("UPDATE gate_spots SET physical='occupied' WHERE id=?", (spot["id"],))
        return public_visit(find_visit(db, code), True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--bind", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8768)
    parser.add_argument("--demo", action="store_true")
    parser.add_argument("--database", type=Path)
    parser.add_argument("--secure-cookie", action="store_true")
    args = parser.parse_args()
    database = args.database or HERE / ("gate-demo.sqlite3" if args.demo else "gate.sqlite3")
    db = connect(database)
    try:
        db.execute("PRAGMA journal_mode=WAL")
        gate_seed(db, args.demo)
    finally:
        db.close()
    with ThreadingHTTPServer((args.bind, args.port), GateHandler) as server:
        server.database, server.demo, server.secure_cookie = database, args.demo, args.secure_cookie
        print(f"ShareSpace 门岗版 · http://{args.bind}:{server.server_port}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()

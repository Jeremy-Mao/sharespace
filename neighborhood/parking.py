"""ShareSpace 小区演示服务器。仅使用 Python 标准库。"""

import argparse
import hashlib
import hmac
import json
import re
import secrets
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


HERE = Path(__file__).resolve().parent
CHINA = timezone(timedelta(hours=8))
MAX_MINUTES = 24 * 60
HOURLY_RATE = 1000
ASSETS = {"": "index.html", "index.html": "index.html", "app.js": "app.js", "sharespace.png": "sharespace.png", "style.css": "style.css"}
SCHEMA = """
CREATE TABLE IF NOT EXISTS users (name TEXT PRIMARY KEY, secret TEXT NOT NULL, role TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY, username TEXT NOT NULL REFERENCES users(name), expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS spots (
    id TEXT PRIMARY KEY, zone TEXT NOT NULL, building INTEGER NOT NULL, owner TEXT NOT NULL REFERENCES users(name),
    enabled INTEGER NOT NULL DEFAULT 1, days TEXT NOT NULL, opens INTEGER NOT NULL, closes INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS closures (
    id INTEGER PRIMARY KEY, spot TEXT NOT NULL REFERENCES spots(id), start TEXT NOT NULL, end TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS bookings (
    code TEXT PRIMARY KEY, spot TEXT NOT NULL REFERENCES spots(id), owner TEXT NOT NULL REFERENCES users(name),
    start TEXT NOT NULL, end TEXT NOT NULL, total INTEGER NOT NULL, owner_share INTEGER NOT NULL,
    hourly INTEGER NOT NULL, percent INTEGER NOT NULL, cancelled INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS booking_slots ON bookings(spot, cancelled, start, end);
CREATE TABLE IF NOT EXISTS pricing (id INTEGER PRIMARY KEY CHECK(id = 1), hourly INTEGER NOT NULL, percent INTEGER NOT NULL);
"""


class RequestError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


def current_time():
    return datetime.now(CHINA)


def stamp(value):
    return value.isoformat(timespec="minutes")


def date_time(value):
    if not isinstance(value, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}", value):
        raise RequestError("请选择有效的日期和时间。")
    try:
        return datetime.fromisoformat(value).replace(tzinfo=CHINA)
    except ValueError:
        raise RequestError("请选择有效的日期和时间。") from None


def number(value, minimum, maximum, label):
    if type(value) is not int or not minimum <= value <= maximum:
        raise RequestError(f"{label}超出允许范围。")
    return value


def visit_window(data):
    start = date_time(data.get("start"))
    minutes = number(data.get("minutes"), 1, MAX_MINUTES, "停留时长")
    now = current_time()
    if not now < start <= now + timedelta(days=30):
        raise RequestError("请选择未来 30 天内的到达时间。")
    return start, start + timedelta(minutes=minutes), minutes


def password_hash(password, salt):
    return hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 200_000).hex()


def create_user(db, username, password, role):
    salt = secrets.token_bytes(16)
    db.execute("INSERT INTO users VALUES (?, ?, ?)", (username, salt.hex() + ":" + password_hash(password, salt), role))


def connect(path):
    db = sqlite3.connect(path, isolation_level=None, timeout=10)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys = ON")
    return db


@contextmanager
def transaction(db, write=False):
    db.execute("BEGIN IMMEDIATE" if write else "BEGIN")
    try:
        yield
        db.commit()
    except BaseException:
        db.rollback()
        raise


def seed(db):
    db.executescript(SCHEMA)
    with transaction(db, write=True):
        if db.execute("SELECT 1 FROM users LIMIT 1").fetchone():
            db.execute("UPDATE pricing SET hourly=? WHERE hourly<>?", (HOURLY_RATE, HOURLY_RATE))
            return
        create_user(db, "property", "Property2026", "property")
        with (HERE / "spots.json").open(encoding="utf-8") as file:
            spots = json.load(file)
        for owner in sorted({spot["owner"] for spot in spots}):
            create_user(db, owner, "Owner2026", "owner")
        db.executemany(
            "INSERT INTO spots (id, zone, building, owner, days, opens, closes) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [(spot["id"], spot["zone"], spot["building"], spot["owner"], "01234",
              8 * 60 + (index % 3) * 30, 18 * 60 + (index % 4) * 30) for index, spot in enumerate(spots)],
        )
        db.execute("INSERT INTO pricing VALUES (1, ?, 70)", (HOURLY_RATE,))


def overlaps(db, table, spot, start, end):
    if table == "bookings":
        sql = "SELECT 1 FROM bookings WHERE spot=? AND cancelled=0 AND start<? AND end>? LIMIT 1"
    else:
        sql = "SELECT 1 FROM closures WHERE spot=? AND start<? AND end>? LIMIT 1"
    return db.execute(sql, (spot, stamp(end), stamp(start))).fetchone() is not None


def covers(start, end, days, opens, closes):
    while start < end:
        midnight = start.replace(hour=0, minute=0)
        next_day = midnight + timedelta(days=1)
        segment_end = min(end, next_day)
        if (str(start.weekday()) not in days or
                start < midnight + timedelta(minutes=opens) or
                segment_end > midnight + timedelta(minutes=closes)):
            return False
        start = next_day
    return True


def available(db, spot, start, end):
    return (spot["enabled"] and covers(start, end, spot["days"], spot["opens"], spot["closes"])
            and not overlaps(db, "closures", spot["id"], start, end)
            and not overlaps(db, "bookings", spot["id"], start, end))


def pricing(db):
    return dict(db.execute("SELECT hourly, percent FROM pricing WHERE id=1").fetchone())


def quote(minutes, rate):
    return (minutes * rate["hourly"] + 30) // 60


def public_spot(spot):
    return {key: spot[key] for key in ("id", "zone", "building")}


def order_details(row, private=False):
    fields = ("code", "spot", "start", "end", "total", "cancelled")
    result = {key: row[key] for key in fields}
    if private:
        result.update(owner=row["owner"], ownerShare=row["owner_share"], propertyShare=row["total"] - row["owner_share"])
    result["complete"] = row["end"] <= stamp(current_time())
    result["canCancel"] = not row["cancelled"] and row["start"] > stamp(current_time())
    return result


def get_order(db, code):
    if not isinstance(code, str):
        raise RequestError("请输入预约查询码。")
    row = db.execute("SELECT * FROM bookings WHERE code=?", (code.strip().upper(),)).fetchone()
    if row is None:
        raise RequestError("未找到该预约，请核对查询码。", 404)
    return row


def get_managed_spot(db, identity, spot_id):
    spot = db.execute("SELECT * FROM spots WHERE id=?", (str(spot_id),)).fetchone()
    if spot is None or (identity["role"] == "owner" and spot["owner"] != identity["name"]):
        raise RequestError("该车位不在你的管理范围。", 404)
    return spot


def dashboard(db, identity):
    owner = identity["role"] == "owner"
    where, args = (" WHERE owner=?", (identity["name"],)) if owner else ("", ())
    spots = [dict(row) for row in db.execute("SELECT * FROM spots" + where + " ORDER BY id", args)]
    for spot in spots:
        spot["closures"] = [dict(row) for row in db.execute(
            "SELECT id,start,end FROM closures WHERE spot=? AND end>? ORDER BY start", (spot["id"], stamp(current_time()))
        )]
    orders = [order_details(row, private=True) for row in db.execute(
        "SELECT * FROM bookings" + where + " ORDER BY start DESC", args
    )]
    result = {"identity": identity, "spots": spots, "orders": orders, "pricing": pricing(db)}
    if not owner:
        result["owners"] = [row["name"] for row in db.execute("SELECT name FROM users WHERE role='owner' ORDER BY name")]
    return result


class Handler(BaseHTTPRequestHandler):
    def reply(self, status, value, cookie=None):
        content = json.dumps(value, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(content)))
        if cookie:
            self.send_header("Set-Cookie", cookie)
        self.end_headers()
        self.wfile.write(content)

    def do_GET(self):
        path = urlsplit(self.path).path.lstrip("/")
        if path.startswith("api/"):
            self.api(path, {})
            return
        if path not in ASSETS:
            self.send_error(404)
            return
        file = HERE / ASSETS[path]
        content = file.read_bytes()
        mime = {".png": "image/png", ".html": "text/html", ".css": "text/css", ".js": "text/javascript"}[file.suffix]
        self.send_response(200)
        self.send_header("Content-Type", mime if file.suffix == ".png" else mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def do_POST(self):
        path = urlsplit(self.path).path.lstrip("/")
        if not path.startswith("api/"):
            self.send_error(404)
            return
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if self.headers.get_content_type() != "application/json" or not 0 < size <= 16_384:
                raise ValueError
            data = json.loads(self.rfile.read(size))
            if not isinstance(data, dict):
                raise ValueError
        except (ValueError, UnicodeError):
            self.reply(400, {"error": "请求格式无效。"})
            return
        self.api(path, data)

    def identity(self, db):
        cookie = SimpleCookie(self.headers.get("Cookie", ""))
        token = cookie["ss_session"].value if "ss_session" in cookie else ""
        row = db.execute(
            "SELECT users.name,users.role FROM sessions JOIN users ON users.name=sessions.username "
            "WHERE token=? AND expires>?", (token, int(current_time().timestamp()))
        ).fetchone()
        return (dict(row) if row else None), token

    def api(self, path, data):
        db = connect(self.server.database)
        try:
            with transaction(db, write=self.command == "POST" and path != "api/search"):
                result, cookie = self.dispatch(db, path, data)
            self.reply(200, result, cookie)
        except RequestError as error:
            self.reply(error.status, {"error": str(error)})
        except sqlite3.OperationalError as error:
            if "locked" not in str(error):
                raise
            self.reply(503, {"error": "系统正在处理其他预约，请稍后重试。"})
        finally:
            db.close()

    def dispatch(self, db, path, data):
        identity, token = self.identity(db)
        if self.command == "GET":
            if path == "api/site":
                spots = [public_spot(row) for row in db.execute("SELECT * FROM spots ORDER BY id")]
                return {"spots": spots, "identity": identity, "now": stamp(current_time())}, None
            if path == "api/dashboard" and identity:
                return dashboard(db, identity), None
            raise RequestError("页面不可用或需要登录。", 401 if path == "api/dashboard" else 404)
        if path == "api/login":
            username, password = data.get("username"), data.get("password")
            if not isinstance(username, str) or not isinstance(password, str) or len(password) > 256:
                raise RequestError("请输入账号和密码。")
            row = db.execute("SELECT * FROM users WHERE name=?", (username.strip().lower(),)).fetchone()
            salt, expected = row["secret"].split(":") if row else ("00" * 16, "0" * 64)
            if not hmac.compare_digest(password_hash(password, bytes.fromhex(salt)), expected) or row is None:
                raise RequestError("账号或密码不正确。", 401)
            now = int(current_time().timestamp())
            db.execute("DELETE FROM sessions WHERE token=? OR expires<=?", (token, now))
            token = secrets.token_urlsafe(32)
            db.execute("INSERT INTO sessions VALUES (?, ?, ?)", (token, row["name"], now + 28_800))
            return {"identity": {"name": row["name"], "role": row["role"]}}, self.cookie(token, 28_800)
        if path == "api/logout":
            db.execute("DELETE FROM sessions WHERE token=?", (token,))
            return {}, self.cookie("", 0)
        if path in ("api/search", "api/book"):
            return self.visit(db, path, data), None
        if path in ("api/lookup", "api/cancel"):
            row = get_order(db, data.get("code"))
            if path == "api/cancel" and not row["cancelled"]:
                if row["start"] <= stamp(current_time()):
                    raise RequestError("预约已开始，无法取消。", 409)
                db.execute("UPDATE bookings SET cancelled=1 WHERE code=?", (row["code"],))
                row = get_order(db, row["code"])
            return order_details(row), None
        if not identity:
            raise RequestError("请先登录。", 401)
        return self.manage(db, identity, path, data), None

    def cookie(self, token, age):
        secure = "; Secure" if self.server.secure_cookie else ""
        return f"ss_session={token}; HttpOnly; SameSite=Strict; Path=/; Max-Age={age}{secure}"

    def visit(self, db, path, data):
        start, end, minutes = visit_window(data)
        building = number(data.get("building", 0), 0, 3, "优先楼栋")
        rate = pricing(db)
        total = quote(minutes, rate)
        if path == "api/search":
            rows = [row for row in db.execute("SELECT * FROM spots ORDER BY id") if available(db, row, start, end)]
            rows.sort(key=lambda row: (abs(row["building"] - building) if building else 0, row["id"]))
            return {
                "start": stamp(start), "end": stamp(end), "total": total,
                "spots": [public_spot(row) for row in rows],
            }
        spot = db.execute("SELECT * FROM spots WHERE id=?", (str(data.get("spot")),)).fetchone()
        if spot is None or not available(db, spot, start, end):
            raise RequestError("该车位的时段已变化，请重新选择。", 409)
        if data.get("quotedTotal") != total:
            raise RequestError("费用已更新，请重新查询后确认。", 409)
        code = secrets.token_hex(12).upper()
        share = (total * rate["percent"] + 50) // 100
        db.execute(
            "INSERT INTO bookings (code,spot,owner,start,end,total,owner_share,hourly,percent) VALUES (?,?,?,?,?,?,?,?,?)",
            (code, spot["id"], spot["owner"], stamp(start), stamp(end), total, share, rate["hourly"], rate["percent"])
        )
        return order_details(get_order(db, code))

    def manage(self, db, identity, path, data):
        if path in ("api/pricing", "api/spot"):
            if identity["role"] != "property":
                raise RequestError("此操作需要物业账号。", 403)
            if path == "api/pricing":
                percent = number(data.get("percent"), 0, 100, "业主分成比例")
                db.execute("UPDATE pricing SET percent=?", (percent,))
                return {"ok": True}
            spot = get_managed_spot(db, identity, data.get("spot"))
            owner = str(data.get("owner"))
            if not db.execute("SELECT 1 FROM users WHERE name=? AND role='owner'", (owner,)).fetchone():
                raise RequestError("请选择有效的业主账号。")
            enabled = number(data.get("enabled"), 0, 1, "车位状态")
            if owner != spot["owner"]:
                for username, limit in ((owner, 3), (spot["owner"], 1)):
                    count = db.execute("SELECT COUNT(*) FROM spots WHERE owner=?", (username,)).fetchone()[0]
                    if count == limit:
                        raise RequestError("每位业主须保留 1–3 个车位。")
            if (not enabled or owner != spot["owner"]) and db.execute(
                "SELECT 1 FROM bookings WHERE spot=? AND end>? AND cancelled=0", (spot["id"], stamp(current_time()))
            ).fetchone():
                raise RequestError("该车位还有有效预约，暂无法停用或改绑。", 409)
            db.execute("UPDATE spots SET owner=?,enabled=? WHERE id=?", (owner, enabled, spot["id"]))
            return {"ok": True}
        if path == "api/schedule":
            spot_ids = data.get("spots")
            if not isinstance(spot_ids, list) or not 1 <= len(spot_ids) <= 25:
                raise RequestError("请选择要应用排期的车位。")
            days = data.get("days")
            if not isinstance(days, list) or any(type(day) is not int or not 0 <= day <= 6 for day in days):
                raise RequestError("请选择有效的星期。")
            days = "".join(str(day) for day in sorted(set(days)))
            opens = number(data.get("opens"), 0, 1439, "开放时间")
            closes = number(data.get("closes"), opens + 1, 1440, "结束时间")
            for spot_id in spot_ids:
                spot = get_managed_spot(db, identity, spot_id)
                orders = db.execute("SELECT start,end FROM bookings WHERE spot=? AND end>? AND cancelled=0",
                                    (spot["id"], stamp(current_time())))
                if any(not covers(datetime.fromisoformat(row["start"]), datetime.fromisoformat(row["end"]),
                                  days, opens, closes) for row in orders):
                    raise RequestError(f'{spot["id"]} 已有预约，新排期会与其冲突。', 409)
                db.execute("UPDATE spots SET days=?,opens=?,closes=? WHERE id=?", (days, opens, closes, spot["id"]))
            return {"ok": True}
        if path in ("api/close", "api/reopen"):
            spot = get_managed_spot(db, identity, data.get("spot"))
            if path == "api/reopen":
                closure_id = number(data.get("id"), 1, 2**53 - 1, "关闭记录编号")
                db.execute("DELETE FROM closures WHERE spot=? AND id=?", (spot["id"], closure_id))
                return {"ok": True}
            start, end = date_time(data.get("start")), date_time(data.get("end"))
            if end <= max(start, current_time()):
                raise RequestError("结束时间须晚于开始时间和当前时间。")
            if overlaps(db, "bookings", spot["id"], start, end):
                raise RequestError("这个时段已经有人预约，暂无法关闭。", 409)
            db.execute("INSERT INTO closures (spot,start,end) VALUES (?,?,?)", (spot["id"], stamp(start), stamp(end)))
            return {"ok": True}
        raise RequestError("未找到该操作。", 404)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--bind", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8766)
    parser.add_argument("--database", type=Path, default=HERE / "demo.sqlite3")
    parser.add_argument("--secure-cookie", action="store_true", help="通过 HTTPS 访问时启用 Secure Cookie")
    args = parser.parse_args()
    db = connect(args.database)
    try:
        db.execute("PRAGMA journal_mode=WAL")
        seed(db)
    finally:
        db.close()
    with ThreadingHTTPServer((args.bind, args.port), Handler) as server:
        server.database = args.database
        server.secure_cookie = args.secure_cookie
        print(f"ShareSpace 小区版 · http://{args.bind}:{server.server_port}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()

"use strict";

// GitHub Pages runs this classroom simulation using only this browser's storage.
(() => {
  const key = "sharespace-mobile-demo-v1";
  const sessionKey = key + "-role";
  const initial = Date.parse("2026-12-11T10:00:00+08:00");
  const minute = 60000, day = 1440 * minute;
  const iso = (value) => new Date(value + 8 * 60 * minute).toISOString().slice(0, 16) + "+08:00";
  const midnight = (value) => Date.parse(iso(value).slice(0, 10) + "T00:00+08:00");
  const dateStart = (value) => Date.parse(value + "T00:00+08:00");
  const fail = (message) => { throw new Error(message); };
  const source = fetch("spots.json").then((response) => {
    if (!response.ok) fail("车位样例加载失败，请刷新页面。");
    return response.json();
  });

  function seed(spots) {
    return {
      now: initial, visits: [], settlements: {},
      spots: spots.map((spot, index) => {
        const close = { "A-01": 660, "A-02": 720, "A-03": 735 }[spot.id];
        const rule = {
          effective: dateStart("2026-12-01"), owner: spot.owner, enabled: 1, days: "01234",
          opens: close ? 540 : 480 + index % 3 * 30, closes: close || 1080 + index % 4 * 30,
          trip_start: null, trip_end: null,
        };
        return { ...spot, physical: ["A-01", "A-02", "A-03", "B-01", "C-01"].includes(spot.id) ? "empty" : "unknown",
          clear_after: null, rules: [rule] };
      }),
    };
  }

  function intervals(rule, start, end) {
    const result = [];
    if (!rule.enabled) return result;
    for (let date = midnight(start); date < end; date += day) {
      const stamp = iso(date).slice(0, 10);
      const weekday = (new Date(date + 8 * 60 * minute).getUTCDay() + 6) % 7;
      const trip = rule.trip_start && rule.trip_start <= stamp && stamp <= rule.trip_end;
      if (!trip && !rule.days.includes(weekday)) continue;
      const left = Math.max(start, date + (trip ? 0 : rule.opens * minute));
      const right = Math.min(end, date + (trip ? day : rule.closes * minute));
      if (right <= left) continue;
      const last = result.at(-1);
      if (last && last[1] === left) last[1] = right;
      else result.push([left, right]);
    }
    return result;
  }

  function openUntil(rule, now) {
    const period = intervals(rule, now, now + 32 * day)[0];
    return period?.[0] === now ? period[1] : null;
  }

  function displaySpot(spot, now) {
    const { rules, ...fields } = spot;
    const rule = rules.at(-1);
    const until = openUntil(rule, now);
    return { ...fields, ...rule, until: until ? iso(until) : null,
      windows: intervals(rule, midnight(now), midnight(now) + day).map(([start, end]) => [iso(start), iso(end)]) };
  }

  function report(db, month, owners) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) fail("请选择有效的结算月份。");
    if (db.settlements[month]) return db.settlements[month];
    const start = dateStart(month + "-01");
    const end = dateStart(iso(start + 32 * day).slice(0, 7) + "-01");
    const shares = owners.map((owner) => ({ owner, minutes: 0, amount: 0 }));
    const byOwner = new Map(shares.map((row) => [row.owner, row]));
    for (const spot of db.spots) {
      spot.rules.forEach((rule, index) => {
        const stop = Math.min(end, db.now, spot.rules[index + 1]?.effective ?? end);
        for (const [left, right] of intervals(rule, Math.max(start, rule.effective), stop)) {
          byOwner.get(rule.owner).minutes += (right - left) / minute;
        }
      });
    }
    const paid = db.visits.filter((visit) => visit.paid?.startsWith(month + "-"));
    const revenue = paid.reduce((sum, visit) => sum + visit.total, 0);
    const pool = Math.round(revenue * .7);
    const totalHours = shares.reduce((sum, row) => sum + row.minutes, 0);
    if (totalHours) {
      const ranked = shares.map((row) => {
        const weight = pool * row.minutes;
        row.amount = Math.floor(weight / totalHours);
        return { row, remainder: weight % totalHours };
      }).sort((a, b) => b.remainder - a.remainder || a.row.owner.localeCompare(b.row.owner));
      const leftover = pool - shares.reduce((sum, row) => sum + row.amount, 0);
      ranked.slice(0, leftover).forEach(({ row }) => { row.amount++; });
    }
    return { month, final: false, settled: null, closed: db.now >= end,
      revenue, pool, property: revenue - pool, visits: paid.length, shares };
  }

  function newParkingCode(db) {
    // Skip 0, 1 and similar looking letters. Require all three character classes.
    const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
    const random = new Uint32Array(6);
    for (let attempt = 0; attempt < 64; attempt++) {
      crypto.getRandomValues(random);
      const code = Array.from(random, value => alphabet[value % alphabet.length]).join("");
      if (!/[A-Z]/.test(code) || !/[a-z]/.test(code) || !/[0-9]/.test(code)) continue;
      if (!db.visits.some(row => row.code === code)) return code;
    }
    fail("暂时无法生成停车码，请重新派位。");
  }

  function visitFor(db, code) {
    const input = String(code).trim();
    // Only historical 24-character hexadecimal codes were case insensitive.
    const key = /^[0-9a-fA-F]{24}$/.test(input) ? input.toUpperCase() : input;
    const visit = db.visits.find((row) => row.code === key);
    if (!visit) fail("未找到停车单，请核对停车码和字母大小写。");
    return visit;
  }

  function requireProperty(identity) {
    if (identity?.role !== "property") fail("此操作需由物业确认。");
  }

  function dispatch(db, owners, identity, route, data) {
    const now = iso(db.now);
    if (route === "site") return { demo: true, identity, now };
    if (route === "login") {
      const login = String(data.username ?? "").trim().toLowerCase();
      const demos = { pro: ["pro123", "property", "property"], own: ["own123", "owner01", "owner"] };
      const demo = Object.hasOwn(demos, login) ? demos[login] : null;
      const user = demo && data.password === demo[0] ? { name: demo[1], role: demo[2] }
        : login !== "owner01" && owners.includes(login) && data.password === "Owner2026"
          ? { name: login, role: "owner" } : null;
      if (!user) fail("账号或密码不正确。");
      sessionStorage.setItem(sessionKey, JSON.stringify(user));
      return { identity: user };
    }
    if (route === "logout") {
      sessionStorage.removeItem(sessionKey);
      return {};
    }
    if (route === "ticket" || route === "pay") {
      const visit = visitFor(db, data.code);
      if (route === "pay" && !visit.paid) {
        if (!visit.exit) fail("请先由物业确认离场时间。");
        visit.paid = now;
      }
      return { ...visit, plate: "•••" + visit.plate.slice(-3) };
    }
    if (!identity) fail("请先登录。");
    if (route === "dashboard") {
      const spots = db.spots.filter((spot) => identity.role === "property" || spot.rules.at(-1).owner === identity.name)
        .map((spot) => displaySpot(spot, db.now));
      return { demo: true, identity, now, spots, ...(identity.role === "property" ? { owners, visits: db.visits } : {}) };
    }
    if (route === "report" || route === "settle") {
      const result = report(db, data.month, owners);
      if (route === "settle") {
        requireProperty(identity);
        if (!result.closed) fail("月份结束后才能确认结算。");
        if (result.pool && !result.shares.some((row) => row.minutes)) fail("没有有效开放时长，请先对账。");
        if (!result.final) db.settlements[data.month] = { ...result, final: true, settled: now };
        return db.settlements[data.month];
      }
      return identity.role === "owner"
        ? { ...result, shares: result.shares.filter((row) => row.owner === identity.name) } : result;
    }
    if (route === "clock" || route === "exit") {
      requireProperty(identity);
      if (route === "clock") {
        if (!Number.isInteger(data.minutes) || data.minutes < 1 || data.minutes > 64800) fail("演示时间步长无效。");
        db.now += data.minutes * minute;
        return {};
      }
      const visit = visitFor(db, data.code);
      if (!visit.exit) {
        visit.exit = now;
        visit.total = Math.round((db.now - Date.parse(visit.entry)) / minute * 1000 / 60);
        Object.assign(db.spots.find((row) => row.id === visit.spot),
          { physical: "clearing", clear_after: iso(db.now + 10 * minute) });
      }
      return visit;
    }
    const spot = db.spots.find((item) => item.id === data.spot);
    const rule = spot?.rules.at(-1);
    if (!spot || (identity.role === "owner" && rule.owner !== identity.name)) fail("找不到该车位或无权管理。");
    if (route === "rule") {
      if (!rule.enabled) fail("请先由物业启用共享授权。");
      const { opens, closes, tripStart, tripEnd } = data;
      if (!Number.isInteger(opens) || !Number.isInteger(closes) || opens < 0 || opens >= closes || closes > 1440) {
        fail("请设置有效的开放时间。");
      }
      if (tripStart || tripEnd) {
        const length = dateStart(tripEnd) - dateStart(tripStart);
        if (!(length >= 0 && length <= 30 * day)) fail("请填写有效的出游起止日期，最长 31 天。");
      }
      const next = { ...rule, effective: db.now, opens, closes, days: data.days.join(""),
        trip_start: tripStart || null, trip_end: tripEnd || null };
      const active = db.visits.find((visit) => visit.spot === spot.id && !visit.exit);
      if (active && openUntil(next, db.now) < Math.max(db.now, Date.parse(active.planned)) + 10 * minute) {
        fail("有访客正在使用这个车位，无法缩短当前开放时段。");
      }
      spot.rules.push(next);
      return {};
    }
    requireProperty(identity);
    if (route === "physical") {
      if (!["empty", "unknown"].includes(data.state) || spot.physical === "occupied") fail("请先确认车辆驶离。");
      if (spot.physical === "clearing" && (data.state !== "empty" || now < spot.clear_after)) fail("请等清场缓冲结束后再验空。");
      Object.assign(spot, { physical: data.state, clear_after: null });
      return {};
    }
    if (route === "registry") {
      if (["occupied", "clearing"].includes(spot.physical)) fail("请在释放后再修改归属。");
      if (!owners.includes(data.owner)) fail("请选择业主。");
      const next = { ...rule, effective: db.now, owner: data.owner, enabled: data.enabled };
      if (data.owner !== rule.owner) {
        if (db.spots.filter((item) => item.rules.at(-1).owner === data.owner).length >= 3) fail("每位业主最多绑定三个车位。");
        Object.assign(next, { days: "", trip_start: null, trip_end: null });
        spot.physical = "unknown";
      }
      spot.rules.push(next);
      return {};
    }
    if (route !== "admit") fail("未找到该操作。");
    const plate = String(data.plate).trim().toUpperCase();
    const duration = data.minutes;
    if (!/^[\p{L}\p{N}-]{2,16}$/u.test(plate) || !Number.isInteger(duration) || duration < 1 || duration > 1440) {
      fail("请核对演示车牌和停留时长。");
    }
    const planned = db.now + duration * minute;
    if (!data.confirmed || spot.physical !== "empty" || openUntil(rule, db.now) < planned + 10 * minute) {
      fail("请验空并确认开放时间覆盖预计停留和清场缓冲。");
    }
    if (db.visits.some((visit) => visit.plate === plate && !visit.exit)) fail("这辆车已有进行中的停车单。");
    const code = newParkingCode(db);
    const visit = { code, plate, spot: spot.id, entry: now, planned: iso(planned), exit: null, paid: null, total: null };
    spot.physical = "occupied";
    db.visits.unshift(visit);
    return visit;
  }

  window.gateDemoRequest = async (route, payload = {}) => {
    const spots = await source;
    const owners = [...new Set(spots.map((spot) => spot.owner))].sort();
    const run = () => {
      const db = JSON.parse(localStorage.getItem(key)) || seed(spots);
      const identity = JSON.parse(sessionStorage.getItem(sessionKey));
      const result = dispatch(db, owners, identity, route, payload);
      if (!["site", "dashboard", "report", "ticket", "login", "logout"].includes(route)) {
        localStorage.setItem(key, JSON.stringify(db));
      }
      return result;
    };
    return navigator.locks ? navigator.locks.request(key, run) : run();
  };
})();

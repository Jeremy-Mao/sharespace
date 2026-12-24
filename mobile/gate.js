"use strict";

const content = document.getElementById("gate-content");
const nav = document.getElementById("gate-nav");
const state = {
  site: null, dashboard: null, board: "map", zone: "A", openSpot: null,
  arrival: { plate: "", minutes: 90, building: 0, spot: "" }, ticket: null, month: "", report: null,
};
const money = (cents) => "¥" + (cents / 100).toFixed(2);
const clock = (value) => value.slice(11, 16);
const time = (value) => value.slice(0, 16).replace("T", " ");
const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (symbol) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[symbol]);
const label = (minutes) => minutes >= 60
  ? `${Math.floor(minutes / 60)} 小时${minutes % 60 ? " " + minutes % 60 + " 分钟" : ""}`
  : `${minutes} 分钟`;
const hm = (minutes) => String(Math.floor(minutes / 60)).padStart(2, "0") + ":" + String(minutes % 60).padStart(2, "0");
const min = (value) => {
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
};
const minutesApart = (start, end) => Math.round((Date.parse(end) - Date.parse(start)) / 60000);
const today = () => state.dashboard.now.slice(0, 10);
const receiptLink = (code) => `#ticket/${encodeURIComponent(code)}`;

async function api(route, payload) {
  if (window.gateDemoRequest) return window.gateDemoRequest(route, payload);
  const options = payload === undefined ? {} : {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  };
  const response = await fetch("api/" + route, options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "操作未完成，请重试。");
  return result;
}

function role() {
  return state.site?.identity?.role || "visitor";
}

function page() {
  const value = location.hash.slice(1).split("/")[0] || "home";
  if (value === "ticket" || value === "account") return value;
  if (role() === "property") return ["arrival", "orders", "report", "registry"].includes(value) ? value : "home";
  if (role() === "owner") return value === "report" ? value : "home";
  return "ticket";
}

const glyph = {
  user: "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0",
  copy: "M9 9h11v12H9z M15 6V3H4v12h2",
 pin:'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 car:'M3 17v3h3v-3h12v3h3v-8l-2-2-2-6H7l-2 6-2 2z M5 10h14 M6 14h2m8 0h2',
 lot:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 home:'M3 10 12 3l9 7v11h-6v-8H9v8H3z',
 arrow:'M4 12h16m-6-6 6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',right:'m9 5 7 7-7 7',close:'m6 6 12 12M18 6 6 18',
 route:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 2.8q-1 .3-1 2.2m0 3v.2',
 fee:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M8 7l4 5 4-5m-8 5h8m-8 3h8m-4-3v6',
 ticket:'M2 5h20v4a3 3 0 0 0 0 6v4H2v-4a3 3 0 0 0 0-6z M15 5v2m0 4v2m0 4v2',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2',
 check:'M5 12l5 5 9-10',gate:'M4 21V4h16v17M1 21h22M7 9h10M9 21v-6h6v6'
};
const icon=k=>'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" aria-hidden="true"><path d="'+glyph[k]+'"/></svg>';


function chrome() {
  const kind = role();
  const items = kind === "property"
    ? [["home", "lot", "车位看板"], ["arrival", "car", "到场派位"], ["orders", "ticket", "停车单"], ["report", "fee", "月结"], ["account", "user", "我的"]]
    : kind === "owner"
      ? [["home", "home", "我的车位"], ["report", "fee", "收益"], ["account", "user", "我的"]]
      : [["ticket", "car", "访客停车"], ["account/property", "lot", "物业门岗"], ["account/owner", "home", "业主中心"]];
  const current = kind === "visitor" && page() === "account" ? "account/" + loginRole() : page();
  document.getElementById("role-label").innerHTML = kind === "visitor" ? icon("pin") + "青禾小区" : kind === "owner" ? "车位业主" : "物业门岗";
  nav.innerHTML = items.map(([id, mark, title]) => `<a href="#${id}" ${current === id ? 'aria-current="page"' : ""}>
    ${icon(mark)}${title}</a>`).join("");
}

function loginRole() {
  return location.hash === "#account/owner" ? "owner" : "property";
}

function status(text = "", error = false) {
  const node = document.getElementById("gate-message");
  if (node) {
    node.textContent = text;
    node.classList.toggle("error", error);
  }
}

function banner(title, line) {
  return `<div class="intro-panel"><h1>${title}</h1><p>${line}</p></div>`;
}

function spotStatus(spot) {
  if (spot.physical === "occupied") return ["在停", "warn"];
  if (spot.physical === "clearing") return [`清场中 · ${clock(spot.clear_after)} 后复核`, "warn"];
  if (!spot.enabled) return ["未授权", ""];
  if (!spot.until) return ["当前未开放", ""];
  if (spot.physical !== "empty") return ["开放 · 待验空", "warn"];
  return [`可派 · 剩 ${label(minutesApart(state.dashboard.now, spot.until))}`, "can"];
}

function physicalActions(spot) {
  if (spot.physical === "occupied") return "";
  const waiting = spot.physical === "clearing" && state.dashboard.now < spot.clear_after;
  return `<div class="actions">
    <button type="button" class="secondary" data-mutation="physical" data-spot="${spot.id}" data-state="empty" ${waiting ? "disabled" : ""}>
      ${spot.physical === "clearing" ? "验空并释放" : "确认现场为空"}
    </button>
    ${spot.physical === "empty" ? `<button type="button" class="secondary" data-mutation="physical" data-spot="${spot.id}" data-state="unknown">标为待核实</button>` : ""}
  </div>`;
}

function spotKind(spot) {
  if (spot.physical === "occupied") return "occupied";
  if (spot.physical === "clearing" || (spot.enabled && spot.until && spot.physical === "unknown")) return "review";
  if (!spot.enabled) return "closed";
  return spot.until && spot.physical === "empty" ? "free" : "closed";
}

function slotMap(spots) {
  const selected = spots.find((spot) => spot.id === state.openSpot) || spots.find((spot) => spotKind(spot) === "free") || spots[0];
  const map = (zone) => {
    const group = spots.filter((spot) => spot.zone === zone);
    return group.length ? `<div class="map-zone">
      <h3>${zone} 区 <small>${group[0].building} 号楼旁</small></h3>
      <div class="slot-grid">${group.map((spot, index) => {
        const kind = spotKind(spot);
        return `${index === 5 ? '<div class="map-lane">西门 <span>⟶</span> 东门</div>' : ""}<button type="button" class="slot ${kind}" data-map-spot="${spot.id}"
          aria-pressed="${selected?.id === spot.id}" aria-label="${spot.id}，${spotStatus(spot)[0]}">
          ${kind === "occupied" ? '<img src="parked-car.svg" alt="在停">' : ""}
          <strong>${spot.id}</strong>
          ${kind === "occupied" ? "" : `<small>${kind === "free" ? "可派" : kind === "closed" ? "未开放" : spot.physical === "clearing" ? "清场中" : "待核实"}</small>`}
        </button>`;
      }).join("")}</div></div>` : "";
  };
  return `<section class="panel map-panel" aria-label="车位分区图">
    ${map("A")}${map("B")}
    ${map("C")}

    ${selected ? `<div class="map-selection">
      <div class="line-item"><h2>${selected.id} <small>· ${selected.building} 号楼旁</small></h2>
      <strong class="state ${spotStatus(selected)[1]}">${spotStatus(selected)[0]}</strong></div>
      ${selected.until ? `<p class="muted">共享至 ${time(selected.until)}</p>` : ""}
      ${physicalActions(selected)}
    </div>` : ""}
  </section>`;
}

function boardTasks(dashboard) {
  const clearing = dashboard.spots.filter((spot) => spot.physical === "clearing");
  const overdue = dashboard.visits.filter((visit) => !visit.exit && visit.planned < dashboard.now);
  const unpaid = dashboard.visits.filter((visit) => visit.exit && !visit.paid);
  const tasks = [
    ...clearing.map((spot) => ({ title: `${spot.id} · 清场复核`,
      text: dashboard.now < spot.clear_after ? `${clock(spot.clear_after)} 后可验空` : "缓冲已结束，可现场验空", spot: spot.id })),
    ...overdue.map((visit) => ({ title: `${visit.spot} · 停车超时`, text: `预计 ${clock(visit.planned)} 驶离` })),
    ...unpaid.map((visit) => ({ title: `${visit.spot} · 待缴费`, text: `待收 ${money(visit.total)}` })),
  ];
  return `<section class="panel task-panel" aria-labelledby="gate-task-title">
    <div class="line-item"><h2 id="gate-task-title">待处理</h2><span class="count-chip">${tasks.length} 项</span></div>
    ${tasks.length ? tasks.map((task) => `<div class="task-row">
      <div><strong>${task.title}</strong><small>${task.text}</small></div>
      ${task.spot ? `<button type="button" class="secondary" data-task-spot="${task.spot}">看车位</button>`
        : '<a href="#orders">看停车单</a>'}
    </div>`).join("") : '<p class="muted">暂时没有超时、待缴费或待复核事项。</p>'}
  </section>`;
}

function timeline(spots) {
  const midnight = today() + "T00:00:00+08:00";
  const left = (value) => Math.max(0, Math.min(1440, minutesApart(midnight, value)));
  const marker = (start, end, className = "") => {
    const startMinute = left(start), endMinute = left(end);
    return endMinute > startMinute
      ? `<i class="${className}" style="left:${startMinute / 14.4}%;width:${(endMinute - startMinute) / 14.4}%"></i>` : "";
  };
  return `<div class="panel gate-timeline">
    <p class="muted">绿色为共享排期，橙色为当日已停，蓝色为正在清场。</p>
    <div class="timeline-header"><span>车位</span><div class="ticks"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>24:00</span></div></div>
    ${spots.map((spot) => {
      const windows = spot.windows.map(([start, end]) => `${clock(start)}–${end.slice(0, 10) === today() ? clock(end) : "24:00"}`);
      const visits = state.dashboard.visits.filter((visit) => visit.spot === spot.id && (!visit.exit || visit.exit > midnight));
      const clearing = spot.physical === "clearing" && visits.find((visit) => visit.exit);
      const marks = spot.windows.map(([start, end]) => marker(start, end)).join("")
        + visits.map((visit) => marker(visit.entry, visit.exit || state.dashboard.now, "occupied")).join("")
        + (clearing ? marker(clearing.exit, spot.clear_after > state.dashboard.now ? spot.clear_after : state.dashboard.now, "clearing") : "");
      return `<div class="slot-lane">
        <strong class="slot-label">${spot.id}</strong><div class="lane" aria-hidden="true">${marks}</div>
        <div class="slot-times">${windows.join("、") || "无开放排期"} · ${spotStatus(spot)[0]}</div>
      </div>`;
    }).join("")}
  </div>`;
}

function liveBoard() {
  const dashboard = state.dashboard;
  const spots = dashboard.spots.filter((spot) => state.zone === "all" || state.zone === spot.zone);
  const free = dashboard.spots.filter((spot) => spotKind(spot) === "free").length;
  const occupied = dashboard.spots.filter((spot) => spotKind(spot) === "occupied").length;
  const review = dashboard.spots.filter((spot) => spotKind(spot) === "review").length;
  const percent = Math.round(100 * free / (dashboard.spots.length || 1));
  return `<section class="board-heading"><div><p class="eyebrow">${time(dashboard.now)}</p><h1>车位总览</h1></div>
    <span class="count-chip">${dashboard.spots.length} 个车位</span></section>
    <div class="board-metrics" aria-label="小区车位状态">
      <div class="share-ring" style="--percent:${percent}%" aria-label="可派占比 ${percent}%"><b>${percent}%</b></div>
      <div><strong>${free}</strong><span>当前可派</span></div><div><strong>${occupied}</strong><span>车辆在停</span></div>
      <div><strong>${review}</strong><span>待核实 / 清场</span></div>
    </div>
    <div class="line-item"><div class="pill-row view-tabs">
      <button type="button" class="secondary" data-board="map" aria-pressed="${state.board === "map"}">车位图</button>
      <button type="button" class="secondary" data-board="live" aria-pressed="${state.board === "live"}">连续可用</button>
      <button type="button" class="secondary" data-board="timeline" aria-pressed="${state.board === "timeline"}">全日排期</button>
    </div><a href="#registry">车位库</a></div>
    <div class="pill-row" aria-label="车位分区">${["all", "A", "B", "C"].map((zone) =>
      `<button type="button" class="secondary" data-zone="${zone}" aria-pressed="${state.zone === zone}">${zone === "all" ? "全部" : zone + " 区"}</button>`).join("")}</div>
    ${state.board === "map" ? slotMap(spots) : state.board === "timeline" ? timeline(spots) : `<div class="stack">${spots.map((spot) => {
      const [text, css] = spotStatus(spot);
      return `<details class="panel" data-spot-detail="${spot.id}" ${state.openSpot === spot.id ? "open" : ""}>
        <summary><strong>${spot.id}</strong><span class="state ${css}">${text}</span></summary>
        <p>${spot.zone} 区 · ${spot.building} 号楼旁${spot.until ? " · 共享至 " + time(spot.until) : ""}</p>
        ${physicalActions(spot)}
      </details>`;
    }).join("")}</div>`}
    <a href="#arrival" class="primary-link">${icon("car")} 到场派位</a>
    ${boardTasks(dashboard)}`;
}

function candidates() {
  const { building, minutes } = state.arrival;
  const now = state.dashboard.now;
  return state.dashboard.spots
    .filter((spot) => spot.physical === "empty" && spot.until && minutesApart(now, spot.until) >= minutes + 10)
    .sort((a, b) => (building ? Math.abs(a.building - building) - Math.abs(b.building - building) : 0)
      || a.until.localeCompare(b.until) || a.id.localeCompare(b.id));
}

function arrivalOptions() {
  const eligible = candidates();
  if (!eligible.some((spot) => spot.id === state.arrival.spot)) state.arrival.spot = eligible[0]?.id || "";
  return eligible.length ? `<label>可派车位<select name="spot">${eligible.map((spot, i) =>
    `<option value="${spot.id}" ${state.arrival.spot === spot.id ? "selected" : ""}>${spot.id} · ${spot.building} 号楼旁 · 至 ${time(spot.until)}${i === 0 ? " · 推荐" : ""}</option>`
  ).join("")}</select></label><p class="muted">预计 ${money(Math.round(state.arrival.minutes * 1000 / 60))}。已计入 10 分钟清场缓冲，同等距离优先使用较早结束的时段。</p>
    <label class="check"><input type="checkbox" name="confirmed" required>已现场核对所选车位为空</label>
    <button type="submit" class="button-wide">确认派位并入场</button>`
    : '<p class="status-note">目前没有符合停留时长的已验空车位。请到车位看板核对现场或询问访客是否能缩短停留。</p>';
}

function arrivalPage() {
  const info = state.arrival;
  return `${banner("到场派位", `西门岗亭 · ${time(state.dashboard.now)}`)}
    <form class="panel gate-form" data-form="admit">
      <label>访客车牌<input name="plate" placeholder="演示车牌 DEMO001" value="${escape(info.plate)}" required maxlength="16" autocomplete="off"></label>
      <div class="two-fields">
        <label>预计停留（分钟）<input name="minutes" type="number" min="1" max="1440" value="${info.minutes}" required></label>
        <label>靠近楼栋<select name="building"><option value="0">不限</option>${[1, 2, 3].map((floor) =>
          `<option value="${floor}" ${floor === info.building ? "selected" : ""}>${floor} 号楼</option>`).join("")}</select></label>
      </div>
      <div id="arrival-options" class="gate-form">${arrivalOptions()}</div>
    </form>`;
}

function orderState(visit) {
  if (visit.paid) return "已缴费";
  if (visit.exit) return "待缴费";
  return !visit.sample && state.dashboard && visit.planned < state.dashboard.now ? "在停 · 已超预计" : "在停";
}

function orderView(visit, property = false) {
  return `<article class="panel stack parking-order">
    ${property ? `<div class="line-item"><h2>${visit.spot} · ${escape(visit.plate)}</h2><strong class="state">${orderState(visit)}</strong></div>` : ""}
    <div class="line-item"><span class="muted">入场时间</span><strong>${time(visit.entry)}</strong></div>
    <div class="line-item"><span class="muted">${visit.exit ? "离场时间" : "预计离场"}</span><strong>${time(visit.exit || visit.planned)}</strong></div>
    ${visit.exit ? `<p>实停 ${label(minutesApart(visit.entry, visit.exit))} · <strong class="fee">${money(visit.total)}</strong></p>` : ""}
    <div class="code-box">
      <div class="line-item"><strong>停车码</strong>
        <button type="button" class="flat" data-copy>${icon("copy")} 复制停车码</button>
      </div>
      <code class="ticket-code${visit.code.length === 6 ? " short-code" : ""}">${escape(visit.code)}</code>
      ${visit.code.length === 6 ? '<small>请按原样输入，区分大小写</small>' : ""}
    </div>
    ${property ? `<a class="receipt-link" href="${receiptLink(visit.code)}">查看访客凭证 ${icon("arrow")}</a>` : ""}
    <div class="actions">
      ${property && !visit.exit ? `<button type="button" data-mutation="exit" data-code="${escape(visit.code)}">确认驶离并出账</button>` : ""}
      ${visit.exit && !visit.paid ? `<button type="button" data-mutation="pay" data-code="${escape(visit.code)}">${property ? "现场模拟收款" : "模拟缴费"}</button>` : ""}
    </div>
  </article>`;
}

function demoClock() {
  if (!state.dashboard.demo) return "";
  return `<div class="panel stack"><strong>演示时钟 <small>${time(state.dashboard.now)}</small></strong>
    <div class="actions">${[[10, "前进 10 分钟"], [90, "前进 90 分钟"], [1440, "前进一天"], [44640, "前进 31 天"]].map(
      ([minutes, title]) => `<button type="button" class="secondary" data-mutation="clock" data-minutes="${minutes}">${title}</button>`).join("")}</div>
  </div>`;
}

function ordersPage() {
  const visits = state.dashboard.visits;
  return `${banner("停车单", "现场登记、离场出账、模拟收款")}
    ${visits.length ? orderView(visits[0], true) : ""}
    ${demoClock()}
    ${visits.length ? visits.slice(1).map((visit) => orderView(visit, true)).join("") : '<p class="panel muted">还没有到场登记。</p>'}`;
}

function ownerPage() {
  const share = state.ownerSummary;
  return `<h1>我的车位</h1>
    <a href="#report" class="earnings">
      <div class="line-item"><b>${Number(today().slice(5, 7))} 月预计分红</b><span>收益明细 ›</span></div>
      <strong>${share ? money(share.amount) : "—"}</strong>
      <div class="line-item"><span>累计开放 ${share ? label(share.minutes) : "—"}</span><span>共 ${state.dashboard.spots.length} 个车位</span></div>
    </a>
    <div class="line-item"><h2>共享安排</h2><small>每周通勤 · 节假日出游</small></div>
    ${state.dashboard.spots.map((spot) => `<details class="panel" data-spot-detail="${spot.id}" ${state.openSpot === spot.id ? "open" : ""}>
      <summary class="owner-summary"><strong>${spot.id}</strong><span>
        ${spot.enabled && spot.days ? hm(spot.opens) + " – " + hm(spot.closes) : spot.enabled ? "未设置每周共享" : "未授权"}
        <small>${spot.enabled && spot.days ? "周" + [...spot.days].map(day => "一二三四五六日"[day]).join("、") : ""}
          ${spot.enabled && spot.trip_start ? " 出游 " + spot.trip_start + " 至 " + spot.trip_end : ""}</small>
      </span></summary>
      ${!spot.enabled ? "<p>请联系物业确认共享授权。</p>" : `<form class="gate-form" data-form="rule" data-spot="${spot.id}">
        <fieldset class="weekdays"><legend>每周重复</legend>${[..."一二三四五六日"].map((day, i) =>
          `<label class="check"><input type="checkbox" name="day" value="${i}" ${spot.days.includes(i) ? "checked" : ""}>${day}</label>`).join("")}</fieldset>
        <div class="two-fields"><label>开放时刻<input type="time" name="opens" value="${hm(spot.opens)}" required></label>
          <label>结束时刻<input type="text" name="closes" pattern="([01][0-9]|2[0-3]):[0-5][0-9]|24:00" value="${hm(spot.closes)}" required></label></div>
        <h3>节假日出游 <small>两端均按整天开放</small></h3>
        <div class="two-fields"><label>开始日期<input type="date" name="tripStart" value="${spot.trip_start || ""}"></label>
          <label>结束日期<input type="date" name="tripEnd" value="${spot.trip_end || ""}"></label></div>
        <button type="submit">保存开放安排</button>
      </form>`}
    </details>`).join("") || '<p class="panel">暂无绑定车位，请联系物业。</p>'}`;
}

function registryPage() {
  return `${banner("车位库", `青禾小区 · ${state.dashboard.spots.length} 个演示产权车位`)}
    ${state.dashboard.spots.map((spot) => `<details class="panel" data-spot-detail="${spot.id}" ${state.openSpot === spot.id ? "open" : ""}>
      <summary><strong>${spot.id} · ${spot.building} 号楼</strong><small>${escape(spot.owner)}</small></summary>
      <form class="gate-form" data-form="registry" data-spot="${spot.id}">
        <label>已核对产权归属<select name="owner">${state.dashboard.owners.map((owner) =>
          `<option ${owner === spot.owner ? "selected" : ""}>${escape(owner)}</option>`).join("")}</select></label>
        <label>共享授权<select name="enabled"><option value="1" ${spot.enabled ? "selected" : ""}>已确认</option>
          <option value="0" ${spot.enabled ? "" : "selected"}>停用共享</option></select></label>
        <button type="submit">保存车位档案</button>
      </form></details>`).join("")}`;
}

function reportPage() {
  const report = state.report;
  const property = role() === "property";
  const own = !property && report?.shares[0];
  return `${banner(property ? "月底结算" : "我的收益", "业主分红按当月累计开放时长分配。")}
    <form class="panel gate-form" data-form="report">
      <label>结算月份<input type="month" name="month" required value="${escape(state.month)}"></label>
      <button type="submit" class="secondary">查看月账单</button>
    </form>
    ${report ? `<article class="panel stack">
      <div class="line-item"><h2>${report.month} 月账单</h2><strong>${report.final ? "已结算" : "待结算"}</strong></div>
      ${property ? `<div class="line-item"><span>实收 · ${report.visits} 笔</span><strong>${money(report.revenue)}</strong></div>
      ${report.revenue > 0 ? `<div class="settlement-bar" aria-hidden="true"><span style="width:${100 * report.pool / report.revenue}%"></span></div>` : ""}
      <div class="line-item"><span>业主分红池（70%）</span><strong>${money(report.pool)}</strong></div>
      <div class="line-item"><span>物业收入（30%）</span><strong>${money(report.property)}</strong></div>`
      : `<div class="line-item"><span>我的开放时长</span><strong>${label(own?.minutes || 0)}</strong></div>
      <div class="line-item"><span>我的分红</span><strong class="fee">${money(own?.amount || 0)}</strong></div>`}
      ${property ? `<div class="table-wrap"><table><thead><tr><th>业主</th><th>开放时长</th><th>分红</th></tr></thead>
        <tbody>${report.shares.map((share) => `<tr><td>${escape(share.owner)}</td><td>${label(share.minutes)}</td><td>${money(share.amount)}</td></tr>`).join("")}</tbody></table></div>` : ""}
      ${property && report.closed && !report.final ? '<button type="button" data-mutation="settle">确认本月结算</button>' : ""}
      ${report.settled ? `<p class="muted">${time(report.settled)} 已确认结算</p>` : "<p class='muted'>当前分红为试算，月结确认后生成固定账单。</p>"}
    </article>` : ""}`;
}

function lookupTicket(code) {
  if (state.site.demo && code === "6285") {
    return { sample: true, code, spot: "B-04", plate: "•••001", entry: "2026-12-11T09:00", planned: "2026-12-11T11:00" };
  }
  return api("ticket", { code });
}

function ticketPage() {
  const visit = state.ticket;
  if (visit) return `
    <div class="line-item"><a href="#ticket" class="receipt-link">${icon("back")} 查询其他停车码</a>
    ${role() === "property" ? '<a href="#orders">返回停车单</a>' : ""}</div>
    <div class="earnings">
      <div class="line-item"><b>${visit.sample ? "示例凭证 · 不计入账单" : "青禾小区 · 西门"}</b>
      <span>${visit.sample ? "在停" : orderState(visit)}</span></div>
      <strong>${visit.spot}</strong>
      <div class="line-item"><span>${escape(visit.plate)}</span><span>10 元 / 小时</span></div>
    </div>
    ${orderView(visit)}
    ${visit.sample ? '<p class="muted">6285 仅供试用。查询本次停车，请使用门岗派位后生成的停车码。</p>' :
      !visit.exit ? '<p class="muted">驶离时由物业确认停车时长，按实际时长模拟缴费。</p>' : ""}`;
  return `<section class="welcome">
      <img src="qinghe.svg" width="390" height="278" alt="绿色轿车驶过青禾小区西门">
      <div><h1>欢迎来到青禾</h1><p>先到西门登记，领取停车码</p></div>
    </section>
    <form class="panel gate-form lookup" data-form="ticket">
      <div class="line-item"><h2>我的停车凭证</h2>
      ${state.site.demo ? `<a href="#ticket/6285" class="receipt-link">试用 6285 ${icon("right")}</a>` : ""}</div>
      <label class="code-input">${icon("ticket")}<input name="code" aria-label="停车码" aria-describedby="code-hint" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false" placeholder="输入门岗提供的停车码" required></label>
      <small id="code-hint">新码为 6 位数字和英文字母，区分大小写。</small>
      <button type="submit">查看停车凭证 ${icon("arrow")}</button>
    </form>
    <div class="help-links">
      ${[["route","停车指南"],["fee","收费标准"],["help","停车码在哪"]].map(([key,text]) =>
        `<button type="button" class="flat" data-help="${key}"><span>${icon(key)}</span>${text}</button>`).join("")}
    </div>
    <dialog id="gate-help"><form method="dialog" class="stack"><h2></h2><p></p><button type="submit">知道了</button></form></dialog>`;
}

function showHelp(key) {
  const local = window.gateDemoRequest ? "网页演示数据只在本机保存，请在登记时使用的同一浏览器查询。" : "";
  const info = {
    route: ["停车指南", "到西门后报车牌和预计停留时长。门岗核实空位并派位后，用停车码查询凭证。离场前请联系门岗确认时长。"],
    fee: ["收费标准", "每小时 10 元，按实际停车分钟数计费。例：停 90 分钟为 15 元。所有付款均为模拟。"],
    help: ["停车码在哪？", "物业确认入场后生成停车码，请向西门门岗领取。物业可在「停车单」中按车牌找到这笔记录，点「复制停车码」或「查看访客凭证」。" + local]
  };
  const dialog = document.getElementById("gate-help");
  dialog.querySelector("h2").textContent = info[key][0];
  dialog.querySelector("p").textContent = info[key][1];
  dialog.showModal();
}

function accountPage() {
  if (state.site.identity) return `${banner("我的", escape(state.site.identity.name))}
    <div class="panel stack"><a href="#ticket">打开访客凭证</a>
    <button type="button" class="secondary" data-mutation="logout">退出登录</button></div>`;
  const property = loginRole() === "property";
  return `${banner(property ? "物业门岗登录" : "业主登录", property ? "到场派位、查看停车码与离场结算" : "设置共享时段，查看本月分红")}
    <form class="panel gate-form" data-form="login">
      <label>账号<input name="username" value="${state.site.demo ? (property ? "pro" : "own") : ""}" autocomplete="username" required></label>
      <label>密码<input name="password" type="password" autocomplete="current-password" required></label>
      <button type="submit">登录</button>
      ${state.site.demo ? `<details><summary>课堂演示账号</summary><p>物业 <code>pro</code> / <code>pro123</code></p>
      <p>业主 <code>own</code> / <code>own123</code></p></details>` : ""}
    </form>`;
}

function render() {
  const pages = { home: role() === "owner" ? ownerPage : liveBoard, arrival: arrivalPage,
    orders: ordersPage, report: reportPage, registry: registryPage, ticket: ticketPage, account: accountPage };
  chrome();
  content.classList.toggle("landing", page() === "ticket" && !state.ticket);
  content.innerHTML = `<div class="stack"><p class="message" id="gate-message" role="status"></p>${pages[page()]()}</div>`;
  content.querySelector(".message:empty").style.margin = "0";
}

async function refresh() {
  if (role() !== "visitor") state.dashboard = await api("dashboard");
  if (role() === "owner" && page() === "home") {
    const month = state.dashboard.now.slice(0, 7);
    state.ownerSummary = (await api("report", { month })).shares[0];
  }
}

async function navigate() {
  const currentPage = page();
  state.ticket = null;
  try {
    await refresh();
    if (currentPage === "ticket") {
      const code = location.hash.slice(1).split("/")[1];
      if (code) state.ticket = await lookupTicket(decodeURIComponent(code));
    }
    if (currentPage === "report") {
      state.month ||= state.dashboard.now.slice(0, 7);
      state.report = await api("report", { month: state.month });
    }
    render();
    window.scrollTo(0, 0);
  } catch (error) {
    if (state.dashboard || role() === "visitor" || currentPage === "account") render();
    else content.innerHTML = '<p class="message" id="gate-message" role="status"></p>';
    status(error.message, true);
  }
}

content.addEventListener("input", (event) => {
  const form = event.target.closest('[data-form="admit"]');
  if (!form || event.target.name === "confirmed") return;
  const values = new FormData(form);
  state.arrival.plate = values.get("plate");
  state.arrival.minutes = Math.max(1, Number(values.get("minutes")));
  state.arrival.building = Number(values.get("building"));
  if (event.target.name === "spot") {
    state.arrival.spot = values.get("spot");
    form.elements.confirmed.checked = false;
    return;
  }
  if (event.target.name !== "plate") document.getElementById("arrival-options").innerHTML = arrivalOptions();
});

content.addEventListener("submit", async (event) => {
  const form = event.target;
  if (form.method === "dialog") return;
  event.preventDefault();
  const values = new FormData(form);
  const action = form.dataset.form;
  const button = event.submitter || form.querySelector('button[type="submit"]');
  if (button.disabled) return;
  button.disabled = true;
  status();
  try {
    if (action === "login") {
      state.site.identity = (await api("login", Object.fromEntries(values))).identity;
      await refresh();
      location.hash = "home";
      render();
      return;
    }
    if (action === "ticket") {
      const ticket = await lookupTicket(values.get("code").trim());
      location.hash = receiptLink(ticket.code);
      return;
    }
    if (action === "admit") {
      await api("admit", { plate: values.get("plate"), minutes: Number(values.get("minutes")),
        building: Number(values.get("building")), spot: values.get("spot"), confirmed: values.has("confirmed") });
      state.arrival.plate = "";
      state.ticket = null;
      await refresh();
      location.hash = "orders";
      render();
      window.scrollTo(0, 0);
      return;
    }
    if (action === "report") {
      state.month = values.get("month");
      state.report = await api("report", { month: state.month });
    } else {
      const spot = form.dataset.spot;
      const payload = action === "registry"
        ? { spot, owner: values.get("owner"), enabled: Number(values.get("enabled")) }
        : { spot, days: values.getAll("day").map(Number), opens: min(values.get("opens")), closes: min(values.get("closes")),
            tripStart: values.get("tripStart"), tripEnd: values.get("tripEnd") };
      await api(action, payload);
      state.openSpot = spot;
      await refresh();
    }
    render();
    if (action !== "report") status("已保存。");
  } catch (error) {
    status(error.message, true);
  } finally {
    button.disabled = false;
  }
});

content.addEventListener("click", async (event) => {
  const button = event.target.closest("button");
  if (!button || button.disabled) return;
  if (button.dataset.help) return showHelp(button.dataset.help);
  if (button.hasAttribute("data-copy")) {
    const node = button.closest(".code-box").querySelector("code");
    try {
      await navigator.clipboard.writeText(node.textContent);
      button.textContent = "已复制";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(node);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      button.textContent = "请长按复制";
    }
    return;
  }
  const { board, zone, mapSpot, taskSpot, mutation, spot, state: physical, code, minutes } = button.dataset;
  if (board || zone || mapSpot || taskSpot) {
    if (board) state.board = board;
    if (zone) state.zone = zone;
    if (mapSpot) state.openSpot = mapSpot;
    if (taskSpot) {
      state.board = "map";
      state.zone = state.dashboard.spots.find((item) => item.id === taskSpot).zone;
      state.openSpot = taskSpot;
    }
    render();
    if (mapSpot || taskSpot) {
      content.querySelector(`[data-map-spot="${mapSpot || taskSpot}"]`)?.focus();
    }
    return;
  }
  if (!mutation) return;
  button.disabled = true;
  status();
  try {
    if (mutation === "logout") {
      await api("logout", {});
      state.site.identity = null;
      state.dashboard = null;
      state.report = null;
      state.ticket = null;
      state.ownerSummary = null;
      location.hash = "ticket";
      state.month = "";
      render();
      return;
    }
    const result = await api(mutation, { spot, state: physical, code, minutes: Number(minutes), month: state.month });
    if (mutation === "pay" && page() === "ticket") state.ticket = result;
    if (mutation === "settle") state.report = result;
    if (spot) state.openSpot = spot;
    await refresh();
    render();
    status({ physical: "已更新车位状态。", exit: "离场已登记，车位进入清场。", pay: "模拟缴费已记账。",
      clock: "已推进演示时间。", settle: "月结已确认。" }[mutation]);
  } catch (error) {
    status(error.message, true);
  } finally {
    button.disabled = false;
  }
});

window.addEventListener("hashchange", navigate);
api("site").then(async (site) => {
  state.site = site;
  await navigate();
}).catch((error) => { content.textContent = error.message; });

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

function chrome() {
  const kind = role();
  const items = kind === "property"
    ? [["home", "▦", "车位看板"], ["arrival", "⊕", "到场派位"], ["orders", "▤", "停车单"], ["report", "￥", "月结"], ["account", "◉", "我的"]]
    : kind === "owner"
      ? [["home", "▦", "我的车位"], ["report", "￥", "收益"], ["account", "◉", "我的"]]
      : [["ticket", "▤", "停车凭证"], ["account", "◉", "业主 / 物业"]];
  document.getElementById("role-label").textContent = { property: "物业门岗", owner: "车位业主", visitor: "访客" }[kind];
  nav.innerHTML = items.map(([id, mark, title]) => `<a href="#${id}" ${page() === id ? 'aria-current="page"' : ""}>
    <span class="nav-mark" aria-hidden="true">${mark}</span>${title}</a>`).join("");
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
  if (spot.physical === "clearing" || (spot.until && spot.physical === "unknown")) return "review";
  return spot.until && spot.physical === "empty" ? "free" : "closed";
}

function slotMap(spots) {
  const selected = spots.find((spot) => spot.id === state.openSpot) || spots.find((spot) => spotKind(spot) === "free") || spots[0];
  const map = (zone) => {
    const group = spots.filter((spot) => spot.zone === zone);
    return group.length ? `<div class="map-zone">
      <h3>${zone} 区 <small>${group[0].building} 号楼旁</small></h3>
      <div class="slot-grid">${group.map((spot) => {
        const kind = spotKind(spot);
        return `<button type="button" class="slot ${kind}" data-map-spot="${spot.id}"
          aria-pressed="${selected?.id === spot.id}" aria-label="${spot.id}，${spotStatus(spot)[0]}">
          <span class="slot-icon" aria-hidden="true"></span><strong>${spot.id}</strong>
        </button>`;
      }).join("")}</div></div>` : "";
  };
  return `<section class="panel map-panel" aria-label="车位分区图">
    ${map("A")}${map("B")}
    <div class="map-lane"><span>西门入口</span><span>主车道</span><span>东门出口</span></div>
    ${map("C")}
    <div class="map-legend"><span class="free">可派</span><span class="occupied">在停</span><span class="review">待核实或清场</span><span class="closed">未开放</span></div>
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
  return `<section class="board-heading"><div><p class="eyebrow">${time(dashboard.now)}</p><h1>车位总览</h1></div>
    <span class="count-chip">${dashboard.spots.length} 个车位</span></section>
    <div class="board-metrics" aria-label="小区车位状态">
      <div><strong>${free}</strong><span>当前可派</span></div><div><strong>${occupied}</strong><span>车辆在停</span></div>
      <div><strong>${review}</strong><span>待核实或清场</span></div>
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
  return state.dashboard && visit.planned < state.dashboard.now ? "在停 · 已超预计" : "在停";
}

function orderView(visit, property = false) {
  return `<article class="panel stack">
    <div class="line-item"><h2>${visit.spot} · ${escape(visit.plate)}</h2><strong class="state">${orderState(visit)}</strong></div>
    <p>${time(visit.entry)} 入场 · ${visit.exit ? time(visit.exit) + " 离场" : "预计 " + clock(visit.planned) + " 离场"}</p>
    ${visit.exit ? `<p>实停 ${label(minutesApart(visit.entry, visit.exit))} · <strong class="fee">${money(visit.total)}</strong></p>` : ""}
    <small>停车码</small><code class="ticket-code">${escape(visit.code)}</code>
    <div class="actions">
      ${property && !visit.exit ? `<button type="button" data-mutation="exit" data-code="${visit.code}">确认驶离并出账</button>` : ""}
      ${visit.exit && !visit.paid ? `<button type="button" data-mutation="pay" data-code="${visit.code}">${property ? "现场模拟收款" : "模拟缴费"}</button>` : ""}
      ${property ? `<a href="${receiptLink(visit.code)}">查看访客凭证</a>` : ""}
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
    ${demoClock()}
    ${visits.length ? visits.map((visit) => orderView(visit, true)).join("") : '<p class="panel muted">还没有到场登记。</p>'}`;
}

function ownerPage() {
  return `${banner("我的车位", "设置每周固定空闲时间与节假日整段开放。")}
    ${state.dashboard.spots.map((spot) => `<details class="panel" data-spot-detail="${spot.id}" ${state.openSpot === spot.id ? "open" : ""}>
      <summary><strong>${spot.id} · ${spot.building} 号楼旁</strong><small>${spot.enabled ? "已授权" : "未授权"}</small></summary>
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

function ticketPage() {
  return `${banner("访客停车凭证", "到达小区后，请到西门门岗登记。")}
    <form class="panel gate-form" data-form="ticket">
      <label>停车码<input name="code" autocomplete="off" placeholder="输入门岗提供的停车码" required value="${escape(state.ticket?.code)}"></label>
      <button type="submit">查本次停车</button>
    </form>${state.ticket ? orderView(state.ticket) : ""}`;
}

function accountPage() {
  if (state.site.identity) return `${banner("我的", escape(state.site.identity.name))}
    <div class="panel stack"><a href="#ticket">打开访客凭证</a>
    <button type="button" class="secondary" data-mutation="logout">退出登录</button></div>`;
  return `${banner("业主 / 物业登录", "访客凭停车码查看本次停车。")}
    <form class="panel gate-form" data-form="login">
      <label>账号<input name="username" autocomplete="username" required></label>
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
  content.innerHTML = `<div class="stack"><p class="message" id="gate-message" role="status"></p>${pages[page()]()}</div>`;
  content.querySelector(".message:empty").style.margin = "0";
}

async function refresh() {
  if (role() !== "visitor") state.dashboard = await api("dashboard");
}

async function navigate() {
  const currentPage = page();
  try {
    await refresh();
    if (currentPage === "ticket") {
      const code = location.hash.slice(1).split("/")[1];
      if (code && state.ticket?.code !== code) state.ticket = await api("ticket", { code });
    }
    if (currentPage === "report") {
      state.month ||= state.dashboard.now.slice(0, 7);
      state.report = await api("report", { month: state.month });
    }
    render();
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
  event.preventDefault();
  const form = event.target;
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
      state.ticket = await api("ticket", { code: values.get("code") });
      location.hash = receiptLink(state.ticket.code);
      render();
      return;
    }
    if (action === "admit") {
      const visit = await api("admit", { plate: values.get("plate"), minutes: Number(values.get("minutes")),
        building: Number(values.get("building")), spot: values.get("spot"), confirmed: values.has("confirmed") });
      state.arrival.plate = "";
      state.ticket = null;
      await refresh();
      location.hash = "orders";
      render();
      status(`${visit.spot} 已派位，停车码见停车单。`);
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

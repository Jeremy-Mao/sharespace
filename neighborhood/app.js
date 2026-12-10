"use strict";

const $ = (id) => document.getElementById(id);
const searchForm = $("search-form");
const dialog = $("booking-dialog");
const state = { spots: [], identity: null, search: null, query: null, selected: null, choice: null, revision: 0 };
const money = (cents) => "¥" + (cents / 100).toFixed(2);
const dateLabel = (value) => value.slice(0, 16).replace("T", " ");
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[char]);
const routes = {
  A: "从西门驶入后，靠左进入 A 区",
  B: "从西门沿主车道向东，靠左进入 B 区",
  C: "从西门驶入后，向南转入 C 区",
};

async function api(operation, data) {
  const options = data === undefined ? {} : {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
  };
  const response = await fetch("api/" + operation, options);
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.error || "操作未完成，请重试。");
    error.status = response.status;
    throw error;
  }
  return result;
}

function message(id, text = "", isError = false) {
  $(id).textContent = text;
  $(id).classList.toggle("error", isError);
}

function onSubmit(form, callback, messageId) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = event.submitter || form.querySelector('button[type="submit"]');
    if (button.disabled) return;
    button.disabled = true;
    message(messageId);
    try {
      await callback(new FormData(form), event);
    } catch (error) {
      message(messageId, error.message, true);
    } finally {
      button.disabled = false;
    }
  });
}

function chinaInput(date) {
  return new Date(date.getTime() + 8 * 3600_000).toISOString().slice(0, 16);
}

function suggestedArrival(now = new Date()) {
  const local = new Date(chinaInput(now) + "Z");
  local.setUTCMinutes(0, 0, 0);
  local.setUTCHours(local.getUTCHours() + 1);
  if (local.getUTCHours() >= 16) {
    local.setUTCDate(local.getUTCDate() + 1);
    local.setUTCHours(10);
  } else if (local.getUTCHours() < 10) {
    local.setUTCHours(10);
  }
  while (local.getUTCDay() === 0 || local.getUTCDay() === 6) local.setUTCDate(local.getUTCDate() + 1);
  return local.toISOString().slice(0, 16);
}

function searchValues() {
  const data = new FormData(searchForm);
  return {
    start: data.get("start"),
    minutes: Number(data.get("minutes")),
    building: Number(data.get("building")),
  };
}

function renderPlan() {
  const available = new Set(state.search?.spots.map((spot) => spot.id) || []);
  const zone = (name, building) => {
    const spots = state.spots.filter((spot) => spot.zone === name);
    const buildingMark = `<div class="building">${building} 号楼</div>`;
    return `<section class="zone zone-${name.toLowerCase()}">
      ${name === "C" ? "" : buildingMark}<h3>${name} 区 <small>${spots.length} 个</small></h3>
      <div class="spaces">${spots.map((spot) => {
        const status = !state.search ? "" : available.has(spot.id) ? "available" : "unavailable";
        const label = status === "available" ? "，可预约" : status === "unavailable" ? "，未匹配查询条件" : "";
        return `<button class="space ${status}" type="button" data-spot="${escapeHtml(spot.id)}"
          aria-label="${escapeHtml(spot.id + label)}" aria-pressed="${state.selected === spot.id}">${escapeHtml(spot.id)}</button>`;
      }).join("")}</div>${name === "C" ? buildingMark : ""}</section>`;
  };
  $("plan").innerHTML = zone("A", 1) + zone("B", 2) +
    '<div class="drive"><span>西门入口</span><span>主车道</span><span>东门出口</span></div>' + zone("C", 3);
  $("spot-count").textContent = state.spots.length;
  updateMapDetail();
}

function updateMapDetail() {
  const spot = state.spots.find((item) => item.id === state.selected);
  $("map-detail").textContent = spot
    ? `${spot.id} · 靠近 ${spot.building} 号楼 · ${routes[spot.zone]}`
    : "点选车位，查看位置和进场路线。";
}

function selectSpot(id) {
  state.selected = id;
  for (const button of $("plan").querySelectorAll("[data-spot]")) {
    button.setAttribute("aria-pressed", String(button.dataset.spot === id));
  }
  updateMapDetail();
}

$("plan").addEventListener("click", (event) => {
  const button = event.target.closest("[data-spot]");
  if (button) selectSpot(button.dataset.spot);
});

function showSearch(result) {
  $("results").replaceChildren();
  renderPlan();
  if (!result.spots.length) {
    message("visit-message", "这段时间没有可全程预约的车位。可试试缩短时长或更换到达时间。");
    return;
  }
  message("visit-message", `${result.spots.length} 个车位符合条件 · ${dateLabel(result.start)} 至 ${dateLabel(result.end)}`);
  $("results").innerHTML = result.spots.slice(0, 3).map((spot, index) =>
    `<article class="recommendation">
      <div class="section-head"><h3>${escapeHtml(spot.id)} <small>${index === 0 ? "推荐" : "备选"}</small></h3>
      <span class="price">${money(result.total)}</span></div>
      <p>全时段可预约 · 靠近 ${spot.building} 号楼</p>
      <button type="button" data-book="${escapeHtml(spot.id)}">预约此车位</button>
    </article>`).join("");
}

async function runSearch() {
  const query = searchValues();
  const revision = ++state.revision;
  message("visit-message", "正在检查全时段的可预约车位…");
  try {
    const result = await api("search", query);
    if (revision !== state.revision) return;
    state.query = query;
    state.search = result;
    state.selected = result.spots[0]?.id || null;
    showSearch(result);
  } catch (error) {
    if (revision === state.revision) message("visit-message", error.message, true);
    throw error;
  }
}

onSubmit(searchForm, runSearch, "visit-message");
searchForm.addEventListener("input", () => {
  state.revision++;
  state.search = null;
  state.query = null;
  $("results").replaceChildren();
  renderPlan();
  message("visit-message", "条件已更新，请重新查询。");
});

const chineseNumbers = { 零: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 半: 0.5 };
const asNumber = (value) => Object.hasOwn(chineseNumbers, value) ? chineseNumbers[value] : Number(value);

function parseRequest(text, now) {
  const local = new Date(chinaInput(now) + "Z");
  let date = text.match(/\b(\d{4}-\d{2}-\d{2})\b/)?.[1];
  if (!date) {
    const relative = text.match(/今天|明天|后天/)?.[0];
    const weekday = text.match(/(?:周|星期)([一二三四五六日天])/)?.[1];
    const dayIndex = weekday && ("日一二三四五六".indexOf(weekday === "天" ? "日" : weekday));
    if (!relative && !weekday) throw new Error("请加上到达日期，例如「明天」或「周五」。");
    const offset = relative ? { 今天: 0, 明天: 1, 后天: 2 }[relative] : (dayIndex - local.getUTCDay() + 7) % 7;
    local.setUTCDate(local.getUTCDate() + offset);
    date = local.toISOString().slice(0, 10);
  }
  const clock = text.match(/(\d{1,2})[:：](\d{2})/) ||
    text.match(/([0-9]{1,2}|[一二两三四五六七八九十])点(半|[0-9]{1,2})?/);
  const duration = text.match(/([0-9]+(?:\.[0-9]+)?|[一二两三四五六七八九十半])\s*(小时|分钟)/);
  if (!clock || !duration) throw new Error("请写明到达时间和停留时长，例如「下午两点到，停两小时」。");
  let hour = asNumber(clock[1]);
  if (/下午|晚上/.test(text) && hour < 12) hour += 12;
  if (/中午/.test(text) && hour < 11) hour += 12;
  const minute = clock[2] === "半" ? 30 : Number(clock[2] || 0);
  if (!(hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59)) throw new Error("请提供有效的到达时间。");
  return {
    start: `${date}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
    minutes: Math.round(asNumber(duration[1]) * (duration[2] === "小时" ? 60 : 1)),
    building: Number(text.match(/([123])\s*号楼/)?.[1] || 0),
  };
}

$("assistant-toggle").addEventListener("click", () => {
  const panel = $("assistant-panel");
  panel.hidden = !panel.hidden;
  $("assistant-toggle").setAttribute("aria-expanded", String(!panel.hidden));
  if (!panel.hidden) panel.elements.request.focus();
});

onSubmit($("assistant-panel"), async (form) => {
  const values = parseRequest(form.get("request"), new Date());
  for (const [key, value] of Object.entries(values)) searchForm.elements[key].value = value;
  searchForm.dispatchEvent(new Event("input"));
  if (!searchForm.reportValidity()) throw new Error("请核对查询表单中的到达时间和停留时长。");
  await runSearch();
  message("assistant-message", "已按上方表单查询车位，推荐理由见结果。");
}, "assistant-message");

$("results").addEventListener("click", (event) => {
  const button = event.target.closest("[data-book]");
  if (!button || !state.search) return;
  const spot = state.search.spots.find((row) => row.id === button.dataset.book);
  if (!spot) return;
  selectSpot(spot.id);
  state.choice = { ...state.query, spot: spot.id, quotedTotal: state.search.total };
  $("booking-summary").innerHTML = `<p><strong>${escapeHtml(spot.id)}</strong> · 靠近 ${spot.building} 号楼</p>
    <p>${dateLabel(state.search.start)} 至 ${dateLabel(state.search.end)}</p>
    <p>预计费用 <strong>${money(state.search.total)}</strong></p>`;
  message("booking-message");
  dialog.showModal();
});

$("close-dialog").addEventListener("click", () => dialog.close());

onSubmit($("booking-form"), async () => {
  let order;
  try {
    order = await api("book", state.choice);
  } catch (error) {
    if (error.status === 409) {
      dialog.close();
      try {
        await runSearch();
      } catch {
        // The search already displays its own error.
      }
      message("visit-message", error.message, true);
      return;
    }
    throw error;
  }
  dialog.close();
  state.search = null;
  $("results").replaceChildren();
  renderPlan();
  message("visit-message", "预约已确认。再次查询可查看更新后的车位。");
  $("lookup-form").elements.code.value = order.code;
  showOrder(order, true);
  location.hash = "lookup";
}, "booking-message");

function status(order) {
  return order.cancelled ? "已取消" : order.complete ? "已结束" : "已预约";
}

function showOrder(order, confirmed = false) {
  const spot = state.spots.find((row) => row.id === order.spot);
  $("lookup-result").innerHTML = `<article class="panel receipt">
    <h2>${confirmed ? "模拟预约成功" : status(order)} · ${escapeHtml(order.spot)}</h2>
    <p>${dateLabel(order.start)} 至 ${dateLabel(order.end)}</p>
    ${spot ? `<p>${routes[spot.zone]} · 靠近 ${spot.building} 号楼</p>` : ""}
    <p>模拟费用 <strong>${money(order.total)}</strong></p>
    <p>查询码 <code>${escapeHtml(order.code)}</code></p>
    ${order.canCancel ? '<button type="button" class="danger" id="cancel-order">取消预约</button>' : ""}
  </article>`;
  $("cancel-order")?.addEventListener("click", async (event) => {
    if (!window.confirm("取消后，该车位会重新开放预约。确认取消？")) return;
    const button = event.currentTarget;
    button.disabled = true;
    try {
      showOrder(await api("cancel", { code: order.code }));
      message("lookup-message", "预约已取消，模拟收费和分成已撤销。");
      if (state.search) await runSearch();
    } catch (error) {
      message("lookup-message", error.message, true);
    } finally {
      button.disabled = false;
    }
  });
}

onSubmit($("lookup-form"), async (form) => {
  $("lookup-result").replaceChildren();
  showOrder(await api("lookup", { code: form.get("code") }));
}, "lookup-message");

function timeText(minutes) {
  return String(Math.floor(minutes / 60)).padStart(2, "0") + ":" + String(minutes % 60).padStart(2, "0");
}

function timeMinutes(value) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function spotCard(spot, dashboard) {
  const isProperty = dashboard.identity.role === "property";
  const id = escapeHtml(spot.id);
  const today = chinaInput(new Date()).slice(0, 10);
  const days = [..."一二三四五六日"].map((day, index) =>
    `<label class="check"><input type="checkbox" name="days" value="${index}" ${spot.days.includes(index) ? "checked" : ""}>${day}</label>`).join("");
  return `<article class="panel">
    <h3>${id} <small>${spot.building} 号楼 · ${spot.enabled ? "启用" : "停用"}</small></h3>
    ${isProperty ? `<form class="stack manage-form" data-method="spot" data-spot="${id}">
      <label>车位归属<select name="owner">${dashboard.owners.map((name) =>
        `<option ${name === spot.owner ? "selected" : ""}>${escapeHtml(name)}</option>`).join("")}</select></label>
      <label>车位状态<select name="enabled"><option value="1" ${spot.enabled ? "selected" : ""}>启用</option>
      <option value="0" ${spot.enabled ? "" : "selected"}>停用</option></select></label>
      <button type="submit" class="secondary">保存车位</button></form>` : ""}
    <details>
      <summary>开放排期与临时关闭</summary>
      <form class="stack manage-form" data-method="schedule" data-spot="${id}">
        <fieldset class="weekdays"><legend>每周开放日</legend>${days}</fieldset>
        <div class="two-fields">
          <label>开放<input type="time" name="opens" value="${timeText(spot.opens)}" required></label>
          <label>结束<input type="text" name="closes" value="${timeText(spot.closes)}"
            pattern="([01][0-9]|2[0-3]):[0-5][0-9]|24:00" placeholder="18:00 或 24:00" required></label>
        </div>
        ${!isProperty && dashboard.spots.length > 1 ? '<label class="check"><input type="checkbox" name="all"> 应用到我的全部车位</label>' : ""}
        <button type="submit" class="secondary">保存排期</button>
      </form>
      <form class="stack manage-form" data-method="close" data-spot="${id}">
        <label>关闭开始<input type="datetime-local" name="start" value="${today}T10:00" required></label>
        <label>关闭结束<input type="datetime-local" name="end" value="${today}T12:00" required></label>
        <button type="submit" class="secondary">添加临时关闭</button>
      </form>
      <ul class="closure-list">${spot.closures.map((closure) =>
        `<li><span>${dateLabel(closure.start)} 至 ${dateLabel(closure.end)}</span>
        <button type="button" class="secondary" data-reopen="${closure.id}" data-spot="${id}">移除关闭</button></li>`).join("")}</ul>
    </details>
  </article>`;
}

function renderDashboard(dashboard) {
  const isProperty = dashboard.identity.role === "property";
  const sum = dashboard.orders.filter((order) => !order.cancelled)
    .reduce((total, order) => total + (isProperty ? order.propertyShare : order.ownerShare), 0);
  $("dashboard").innerHTML = `<div class="dashboard">
    <div class="section-head"><h2>${isProperty ? "物业后台" : "我的车位"} <small>${escapeHtml(dashboard.identity.name)}</small></h2>
    <strong>有效订单模拟分成 ${money(sum)}</strong></div>
    ${isProperty ? `<form class="panel stack manage-form" data-method="pricing">
      <h3>停车分成</h3><p class="muted">统一费率 ${money(dashboard.pricing.hourly)} / 小时</p>
      <div class="two-fields">
        <label>业主分成（%）<input type="number" min="0" max="100" name="percent" value="${dashboard.pricing.percent}" required></label>
      </div><button type="submit" class="secondary">保存分成比例</button></form>` : ""}
    <div class="dash-spots">${dashboard.spots.map((spot) => spotCard(spot, dashboard)).join("")}</div>
    <section class="panel"><h2>预约与模拟分成</h2>
      ${dashboard.orders.length ? `<div class="table-wrap"><table>
        <thead><tr><th>车位</th><th>时段</th><th>状态</th><th>模拟费用</th><th>业主分成</th>${isProperty ? "<th>物业分成</th>" : ""}</tr></thead>
        <tbody>${dashboard.orders.map((order) => `<tr>
          <td>${escapeHtml(order.spot)}</td><td>${dateLabel(order.start)} 至 ${dateLabel(order.end)}</td><td>${status(order)}</td>
          <td>${money(order.cancelled ? 0 : order.total)}</td><td>${money(order.cancelled ? 0 : order.ownerShare)}</td>
          ${isProperty ? `<td>${money(order.cancelled ? 0 : order.propertyShare)}</td>` : ""}
        </tr>`).join("")}</tbody></table></div>` : "<p class='muted'>还没有预约记录。</p>"}
    </section></div>`;
  for (const form of $("dashboard").querySelectorAll(".manage-form")) {
    onSubmit(form, async (values) => {
      const method = form.dataset.method;
      const spot = form.dataset.spot;
      const payloads = {
        spot: () => ({ spot, owner: values.get("owner"), enabled: Number(values.get("enabled")) }),
        schedule: () => ({
          spots: values.has("all") ? dashboard.spots.map((row) => row.id) : [spot],
          days: values.getAll("days").map(Number),
          opens: timeMinutes(values.get("opens")),
          closes: timeMinutes(values.get("closes")),
        }),
        close: () => ({ spot, start: values.get("start"), end: values.get("end") }),
        pricing: () => ({ percent: Number(values.get("percent")) }),
      };
      await api(method, payloads[method]());
      await loadDashboard(spot);
      message("account-message", "已保存。");
    }, "account-message");
  }
}

async function loadDashboard(openSpot) {
  const dashboard = await api("dashboard");
  renderDashboard(dashboard);
  if (openSpot) {
    for (const form of $("dashboard").querySelectorAll('[data-method="schedule"]')) {
      if (form.dataset.spot === openSpot) form.closest("details").open = true;
    }
  }
}

$("dashboard").addEventListener("click", async (event) => {
  const button = event.target.closest("[data-reopen]");
  if (!button) return;
  button.disabled = true;
  try {
    await api("reopen", { id: Number(button.dataset.reopen), spot: button.dataset.spot });
    await loadDashboard(button.dataset.spot);
    message("account-message", "临时关闭已移除。");
  } catch (error) {
    message("account-message", error.message, true);
  } finally {
    button.disabled = false;
  }
});

function updateIdentity() {
  $("login-form").hidden = Boolean(state.identity);
  $("logout").hidden = !state.identity;
  $("account-link").textContent = state.identity ? "管理工作台" : "业主 / 物业登录";
  if (!state.identity) $("dashboard").replaceChildren();
}

onSubmit($("login-form"), async (form) => {
  const result = await api("login", Object.fromEntries(form));
  state.identity = result.identity;
  $("login-form").reset();
  updateIdentity();
  await loadDashboard();
}, "account-message");

$("logout").addEventListener("click", async () => {
  try {
    await api("logout", {});
    state.identity = null;
    updateIdentity();
    message("account-message", "已退出登录。");
  } catch (error) {
    message("account-message", error.message, true);
  }
});

async function navigate() {
  const page = ["lookup", "account"].includes(location.hash.slice(1)) ? location.hash.slice(1) : "visit";
  for (const section of document.querySelectorAll(".view")) section.hidden = section.id !== page;
  for (const link of document.querySelectorAll("nav a")) {
    if (link.hash === "#" + page) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  if (page === "account" && state.identity) {
    try {
      await loadDashboard();
    } catch (error) {
      if (error.status === 401) {
        state.identity = null;
        updateIdentity();
      }
      message("account-message", error.message, true);
    }
  }
}

window.addEventListener("hashchange", navigate);
searchForm.elements.start.value = suggestedArrival();
api("site").then((site) => {
  state.spots = site.spots;
  state.identity = site.identity;
  renderPlan();
  updateIdentity();
  return navigate();
}).catch((error) => message("visit-message", error.message, true));

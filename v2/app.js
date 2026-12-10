/* ShareSpace 课堂演示，使用同一浏览器中的本地数据。 */
(function () {
  'use strict';

  var D = window.SSData;
  var B = window.SSBooking;
  var state = D.load();
  var sharedFields = ['spots', 'orders', 'messages', 'complaints', 'withdraws'];
  var navigation = [];
  state.messages = state.messages || [];
  try { state.role = sessionStorage.getItem('ss-demo-role') || state.role; } catch (error) {}

  var ui = {
    page: 'home',
    tab: 'upcoming',
    ownerTab: 'dashboard',
    adminTab: 'overview',
    selectedSpot: null,
    booking: null,
    draft: null,
    editingId: null,
    modal: null,
    filterPanel: false,
    detailPhoto: 0,
    roleMenu: false,
    selectedMarker: null,
    businessFrom: 'driver'
  };

  /* ============ 图标 ============ */
  var ICONS = {
    pin: '<path d="M12 21s7-5.7 7-11a7 7 0 1 0-14 0c0 5.3 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    right: '<path d="M9 6l6 6-6 6"/>',
    back: '<path d="M15 6l-6 6 6 6"/>',
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M9 20v-6h6v6"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l8.9 8.9 8.9-8.9a5.5 5.5 0 0 0 0-7.8z"/>',
    star: '<path d="M12 2l3 6.3 6.9 1-5 4.8 1.2 6.9L12 17.8 5.9 21l1.2-6.9-5-4.8 6.9-1z"/>',
    nav: '<path d="M3 11l18-8-8 18-2-8z"/><path d="M11 13l10-10"/>',
    filter: '<path d="M4 5h16M7 12h10M10 19h4"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M4 20h4l11-11-4-4L4 16z"/><path d="M14 6l4 4"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
    camera: '<rect x="3" y="7" width="18" height="14" rx="2"/><circle cx="12" cy="14" r="4"/><path d="M8 7l2-3h4l2 3"/>',
    check: '<path d="M4 12l5 5L20 6"/>',
    alert: '<path d="M12 3L2 21h20z"/><path d="M12 9v5M12 17v.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.5"/>',
    wallet: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M16 15h2"/>',
    car: '<path d="M5 17h14l1-5-2-5H6L4 12z"/><path d="M4 12h16"/><circle cx="7.5" cy="17.5" r="1.5"/><circle cx="16.5" cy="17.5" r="1.5"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    shield: '<path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z"/><path d="M9 12l2 2 4-4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    headset: '<path d="M4 14v-3a8 8 0 0 1 16 0v3"/><rect x="2" y="13" width="4" height="6" rx="2"/><rect x="18" y="13" width="4" height="6" rx="2"/><path d="M20 19a4 4 0 0 1-4 3h-3"/>',
    swap: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
    sparkle: '<path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8z"/><path d="M19 17l.7 2.3L22 20l-2.3.7L19 23l-.7-2.3L16 20l2.3-.7z"/>',
    building: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2M10 21v-3h4v3"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3.1-6 7-6s7 2.5 7 6"/><path d="M17 5a3 3 0 0 1 0 6M18 14c2.5.6 4 2.4 4 5"/>',
    doc: '<path d="M6 2h8l5 5v15H6z"/><path d="M14 2v5h5M9 12h7M9 16h7"/>',
    money: '<circle cx="12" cy="12" r="9"/><path d="M15 9c-.8-.9-2-1.3-3.3-1.3-1.8 0-3.2.9-3.2 2.2 0 3.2 6.5 1.2 6.5 4.4 0 1.3-1.4 2.3-3.3 2.3-1.4 0-2.7-.5-3.5-1.4M12 6v12"/>',
    minus: '<path d="M5 12h14"/>',
    phone: '<path d="M5 3h4l2 5-2.5 1.5a12 12 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    checkcircle: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
    refresh: '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M6 9A7 7 0 0 1 18 7l2 5M18 15a7 7 0 0 1-12 2l-2-5"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>'
  };
  function icon(name, size) {
    size = size || 20;
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || '') + '</svg>';
  }
  function logoSVG() {
    return '<svg viewBox="0 0 24 24"><path d="M12 23s8-6.8 8-13A8 8 0 1 0 4 10c0 6.2 8 13 8 13z" fill="#fff"/><text x="12" y="14.4" font-size="11" font-weight="900" text-anchor="middle" fill="#2878F0" font-family="Arial">P</text></svg>';
  }
  function stars(n) {
    var s = '';
    for (var i = 0; i < 5; i++) {
      s += '<svg width="12" height="12" viewBox="0 0 24 24" fill="' + (i < Math.round(n) ? 'currentColor' : '#E1E8F2') + '">' + ICONS.star + '</svg>';
    }
    return s;
  }
  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) {
    return Number(n || 0).toFixed(2).replace(/\.00$/, '');
  }

  /* ============ 插画生成（车位照片 / 地图） ============ */
  function photoHTML(s) {
    if (s.publicParking) return '<span class="public-parking-badge" aria-hidden="true">P</span>';
    return s && s.photoData ? '<img src="' + s.photoData + '" alt="车位照片" style="width:100%;height:100%;object-fit:cover">' : photoSVG(s ? s.photo : 0);
  }
  function photoSVG(v) {
    var palettes = [
      ['#7E97B8', '#CFDCEC', '#E9F0F9', '#415C80'], // 地下车库
      ['#93B6E4', '#DCE9F9', '#F2F6FC', '#5B7BA6'], // 室外停车场
      ['#9AC9AE', '#DDEFE2', '#F5FAF6', '#4E7A63']  // 住宅地面
    ];
    var p = palettes[v % 3] || palettes[0];
    var cars = '';
    var cx = [55, 175, 295];
    for (var i = 0; i < 3; i++) {
      var x = cx[i];
      var c = ['#FFFFFF', '#E25454', '#2878F0'][i];
      cars += '<g transform="translate(' + x + ',142)">' +
        '<rect x="8" y="20" width="64" height="28" rx="7" fill="' + c + '" opacity=".95"/>' +
        '<path d="M18 20l8-13h28l8 13z" fill="' + c + '" opacity=".85"/>' +
        '<rect x="24" y="9" width="32" height="11" rx="3" fill="#1B3150" opacity=".55"/>' +
        '<circle cx="22" cy="48" r="7" fill="#25354A"/><circle cx="58" cy="48" r="7" fill="#25354A"/>' +
        '</g>';
    }
    var background;
    if (v % 3 === 0) {
      background = '<rect width="400" height="240" fill="' + p[1] + '"/>' +
        '<rect width="400" height="72" fill="' + p[0] + '" opacity=".45"/>' +
        '<rect y="196" width="400" height="44" fill="' + p[3] + '" opacity=".25"/>' +
        '<rect x="34" y="60" width="22" height="180" fill="#F4F8FD" opacity=".9"/>' +
        '<rect x="196" y="60" width="22" height="180" fill="#F4F8FD" opacity=".9"/>' +
        '<rect x="358" y="60" width="22" height="180" fill="#F4F8FD" opacity=".9"/>' +
        '<rect x="0" y="188" width="400" height="4" fill="#fff" opacity=".8"/>';
    } else if (v % 3 === 1) {
      background = '<rect width="400" height="240" fill="' + p[0] + '"/>' +
        '<rect width="400" height="120" fill="' + p[1] + '"/>' +
        '<rect x="10" y="40" width="70" height="90" fill="' + p[3] + '" opacity=".3"/>' +
        '<rect x="90" y="20" width="90" height="110" fill="' + p[3] + '" opacity=".22"/>' +
        '<rect x="270" y="34" width="110" height="96" fill="' + p[3] + '" opacity=".28"/>' +
        '<rect y="186" width="400" height="54" fill="' + p[2] + '"/>';
    } else {
      background = '<rect width="400" height="240" fill="' + p[1] + '"/>' +
        '<rect y="160" width="400" height="80" fill="' + p[2] + '"/>' +
        '<circle cx="46" cy="70" r="34" fill="' + p[0] + '" opacity=".75"/>' +
        '<circle cx="360" cy="60" r="28" fill="' + p[0] + '" opacity=".7"/>' +
        '<rect x="0" y="150" width="400" height="6" fill="' + p[3] + '" opacity=".35"/>';
    }
    var lines = '<g stroke="#fff" stroke-width="3" opacity=".8">' +
      '<path d="M18 118l-6 66"/><path d="M140 118l-4 66"/><path d="M260 118l4 66"/><path d="M382 118l6 66"/>' +
      '<path d="M0 196h400" stroke-width="4"/></g>';
    return '<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' +
      background + lines + cars + '<rect width="400" height="240" fill="#17345D" opacity=".06"/></svg>';
  }

  function mapSVG() {
    return '<svg class="bg" viewBox="0 0 400 330" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">' +
      '<rect width="400" height="330" fill="#E9F1FB"/>' +
      '<rect x="8" y="12" width="104" height="80" rx="6" fill="#DCE8F7"/>' +
      '<rect x="136" y="8" width="92" height="64" rx="6" fill="#E0EBF8"/>' +
      '<rect x="262" y="10" width="126" height="72" rx="6" fill="#D9E6F6"/>' +
      '<rect x="10" y="126" width="94" height="76" rx="6" fill="#E1ECF8"/>' +
      '<rect x="252" y="110" width="136" height="88" rx="6" fill="#DDE9F7"/>' +
      '<rect x="12" y="246" width="130" height="72" rx="6" fill="#DAE7F6"/>' +
      '<rect x="176" y="232" width="92" height="86" rx="6" fill="#E2EDF9"/>' +
      '<rect x="302" y="238" width="88" height="80" rx="6" fill="#DAE8F7"/>' +
      '<rect x="120" y="96" width="112" height="106" rx="8" fill="#D8EDD9"/>' +
      '<path d="M0 104h400" stroke="#fff" stroke-width="16"/><path d="M0 104h400" stroke="#CBD9EA" stroke-width="1"/>' +
      '<path d="M0 222h400" stroke="#fff" stroke-width="14"/><path d="M0 222h400" stroke="#CBD9EA" stroke-width="1"/>' +
      '<path d="M120 0v330" stroke="#fff" stroke-width="14"/><path d="M120 0v330" stroke="#CBD9EA" stroke-width="1"/>' +
      '<path d="M246 0v330" stroke="#fff" stroke-width="14"/><path d="M246 0v330" stroke="#CBD9EA" stroke-width="1"/>' +
      '<path d="M0 316h400" stroke="#fff" stroke-width="10"/>' +
      '<text x="150" y="152" fill="#6C9A76" font-size="10" font-weight="700">中央绿地</text>' +
      '<text x="18" y="86" fill="#93A9C4" font-size="9">花园东路</text>' +
      '<text x="270" y="216" fill="#93A9C4" font-size="9">建国路</text>' +
      '<text x="130" y="300" fill="#93A9C4" font-size="9">翠湖路</text>' +
      '</svg>';
  }

  /* ============ 通用工具 ============ */
  function toast(msg) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }
  function getSpot(id) {
    for (var i = 0; i < state.spots.length; i++) if (state.spots[i].id === id) return state.spots[i];
    return window.SSParking.bookingSpot(id);
  }
  function getOrder(id) {
    for (var i = 0; i < state.orders.length; i++) if (state.orders[i].id === id) return state.orders[i];
    return null;
  }
  function persist() { D.save(state); }

  function readSharedState() {
    var saved = D.load();
    sharedFields.forEach(function (field) { state[field] = saved[field] || []; });
  }

  function handleActionError(error) {
    console.error(error);
    readSharedState();
    render(false);
    toast('操作未能保存。请确认浏览器允许本地存储，并检查存储空间。');
  }

  function newId(prefix) {
    return prefix + (crypto.randomUUID ? crypto.randomUUID().slice(0, 12) :
      Date.now().toString(36) + Math.random().toString(36).slice(2, 7));
  }

  function audienceMessages() {
    var a = state.role === 'owner' ? 'owner' : state.role === 'manager' ? 'manager' : 'driver';
    return state.messages.filter(function (m) { return m.audience === a || m.audience === 'all'; });
  }
  function unreadCount() {
    return audienceMessages().filter(function (m) { return !m.isRead; }).length;
  }
  function timeAgo(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    var diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return '刚刚';
    if (diff < 3600) return Math.floor(diff / 60) + ' 分钟前';
    if (diff < 86400) return Math.floor(diff / 3600) + ' 小时前';
    return d.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  }
  function statusClass(s) {
    return ({ '待支付': 'amber', '已预约': 'blue', '使用中': 'green', '已完成': 'gray', '已取消': 'red', '已过期': 'gray', '待审核': 'amber', '已上线': 'green', '已下线': 'gray' })[s] || 'gray';
  }
  function timeToMin(t) {
    return B.minutes(t);
  }
  function durationText(h) {
    if (h === 0.5) return '30 分钟';
    return money(h) + ' 小时';
  }
  function split(amount) {
    return B.quote({ price: amount }, '00:00', '01:00').sp;
  }
  function smartPrice(spot) {
    var otherPrices = 0, n = 0;
    state.spots.forEach(function (s) { if (s.id !== spot.id && s.status === 'active') { otherPrices += s.price; n++; } });
    var avg = n ? otherPrices / n : spot.price;
    var now = new Date(Date.now() + 8 * 3600000).getUTCHours();
    var peak = now >= 8 && now <= 10 || now >= 17 && now <= 19;
    var demand = 1 + (spot.occupancy - 0.5) * 0.25 + (peak ? 0.1 : 0);
    var rec = Math.round((avg * 0.45 + spot.price * 0.55) * demand * 2) / 2;
    var diff = rec - spot.price;
    return {
      rec: rec,
      diff: diff,
      text: diff > 0.2 ? '当前需求较高，建议上调至 ¥' + money(rec) + '/h' :
        diff < -0.2 ? '当前需求偏低，建议下调至 ¥' + money(rec) + '/h' :
          '当前定价合理，建议保持 ¥' + money(rec) + '/h'
    };
  }
  function predict(spot) {
    var base = [0.32, 0.55, 0.82, 0.68, 0.9, 0.74];
    var labels = ['现在', '+1h', '+2h', '+3h', '+4h', '+5h'];
    return { labels: labels, values: base.map(function (v) { return Math.min(0.98, Math.max(0.12, v * (0.7 + spot.occupancy * 0.5))); }) };
  }
  function filteredSpots() {
    var q = (state.searchText || '').trim().toLowerCase();
    var arr = state.spots.filter(function (s) {
      if (s.status !== 'active') return false;
      if (!q) return true;
      return (s.name + s.area + s.address + s.spotNo + s.tags.join('')).toLowerCase().indexOf(q) >= 0;
    });
    if (state.filter.key === 'time') {
      var now = Date.now();
      var time = new Date(now + 8 * 3600000);
      var start = time.getUTCHours() * 60 + time.getUTCMinutes() + 1;
      arr = arr.filter(function (s) {
        return start + 30 <= 1440 && !B.check(s, {
          date: D.dateStr(0), start: B.timeAt(start), end: B.timeAt(start + 30)
        }, state.orders, now);
      });
    }
    if (state.filter.maxPrice) arr = arr.filter(function (s) { return s.price <= state.filter.maxPrice; });
    if (state.filter.area && state.filter.area !== '全部区域') arr = arr.filter(function (s) { return s.area === state.filter.area; });
    var key = state.filter.key;
    if (key === 'price') arr.sort(function (a, b) { return a.price - b.price; });
    else if (key === 'distance') arr.sort(function (a, b) { return a.distance - b.distance; });
    else if (key === 'rating') arr.sort(function (a, b) { return b.rating - a.rating; });
    else arr.sort(function (a, b) { return (b.rating * 10 - b.price * 0.3 - b.distance / 300) - (a.rating * 10 - a.price * 0.3 - a.distance / 300); });
    return arr;
  }

  /* ============ 页面片段 ============ */
  function bellButton() {
    var n = unreadCount();
    return '<button class="icon-btn bell-btn" data-act="messages" title="消息中心">' + icon('bell', 18) +
      (n ? '<span class="badge">' + (n > 99 ? '99+' : n) + '</span>' : '') + '</button>';
  }
  function refreshBell() {
    var n = unreadCount();
    var bells = document.querySelectorAll ? document.querySelectorAll('.bell-btn') : [];
    for (var i = 0; i < bells.length; i++) {
      var btn = bells[i], badge = btn.querySelector('.badge');
      if (n && !badge) {
        var sp = document.createElement('span'); sp.className = 'badge'; sp.textContent = n > 99 ? '99+' : n; btn.appendChild(sp);
      } else if (n && badge) badge.textContent = n > 99 ? '99+' : n;
      else if (!n && badge && badge.parentNode) badge.parentNode.removeChild(badge);
    }
  }
  function topBar(title, showBack) {
    if (showBack) {
      return '<div class="topbar"><button class="back-btn" data-act="back">' + icon('back', 22) + '</button>' +
        '<div class="topbar-title">' + esc(title) + '</div>' + bellButton() + '</div>';
    }
    return '<div class="topbar"><div class="brand"><div class="brand-logo">' + logoSVG() + '</div>' +
      '<div>ShareSpace<small>' + (state.role === 'driver' ? '让每一个闲置车位创造价值' : state.role === 'owner' ? '业主工作台' : '平台运营中心') + '</small></div></div>' +
      bellButton() +
      '<button class="role-pill" data-act="role-open">' + icon('swap', 13) + roleName() + icon('down', 12) + '</button></div>';
  }
  function roleName() {
    return ({ driver: '停车用户', owner: '车位业主', manager: '物业管理' })[state.role];
  }
  function bottomNav() {
    var items;
    if (state.role === 'driver') {
      items = [
        { p: 'home', n: '首页', i: 'map' }, { p: 'orders', n: '订单', i: 'doc' },
        { p: 'messages', n: '消息', i: 'bell' }, { p: 'favorites', n: '收藏', i: 'heart' }, { p: 'profile', n: '我的', i: 'user' }
      ];
    } else {
      items = [
        { p: 'dashboard', n: '概览', i: 'grid' }, { p: 'spots', n: '车位', i: 'pin' },
        { p: 'messages', n: '消息', i: 'bell' }, { p: 'publish', n: '发布', i: 'plus' }, { p: 'earnings', n: '收益', i: 'wallet' }
      ];
    }
    return '<div class="bottom-nav">' + items.map(function (it) {
      var active = ui.page === it.p || (it.p === 'spots' && ui.page === 'publish') || (it.p === 'orders' && (ui.page === 'orderDetail' || ui.page === 'success'));
      return '<button class="nav-item ' + (active ? 'active' : '') + '" data-act="go" data-page="' + it.p + '">' + icon(it.i) + '<span>' + it.n + '</span></button>';
    }).join('') + '</div>';
  }

  /* ----- 首页 ----- */
  function renderHome() {
    var search =
      '<div class="page tight">' +
      '<a class="home-cta city-map-entry" href="shanghai.html"><span class="ico">' + icon('map', 18) + '</span>' +
      '<span class="grow"><b>上海停车地图</b><span>徐汇区错峰共享停车场及公开收费</span></span></a>' +
      '<div class="search-wrap">' + icon('search') +
      '<input class="search-input" id="searchInput" data-field="searchText" value="' + esc(state.searchText) + '" placeholder="搜索小区、街道或目的地">' +
      '</div><div class="between" style="margin-bottom:12px">' +
      '<div style="font-size:12px;color:var(--muted);display:flex;align-items:center;gap:4px">' + icon('pin', 14) +
      '中关村南区 · 课堂演示</div>' +
      '<button class="icon-btn" data-act="filter-more">' + icon('filter', 16) + '</button></div>' +
      '<button class="home-cta" data-act="go" data-page="submit"><span class="ico">' + icon('doc', 18) + '</span>' +
      '<span class="grow"><b>客户提交订单</b><span>按车位和时段录入一笔演示预约</span></span></button>' +
      '<button class="home-cta assistant-cta" data-act="go" data-page="assistant"><span class="ico">' + icon('sparkle', 18) + '</span>' +
      '<span class="grow"><b>停车助手</b><span>按时间、预算与距离推荐可预约车位</span></span></button>' +
      '<div id="results">' + resultsHTML() + '</div></div>';
    return search;
  }
  function resultsHTML() {
    var arr = filteredSpots();
    var chips = [
      { k: 'recommend', n: '推荐' }, { k: 'price', n: '价格最低' }, { k: 'distance', n: '距离最近' },
      { k: 'rating', n: '评分最高' }, { k: 'time', n: '现在可用' }
    ];
    var chipHTML = '<div class="filter-chips" style="margin-bottom:12px">' + chips.map(function (c) {
      return '<button class="chip ' + (state.filter.key === c.k ? 'active' : '') + '" data-act="filter" data-key="' + c.k + '">' + c.n + '</button>';
    }).join('') + '</div>';
    var toggle = '<div class="between" style="margin-bottom:10px"><div style="font-weight:750;color:var(--navy)">附近车位 <span style="color:var(--muted);font-weight:500;font-size:12px">(' + arr.length + ')</span></div>' +
      '<div class="view-toggle"><button class="' + (state.filter.view === 'map' ? 'active' : '') + '" data-act="view" data-v="map">' + icon('map', 13) + '地图</button>' +
      '<button class="' + (state.filter.view === 'list' ? 'active' : '') + '" data-act="view" data-v="list">' + icon('list', 13) + '列表</button></div></div>';

    var mapHTML = '';
    if (state.filter.view === 'map') {
      var markers = arr.map(function (s) {
        return '<button class="map-marker ' + (ui.selectedMarker === s.id ? 'hot' : '') + '" style="left:' + s.mapX + '%;top:' + s.mapY + '%" data-act="marker" data-id="' + s.id + '">¥' + money(s.price) + '/h</button>';
      }).join('');
      var pop = '';
      if (ui.selectedMarker) {
        var s = getSpot(ui.selectedMarker);
        if (s && arr.includes(s)) pop = '<div class="map-pop"><div class="photo">' + photoHTML(s) + '</div>' +
          '<div class="grow"><b style="font-size:13px">' + esc(s.name) + '</b>' +
          '<div class="map-meta">' + icon('pin', 12) + s.distance + 'm · ' + s.area + '</div>' +
          '<div style="color:var(--blue);font-weight:800;font-size:14px">¥' + money(s.price) + '<span style="font-size:10px;color:var(--muted)">/h</span></div></div>' +
          '<button class="btn btn-primary btn-sm" data-act="detail" data-id="' + s.id + '">查看</button></div>';
      }
      mapHTML = '<div class="map-wrap">' + mapSVG() +
        '<div class="map-legend"><span style="width:8px;height:8px;border-radius:50%;background:var(--blue)"></span>共享车位 · 示意地图</div>' +
        '<div class="me-marker" style="left:48%;top:56%"></div>' + markers + pop + '</div>';
    }
    var listHTML = arr.map(function (s) { return spotCard(s); }).join('');
    if (!arr.length) listHTML = emptyHTML('没有找到相关车位', '换个关键词或筛选条件试试');
    return chipHTML + toggle + mapHTML + listHTML;
  }

  function renderAssistant() {
    var criteria = ui.assistantCriteria || Object.assign(defaultSlot(filteredSpots()[0]), {
      budget: 10, distance: 800
    });
    var matches = ui.assistantCriteria && !ui.assistantError ?
      B.recommendations(state.spots, state.orders, criteria, Date.now()) : null;
    return '<div class="page">' +
      '<div class="submit-hero"><h3>找一个合适的车位</h3><p>助手按预约时段、预算与步行距离筛选，再优先推荐距离近的车位。</p></div>' +
      '<form class="card assistant-form" id="assistant-form">' +
      '<label class="field">停车日期<input class="input" type="date" name="date" required min="' + D.dateStr(0) +
      '" max="' + D.dateStr(6) + '" value="' + esc(criteria.date) + '"></label>' +
      '<div class="row gap12"><label class="field grow">开始时间<select class="select" name="start">' + timeSelect(criteria.start) + '</select></label>' +
      '<label class="field grow">结束时间<select class="select" name="end">' + timeSelect(criteria.end) + '</select></label></div>' +
      '<div class="row gap12"><label class="field grow">每小时预算（元）<input class="input" type="number" name="budget" min="1" max="99" step="0.5" required value="' + esc(criteria.budget) + '"></label>' +
      '<label class="field grow">最远步行距离（米）<input class="input" type="number" name="distance" min="1" max="5000" required value="' + esc(criteria.distance) + '"></label></div>' +
      '<button class="btn btn-primary btn-lg" type="submit">查找车位</button></form>' +
      (ui.assistantError ? '<div class="notice" role="status">' + esc(ui.assistantError) + '</div>' : '') +
      (matches ? assistantMatches(matches, criteria) : '') + '</div>';
  }

  function assistantMatches(matches, criteria) {
    if (!matches.length) return emptyHTML('这个时段没有符合条件的车位', '试试调整时间、预算或距离。');
    return '<h3 class="card-title assistant-results">推荐车位</h3>' + matches.map(function (spot) {
      var quote = B.quote(spot, criteria.start, criteria.end);
      return '<div class="card"><div class="between gap12"><div><b>' + esc(spot.name) + '</b>' +
        '<p class="sub">时段空闲 · 步行约 ' + spot.distance + ' 米 · ¥' + money(spot.price) + '/小时</p></div>' +
        '<button class="btn btn-line btn-sm" data-act="assistant-book" data-id="' + esc(spot.id) + '">确认时段</button></div>' +
        '<div class="slot-feedback">该时段预计 ¥' + money(quote.amount) + '</div></div>';
    }).join('');
  }

  document.addEventListener('submit', function (event) {
    if (event.target.id !== 'assistant-form') return;
    event.preventDefault();
    var data = new FormData(event.target);
    var criteria = {
      date: data.get('date'), start: data.get('start'), end: data.get('end'),
      budget: Number(data.get('budget')), distance: Number(data.get('distance'))
    };
    readSharedState();
    ui.assistantCriteria = criteria;
    ui.assistantError = B.minutes(criteria.end) <= B.minutes(criteria.start) ? '结束时间需要晚于开始时间。' : '';
    render(false);
  });
  function spotCard(s) {
    var on = state.favorites.indexOf(s.id) >= 0;
    var sp = smartPrice(s);
    return '<div class="spot-card" data-act="detail" data-id="' + s.id + '">' +
      '<div class="spot-photo">' + photoHTML(s) +
      '<button class="fav-btn ' + (on ? 'on' : '') + '" data-act="fav" data-id="' + s.id + '">' + icon('heart', 17) + '</button>' +
      '<span class="photo-count">实景照片 · 3 张</span></div>' +
      '<div class="spot-body"><div class="spot-head"><div class="grow"><div class="spot-name">' + esc(s.name) + '</div>' +
      '<div class="sub" style="margin-top:3px">' + s.area + ' · ' + s.type + '</div></div>' +
      '<div class="spot-price"><b>¥' + money(s.price) + '</b><span>/h</span></div></div>' +
      '<div class="row gap12" style="margin-top:9px"><span class="rating">' + icon('star', 13) + s.rating + ' <span style="color:var(--muted);font-weight:500">(' + s.reviews + ')</span></span>' +
      '<span class="sub">·</span><span class="sub">' + icon('pin', 12) + ' ' + s.distance + 'm · ' + s.duration + '</span></div>' +
      '<div class="avail-line"><span>' + icon('clock', 13) + ' 可预约 <b style="color:var(--ink)">' + s.schedule.start + '–' + s.schedule.end + '</b></span>' +
      '<span class="tag green">现在空闲</span></div>' +
      (sp.diff > 0.2 ? '<div class="smart-line">' + icon('sparkle') + ' 智能建议：' + sp.text + '</div>' : '') +
      '</div></div>';
  }
  function emptyHTML(title, sub) {
    return '<div class="empty">' + icon('search', 52) + '<b>' + esc(title) + '</b><span>' + esc(sub || '') + '</span></div>';
  }

  /* ----- 详情 ----- */
  function renderDetail() {
    var s = getSpot(ui.selectedSpot);
    if (!s) return emptyHTML('车位不存在', '');
    var on = state.favorites.indexOf(s.id) >= 0;
    var sp = smartPrice(s);
    var pred = predict(s);
    var dayNames = ['日', '一', '二', '三', '四', '五', '六'];
    var days = dayNames.map(function (d, i) {
      return '<div class="day-chip ' + (s.schedule.days.indexOf(i) >= 0 ? 'on' : '') + '">周' + d + '</div>';
    }).join('');
    var reviews = [
      { n: '李*', t: '车位很好找，地库干净，业主回复也快，下次还来。', r: 5, d: '2 天前' },
      { n: '王*', t: '价格合理，入场很方便，推荐。', r: 5, d: '5 天前' },
      { n: '赵*', t: '整体不错，就是晚高峰入口有点堵。', r: 4, d: '1 周前' }
    ];
    return '<div class="hero-photo">' + photoHTML(s) +
      '<button class="hero-back" data-act="back">' + icon('back', 20) + '</button>' +
      '<div class="hero-dots"><i class="on"></i><i></i><i></i></div></div>' +
      '<div class="detail-head"><div class="between"><div>' +
      '<div class="spot-name" style="font-size:20px">' + esc(s.name) + '</div>' +
      '<div class="sub" style="margin-top:4px;display:flex;align-items:center;gap:4px">' + icon('pin', 13) + esc(s.address) + '</div></div>' +
      '<button class="fav-btn ' + (on ? 'on' : '') + '" style="position:static;box-shadow:none;background:var(--light2)" data-act="fav" data-id="' + s.id + '">' + icon('heart', 18) + '</button></div>' +
      '<div class="row gap12" style="margin-top:10px"><span class="rating">' + icon('star', 14) + s.rating + ' 分</span>' +
      '<span class="sub">' + s.reviews + ' 条评价</span><span class="tag">' + s.area + '</span>' +
      '<span class="tag gray">' + s.distance + 'm</span></div></div>' +

      '<div class="page">' +
      '<div class="card"><div class="card-title">车位信息</div>' +
      '<div class="info-grid" style="margin-top:12px">' +
      '<div class="info-cell"><div class="k">车位编号</div><div class="v">' + esc(s.spotNo) + '</div></div>' +
      '<div class="info-cell"><div class="k">车位类型</div><div class="v">' + esc(s.type) + '</div></div>' +
      '<div class="info-cell"><div class="k">尺寸规格</div><div class="v">' + esc(s.size) + '</div></div>' +
      '<div class="info-cell"><div class="k">距您位置</div><div class="v">' + s.distance + 'm · ' + s.duration + '</div></div>' +
      '</div><div class="divider"></div>' +
      '<div style="font-size:12px;font-weight:700;color:var(--ink2)">' + icon('nav', 14) + ' 入场方式</div>' +
      '<p class="sub" style="margin-top:5px;line-height:1.7">' + esc(s.entry) + '</p>' +
      '<div class="tag" style="margin-top:9px">' + s.tags.map(function (t) { return esc(t); }).join(' · ') + '</div></div>' +

      '<div class="card"><div class="card-title">可预约时间</div>' +
      '<div class="schedule-grid" style="margin-top:12px">' + days + '</div>' +
      '<div class="avail-line"><span>每日共享时段</span><b style="color:var(--blue)">' + s.schedule.start + ' – ' + s.schedule.end + '</b></div>' +
      (s.tempSlot ? '<div class="notice">' + icon('sparkle') + '<span>车位备注 <b>' + esc(s.tempSlot) + '</b></span></div>' : '') +
      '</div>' +

      '<div class="card"><div class="card-title">业主停车规则</div>' +
      s.rules.map(function (r) { return '<div class="rule-item">' + icon('checkcircle', 14) + '<span>' + esc(r) + '</span></div>'; }).join('') +
      '</div>' +

      '<div class="card"><div class="card-title">' + icon('sparkle', 16) + ' 智能价格建议</div>' +
      '<div class="notice"><span>' + icon('info') + '</span><span>' + sp.text + '<br><span class="sub">根据平台参考均价、时段及样例占用率计算</span></span></div>' +
      '<div class="divider"></div><div style="font-size:12px;font-weight:700;color:var(--navy)">未来 6 小时需求示意</div>' +
      barChart(pred.labels, pred.values.map(function (v) { return Math.round(v * 100); }), '#2878F0') +
      '</div>' +

      '<div class="card"><div class="card-title">车位评价 <span class="more">' + s.reviews + ' 条</span></div>' +
      reviews.map(function (r) {
        return '<div class="review"><div class="avatar">' + esc(r.n.charAt(0)) + '</div><div class="grow">' +
          '<div class="between"><b style="font-size:12px">' + esc(r.n) + '</b><span class="sub">' + r.d + '</span></div>' +
          '<div class="star-row">' + stars(r.r) + '</div><p class="sub" style="margin-top:4px;line-height:1.6">' + esc(r.t) + '</p></div></div>';
      }).join('') + '</div></div>' +

      '<div class="bottom-bar"><div class="price-info"><b>¥' + money(s.price) + '</b><span class="sub"> /小时</span>' +
      '<div class="sub">已优惠 ¥0 · 含三方分成</div></div>' +
      '<button class="btn btn-primary btn-lg" style="width:auto;padding:0 26px" data-act="book" data-id="' + s.id + '">立即预约</button></div>';
  }

  /* ----- 预约支付 ----- */
  function timeOptions(step) {
    step = step || 30;
    return Array.from({ length: 1440 / step + 1 }, function (_, index) { return B.timeAt(index * step); });
  }

  function timeSelect(selected) {
    return timeOptions().map(function (time) {
      return '<option' + (time === selected ? ' selected' : '') + '>' + time + '</option>';
    }).join('');
  }

  function defaultSlot(spot) {
    return B.firstSlot(spot, state.orders, Date.now()) ||
      { date: D.dateStr(0), start: '09:00', end: '10:00' };
  }

  function initBooking(id, slot) {
    ui.selectedSpot = id;
    ui.booking = Object.assign({}, slot || defaultSlot(getSpot(id)), { method: 'wechat' });
  }

  function bookingCalc() {
    var b = ui.booking, s = getSpot(ui.selectedSpot);
    return B.quote(s, b.start, b.end);
  }

  function bookingFeedback(spot, slot) {
    var error = B.check(spot, slot, state.orders, Date.now());
    return error ? '<span class="slot-unavailable">' + esc(error) + '</span>' :
      '<span class="slot-available">' + (spot.publicParking ? '该时段可提交模拟预约 · 真实车位余量未知' : '该时段当前可以预约') + '</span>';
  }

  function renderBooking() {
    var s = getSpot(ui.selectedSpot);
    if (!s) return emptyHTML('车位不存在', '');
    var b = ui.booking;
    var c = bookingCalc();
    var dates = '';
    for (var i = 0; i < 7; i++) {
      var ds = D.dateStr(i);
      var d = new Date(ds.replace(/-/g, '/'));
      dates += '<button class="date-cell ' + (b.date === ds ? 'on' : '') + '" data-act="date" data-date="' + ds + '">' +
        '<div class="w">' + (i === 0 ? '今天' : D.weekOf(ds).replace('周', '周')) + '</div><div class="d">' + d.getDate() + '</div></button>';
    }
    var step = s.publicParking ? 15 : 30;
    var opts = timeOptions(step).map(function (t) {
      return '<option value="' + t + '"' + (t === b.start ? ' selected' : '') + '>' + t + '</option>';
    }).join('');
    var optsEnd = timeOptions(step).map(function (t) {
      return '<option value="' + t + '"' + (t === b.end ? ' selected' : '') + '>' + t + '</option>';
    }).join('');
    return '<div class="page">' +
      '<div class="card"><div class="row gap10" style="gap:10px">' +
      '<div style="width:62px;height:62px;border-radius:10px;overflow:hidden;flex:0 0 auto">' + photoHTML(s) + '</div>' +
      '<div class="grow"><b style="font-size:14px">' + esc(s.name) + '</b><div class="sub">' + esc(s.spotNo) + ' · ' + esc(s.area) + '</div>' +
      '<div class="sub" style="margin-top:3px;color:var(--blue);font-weight:700">' +
      (s.publicParking ? '公开临停价 ¥' + money(s.price) + '/h · 模拟预约' : '¥' + money(s.price) + '/h · ' + s.rating + ' 分') + '</div></div></div></div>' +
      (s.publicParking ? '<div class="notice">' + icon('info') +
        '<span>场库资料来自公开清单。预约、费用和余量均为课堂演示，真实余量未知。<br><a href="shanghai.html">返回上海停车地图</a></span></div>' : '') +

      '<div class="card"><div class="card-title">选择停车日期</div>' +
      '<div class="row gap8" style="overflow-x:auto;padding-top:12px">' + dates + '</div></div>' +

      '<div class="card"><div class="card-title">选择停车时段</div>' +
      '<div class="row gap12" style="margin-top:12px"><div class="grow"><label class="sub">开始时间</label>' +
      '<select class="select" data-field="bs" style="margin-top:5px">' + opts + '</select></div>' +
      '<div style="padding-top:26px;color:var(--muted)">→</div>' +
      '<div class="grow"><label class="sub">结束时间</label>' +
      '<select class="select" data-field="be" style="margin-top:5px">' + optsEnd + '</select></div></div>' +
      '<div class="notice">' + icon('clock') + '<span>' + (s.publicParking ?
        '按公开共享时段筛选，普通周末适用规则未确认。' : '共享时段 ' + s.schedule.start + '–' + s.schedule.end) +
      '</span></div><div class="slot-feedback" id="booking-feedback" aria-live="polite">' + bookingFeedback(s, b) + '</div></div>' +

      '<div class="card"><div class="card-title">价格明细</div>' +
      '<div id="bk-detail">' + bookingDetailHTML(c, s) + '</div></div>' +

      '<div class="card"><div class="card-title">支付方式 <span class="sub" style="font-weight:500">模拟支付</span></div>' +
      '<div class="pay-option ' + (b.method === 'wechat' ? 'on' : '') + '" data-act="pay" data-m="wechat">' +
      '<span class="pay-icon" style="background:#22C55E">微</span><b class="grow">微信支付</b><span class="radio ' + (b.method === 'wechat' ? 'on' : '') + '"></span></div>' +
      '<div class="pay-option ' + (b.method === 'alipay' ? 'on' : '') + '" data-act="pay" data-m="alipay">' +
      '<span class="pay-icon" style="background:#1677FF">支</span><b class="grow">支付宝</b><span class="radio ' + (b.method === 'alipay' ? 'on' : '') + '"></span></div>' +
      '<div class="notice">' + icon('shield') + '<span>演示环境，不会调用真实支付接口，也不会产生任何扣款。</span></div></div>' +

      '<div style="height:16px"></div></div>' +
      '<div class="bottom-bar"><div class="price-info"><span class="sub">合计</span><b id="bk-total-bar">¥' + money(c.amount) + '</b></div>' +
      '<button class="btn btn-primary btn-lg" style="width:auto;padding:0 26px" id="payBtn" data-act="pay-confirm">确认支付</button></div>';
  }
  function bookingDetailHTML(c, s) {
    var invalid = c.hours <= 0;
    return '<div class="price-row"><span>停车单价</span><span>¥' + money(s.price) + ' / 小时</span></div>' +
      '<div class="price-row"><span>停车时长</span><span>' + (invalid ? '<span style="color:var(--red)">结束时间需晚于开始时间</span>' : durationText(c.hours)) + '</span></div>' +
      '<div class="price-row"><span>停车费用</span><span>¥' + money(s.price) + ' × ' + money(c.hours) + '</span></div>' +
      '<div class="price-row total"><span>应付总额</span><b>¥' + money(c.amount) + '</b></div>' +
      '<div class="divider"></div>' +
      '<div style="font-size:12px;font-weight:700;color:var(--navy)">费用分配（三方分成）</div>' +
      '<div class="split-bar"><i style="width:70%;background:#2878F0"></i><i style="width:10%;background:#18A97A"></i><i style="width:20%;background:#E89A20"></i></div>' +
      '<div class="split-legend"><span>业主 70%<b>¥' + money(c.sp.owner) + '</b></span>' +
      '<span style="text-align:center">物业 10%<b>¥' + money(c.sp.property) + '</b></span>' +
      '<span style="text-align:right">平台 20%<b>¥' + money(c.sp.platform) + '</b></span></div>';
  }
  function updateBooking() {
    var c = bookingCalc(), s = getSpot(ui.selectedSpot);
    var box = document.getElementById('bk-detail');
    if (box) box.innerHTML = bookingDetailHTML(c, s);
    var bar = document.getElementById('bk-total-bar');
    if (bar) bar.textContent = '¥' + money(c.amount);
    var btn = document.getElementById('payBtn');
    if (btn) btn.disabled = c.hours <= 0;
    var feedback = document.getElementById('booking-feedback');
    if (feedback) feedback.innerHTML = bookingFeedback(s, ui.booking);
  }

  function renderSuccess(order) {
    if (!order) return emptyHTML('暂无预约结果', '可以在订单页查看历史记录');
    var s = getSpot(order.spotId) || { name: order.spotName, address: '', entry: '', spotNo: '—' };
    return '<div class="page" style="text-align:center;padding-top:34px">' +
      '<div style="width:70px;height:70px;border-radius:50%;background:var(--green-bg);color:var(--green);display:flex;align-items:center;justify-content:center;margin:0 auto 14px">' + icon('check', 36) + '</div>' +
      '<h2 style="font-size:20px;color:var(--navy)">预约成功！</h2>' +
      '<p class="sub" style="margin-top:6px">' + (order.publicParking ? '模拟订单已保存。真实停车请通过场库或「上海停车」办理。' : '预约已保存，请按所选时段停车') + '</p>' +
      (order.publicParking ? '<a class="sub" href="shanghai.html">返回上海停车地图</a>' : '') +
      '<div class="card" style="text-align:left;margin-top:22px">' +
      '<div class="between"><span class="sub">订单编号</span><b style="font-size:12px">' + esc(order.id) + '</b></div>' +
      '<div class="divider"></div>' +
      '<div class="info-grid"><div class="info-cell"><div class="k">车位</div><div class="v">' + esc(s.name) + '</div></div>' +
      '<div class="info-cell"><div class="k">车位编号</div><div class="v">' + esc(s.spotNo) + '</div></div>' +
      '<div class="info-cell"><div class="k">停车日期</div><div class="v">' + order.date + '</div></div>' +
      '<div class="info-cell"><div class="k">停车时段</div><div class="v">' + order.start + ' – ' + order.end + '</div></div></div>' +
      '<div class="divider"></div>' +
      '<div style="font-size:12px;font-weight:700;color:var(--navy)">入场指引</div>' +
      '<p class="sub" style="margin-top:5px;line-height:1.7">' + esc(s.address) + '<br>' + esc(s.entry) + '</p>' +
      '<div class="notice">' + icon('info') + '<span>' + (order.publicParking ? '本订单不会向真实停车场发送通知、扣款或锁定车位。' : '可在预约开始前 15 分钟办理模拟入场。') + '</span></div>' +
      '</div>' +
      '<div class="row gap12" style="margin-top:16px"><button class="btn btn-line grow" data-act="go" data-page="home">返回首页</button>' +
      '<button class="btn btn-primary grow" data-act="go" data-page="orders">查看订单</button></div>' +
      '</div>';
  }

  /* ----- 订单 ----- */
  function orderCard(o) {
    var s = getSpot(o.spotId) || { name: o.spotName || '已删除车位', address: '', entry: '' };
    var now = Date.now(), status = B.status(o, now);
    return '<div class="order-card"><div class="order-top"><span class="order-no">订单号 ' + esc(o.id) + '</span>' +
      '<span class="status ' + statusClass(status) + '">' + esc(status) + '</span></div>' +
      '<div class="order-body"><div style="width:56px;height:56px;border-radius:10px;overflow:hidden;flex:0 0 auto">' + photoHTML(s) + '</div>' +
      '<div class="grow"><b style="font-size:14px">' + esc(s.name) + '</b>' +
      '<div class="sub" style="margin-top:3px">' + o.date + ' · ' + o.start + '–' + o.end + ' · ' + durationText(o.hours) + '</div>' +
      '<div class="sub ellipsis" style="margin-top:2px">' + esc(s.address) + '</div></div>' +
      '<div style="text-align:right;flex:0 0 auto"><b style="color:var(--blue);font-size:16px">¥' + money(o.amount) + '</b></div></div>' +
      '<div class="order-actions">' +
      (B.transition(o, 'cancel', now) ? '<button class="btn btn-danger btn-sm" data-act="cancel" data-id="' + o.id + '">取消订单</button>' : '') +
      (B.transition(o, 'start', now) ? '<button class="btn btn-ghost btn-sm" data-act="start" data-id="' + o.id + '">开始停车</button>' : '') +
      (o.status === '使用中' ? '<button class="btn btn-ghost btn-sm" data-act="finish" data-id="' + o.id + '">结束停车</button>' : '') +
      '<button class="btn btn-line btn-sm" data-act="nav" data-id="' + o.id + '">' + icon('nav', 13) + '导航</button>' +
      '<button class="btn btn-primary btn-sm" data-act="orderDetail" data-id="' + o.id + '">详情</button>' +
      '</div></div>';
  }
  function renderOrders() {
    var tabs = [{ k: 'upcoming', n: '即将到来' }, { k: 'active', n: '正在停车' }, { k: 'history', n: '历史订单' }];
    var now = Date.now();
    var list = state.orders.slice().sort(function (a, b) { return (b.date + b.start).localeCompare(a.date + a.start); }).filter(function (o) {
      var status = B.status(o, now);
      if (ui.tab === 'upcoming') return status === '已预约' || status === '待支付';
      if (ui.tab === 'active') return status === '使用中';
      return ['已完成', '已取消', '已过期'].includes(status);
    });
    return '<div class="page"><div class="tabs">' + tabs.map(function (t) {
      return '<button class="tab ' + (ui.tab === t.k ? 'on' : '') + '" data-act="tab" data-k="' + t.k + '">' + t.n + '</button>';
    }).join('') + '</div>' + (list.length ? list.map(orderCard).join('') : emptyHTML('暂无订单', '去首页找个车位试试吧')) + '</div>';
  }
  function renderOrderDetail() {
    var o = getOrder(ui.selectedOrder);
    if (!o) return emptyHTML('订单不存在', '');
    var s = getSpot(o.spotId) || { name: '已删除车位', address: '', entry: '', spotNo: '-' };
    var sp = split(o.amount), status = B.status(o, Date.now());
    return '<div class="page">' +
      '<div class="card" style="text-align:center"><div class="status ' + statusClass(status) + '" style="display:inline-block">' + esc(status) + '</div>' +
      '<h2 style="font-size:24px;color:var(--blue);margin-top:10px">¥' + money(o.amount) + '</h2>' +
      '<div class="sub">' + esc(o.id) + '</div></div>' +
      '<div class="card"><div class="card-title">订单信息</div><div style="margin-top:10px">' +
      '<div class="price-row"><span>车位名称</span><b>' + esc(s.name) + '</b></div>' +
      '<div class="price-row"><span>车位编号</span><b>' + esc(s.spotNo) + '</b></div>' +
      '<div class="price-row"><span>停车日期</span><b>' + o.date + '</b></div>' +
      '<div class="price-row"><span>停车时段</span><b>' + o.start + ' – ' + o.end + '</b></div>' +
      '<div class="price-row"><span>停车时长</span><b>' + durationText(o.hours) + '</b></div>' +
      '<div class="price-row"><span>支付方式</span><b>' + esc(o.method) + '（模拟）</b></div>' +
      '<div class="price-row"><span>车牌号</span><b>' + esc(o.plate) + '</b></div></div></div>' +
      '<div class="card"><div class="card-title">费用去向</div>' +
      '<div class="split-bar"><i style="width:70%;background:#2878F0"></i><i style="width:10%;background:#18A97A"></i><i style="width:20%;background:#E89A20"></i></div>' +
      '<div class="split-legend"><span>业主 70%<b>¥' + money(sp.owner) + '</b></span><span style="text-align:center">物业 10%<b>¥' + money(sp.property) + '</b></span><span style="text-align:right">平台 20%<b>¥' + money(sp.platform) + '</b></span></div></div>' +
      '<div class="card"><div class="card-title">入场指引</div><p class="sub" style="margin-top:8px;line-height:1.7">' + esc(s.address) + '<br>' + esc(s.entry) + '</p>' +
      '<button class="btn btn-ghost btn-lg" style="margin-top:12px" data-act="nav" data-id="' + o.id + '">' + icon('nav') + ' 查看导航</button></div>' +
      '<div class="row gap12" style="margin-top:14px">' +
      (B.transition(o, 'cancel', Date.now()) ? '<button class="btn btn-danger grow" data-act="cancel" data-id="' + o.id + '">取消订单</button>' : '') +
      '<button class="btn btn-primary grow" data-act="back">返回</button></div></div>';
  }

  /* ----- 消息中心 ----- */
  function renderMessages() {
    var list = audienceMessages().slice().reverse();
    var n = unreadCount();
    return '<div class="page">' +
      '<div class="between" style="margin-bottom:12px"><div><b style="font-size:17px;color:var(--navy)">消息中心</b>' +
      '<div class="sub">' + roleName() + ' · ' + n + ' 条未读</div></div>' +
      (n ? '<button class="btn btn-ghost btn-sm" data-act="read-all">全部已读</button>' : '') + '</div>' +
      '<div class="notice">' + icon('info') + '<span>演示预约保存后，可切换身份查看该角色收到的通知。</span></div>' +
      '<div style="height:12px"></div>' +
      (list.length ? list.map(function (m) {
        var kindName = ({ new_order: '新订单', system: '系统通知', booking_ok: '预约成功', complaint: '投诉提醒' })[m.kind] || '通知';
        return '<div class="msg-card ' + (m.isRead ? 'read' : '') + '" data-act="read-one" data-id="' + m.id + '">' +
          '<span class="msg-dot"></span><div class="between"><b style="font-size:14px;color:var(--navy)">' + esc(m.title) + '</b>' +
          '<span class="msg-kind ' + esc(m.kind) + '">' + kindName + '</span></div>' +
          '<div class="sub" style="margin-top:6px;line-height:1.7">' + esc(m.body) + '</div>' +
          '<div class="msg-meta">' + timeAgo(m.createdAt) + (m.orderId ? ' · 订单 ' + esc(m.orderId) : '') + '</div></div>';
      }).join('') : emptyHTML('暂无消息', '有新的订单或通知时会显示在这里')) + '</div>';
  }

  /* ----- 客户提交订单 ----- */
  function initSubmitDraft() {
    var spot = filteredSpots()[0] || state.spots.find(function (s) { return s.status === 'active'; });
    ui.submitDraft = Object.assign({
      contact: '', phone: '', plate: state.vehicles[0] ? state.vehicles[0].plate : '',
      spotId: spot ? spot.id : '', note: ''
    }, defaultSlot(spot));
  }
  function renderSubmitOrder() {
    if (!ui.submitDraft) initSubmitDraft();
    var d = ui.submitDraft;
    var spots = state.spots.filter(function (s) { return s.status === 'active'; });
    var chosen = getSpot(d.spotId);
    var hours = Math.max(0, (timeToMin(d.end) - timeToMin(d.start)) / 60);
    var amount = hours * (chosen ? chosen.price : 0);
    var opts = timeOptions().map(function (t) {
      return '<option value="' + t + '"' + (t === d.start ? ' selected' : '') + '>' + t + '</option>';
    }).join('');
    var optsEnd = timeOptions().map(function (t) {
      return '<option value="' + t + '"' + (t === d.end ? ' selected' : '') + '>' + t + '</option>';
    }).join('');
    var dates = '';
    for (var i = 0; i < 7; i++) {
      var ds = D.dateStr(i), dt = new Date(ds.replace(/-/g, '/'));
      dates += '<button class="date-cell ' + (d.date === ds ? 'on' : '') + '" data-act="sdate" data-date="' + ds + '">' +
        '<div class="w">' + (i === 0 ? '今天' : D.weekOf(ds)) + '</div><div class="d">' + dt.getDate() + '</div></button>';
    }
    return '<div class="page">' +
      '<div class="submit-hero"><h3>客户提交订单</h3><p>填写课堂演示用资料。<br>预约将保存在当前浏览器，三种演示角色都可查看对应的通知。</p></div>' +
      '<div style="height:14px"></div>' +
      '<div class="card"><div class="card-title">联系与车辆信息</div>' +
      '<div class="field"><label>联系人</label><input class="input" data-field="scontact" value="' + esc(d.contact) + '" placeholder="请输入姓名"></div>' +
      '<div class="field"><label>手机号</label><input class="input" data-field="sphone" value="' + esc(d.phone) + '" placeholder="请输入手机号"></div>' +
      '<div class="field"><label>车牌号</label><input class="input" data-field="splate" value="' + esc(d.plate) + '" placeholder="例如：演示·A0001"></div></div>' +

      '<div class="card"><div class="card-title">选择车位与时间</div>' +
      '<div class="field"><label>目标车位</label><select class="select" data-field="sspot">' +
      spots.map(function (s) { return '<option value="' + s.id + '"' + (s.id === d.spotId ? ' selected' : '') + '>' + esc(s.name) + ' · ¥' + money(s.price) + '/h</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>停车日期</label><div class="row gap8" style="overflow-x:auto;padding-top:2px">' + dates + '</div></div>' +
      '<div class="field"><label>停车时段</label><div class="row gap12"><div class="grow"><select class="select" data-field="sstart">' + opts + '</select></div>' +
      '<span style="padding-top:12px">至</span><div class="grow"><select class="select" data-field="send">' + optsEnd + '</select></div></div></div>' +
      '<div class="slot-feedback">' + bookingFeedback(chosen, d) + '</div>' +
      '<div class="field"><label>备注（选填）</label><textarea class="textarea" data-field="snote" placeholder="例如：需要充电车位">' + esc(d.note) + '</textarea></div></div>' +

      '<div class="card"><div class="card-title">费用预览</div>' +
      '<div class="price-row"><span>停车单价</span><span>¥' + money(chosen ? chosen.price : 0) + ' / 小时</span></div>' +
      '<div class="price-row"><span>停车时长</span><span>' + (hours > 0 ? durationText(hours) : '请选择有效时段') + '</span></div>' +
      '<div class="price-row total"><span>订单金额</span><b>¥' + money(amount) + '</b></div>' +
      '<div class="divider"></div>' +
      '<div class="split-bar"><i style="width:70%;background:#2878F0"></i><i style="width:10%;background:#18A97A"></i><i style="width:20%;background:#E89A20"></i></div>' +
      '<div class="split-legend"><span>业主 70%<b>¥' + money(amount * .7) + '</b></span>' +
      '<span style="text-align:center">物业 10%<b>¥' + money(amount * .1) + '</b></span>' +
      '<span style="text-align:right">平台 20%<b>¥' + money(amount * .2) + '</b></span></div></div>' +

      '<button class="btn btn-primary btn-lg" style="margin-top:16px" data-act="submit-order">提交订单并通知三方</button>' +
      '<p class="sub" style="text-align:center;margin-top:10px">提交后业主与物业的消息中心会立即出现新订单提醒</p></div>';
  }

  /* ----- 收藏 / 个人中心 ----- */
  function renderFavorites() {
    var arr = state.spots.filter(function (s) { return state.favorites.indexOf(s.id) >= 0; });
    return '<div class="page"><div class="card-title" style="margin-bottom:12px">我的收藏 <span class="sub">' + arr.length + ' 个</span></div>' +
      (arr.length ? arr.map(spotCard).join('') : emptyHTML('还没有收藏', '点击车位卡片上的爱心即可收藏')) + '</div>';
  }
  function renderProfile() {
    var name = state.role === 'owner' ? '陈业主' : '林小满';
    var items = [
      { i: 'car', n: '我的车辆', v: state.vehicles[0] ? state.vehicles[0].plate : '未添加', a: 'vehicles' },
      { i: 'doc', n: '我的订单', v: state.orders.length + ' 笔', a: 'go', p: 'orders' },
      { i: 'heart', n: '我的收藏', v: state.favorites.length + ' 个', a: 'go', p: 'favorites' },
      { i: 'bell', n: '消息中心', v: unreadCount() + ' 条未读', a: 'go', p: 'messages' },
      { i: 'doc', n: '客户提交订单', v: '提交后三方收到提醒', a: 'go', p: 'submit' },
      { i: 'chart', n: '商业模式', v: '三方分成说明', a: 'business' },
      { i: 'headset', n: '客服中心', v: '演示', a: 'service' },
      { i: 'settings', n: '账户设置', v: '', a: 'settings' },
      { i: 'swap', n: '切换身份', v: roleName(), a: 'role-open' }
    ];
    return '<div class="page">' +
      '<div class="profile-head"><div class="avatar">' + esc(name.charAt(0)) + '</div>' +
      '<div class="grow"><b style="font-size:17px">' + name + '</b><div style="font-size:12px;color:#D3E4FF;margin-top:2px">' + roleName() + ' · 演示身份</div></div>' +
      icon('shield', 22) + '</div>' +
      '<div class="stat-grid" style="margin-top:12px">' +
      '<div class="stat-card"><div class="label">累计停车</div><div class="value">' + state.orders.filter(function (o) { return o.status === '已完成'; }).length + '<small> 次</small></div></div>' +
      '<div class="stat-card"><div class="label">累计消费</div><div class="value">¥' + money(state.orders.reduce(function (a, o) { return a + (o.status === '已取消' ? 0 : o.amount); }, 0)) + '</div></div></div>' +
      '<div class="menu-list" style="margin-top:12px">' + items.map(function (m) {
        return '<div class="menu-item" data-act="' + m.a + '"' + (m.p ? ' data-page="' + m.p + '"' : '') + '>' +
          '<span class="menu-ico">' + icon(m.i) + '</span><span class="grow">' + m.n + '</span><span class="sub">' + esc(m.v) + '</span>' +
          '<span class="chev">' + icon('right') + '</span></div>';
      }).join('') + '</div>' +
      '<button class="btn btn-line btn-lg" style="margin-top:14px" data-act="reset-data">' + icon('refresh') + ' 重置演示数据</button>' +
      '<p class="sub" style="text-align:center;margin-top:12px">ShareSpace · Park Smarter. Share Better.<br>版本 1.0 · 教学演示原型</p></div>';
  }

  /* ============ 业主端 ============ */
  function mySpots() { return state.spots.filter(function (s) { return s.owner === 'me'; }); }
  function ownerBookings() {
    var ids = mySpots().map(function (s) { return s.id; });
    return state.orders.filter(function (o) { return ids.indexOf(o.spotId) >= 0 && o.status !== '已取消'; });
  }
  function ownerIncome() {
    var b = ownerBookings();
    var settled = b.filter(function (o) { return o.status === '已完成'; });
    var total = settled.reduce(function (a, o) { return a + split(o.amount).owner; }, 0);
    var month = settled.filter(function (o) { return o.date.substring(0, 7) === D.dateStr(0).substring(0, 7); })
      .reduce(function (a, o) { return a + split(o.amount).owner; }, 0);
    var withdrawn = state.withdraws.reduce(function (sum, w) { return sum + w.amount; }, 0);
    return { total: total, month: month, count: b.length, balance: Math.max(0, Math.round((total - withdrawn) * 100) / 100) };
  }
  function renderOwnerDashboard() {
    var inc = ownerIncome();
    var occ = Math.round(mySpots().reduce(function (a, s) { return a + s.occupancy; }, 0) / (mySpots().length || 1) * 100);
    var bookings = ownerBookings().slice(-4).reverse();
    return '<div class="page">' +
      '<div class="profile-head" style="background:linear-gradient(135deg,#1B66D8,#17345D)"><div class="avatar">陈</div>' +
      '<div class="grow"><b style="font-size:17px">陈业主</b><div style="font-size:12px;color:#D3E4FF;margin-top:2px">车位业主 · 演示身份</div></div>' + icon('shield', 22) + '</div>' +
      '<div class="between" style="margin:18px 0 10px"><b style="color:var(--navy)">收益总览</b><span class="sub">数据实时更新（模拟）</span></div>' +
      '<div class="stat-grid">' +
      statCard('Total Earnings 总收入', '¥' + money(inc.total), '+12.5%', 'wallet', '#2878F0', '#EAF2FF') +
      statCard('Monthly Earnings 月收入', '¥' + money(inc.month), '+8.2%', 'money', '#18A97A', '#E7F8F1') +
      statCard('Booking Count 订单数', inc.count, '笔预约', 'doc', '#E89A20', '#FFF5E3') +
      statCard('Occupancy Rate 出租率', occ + '%', '本周', 'chart', '#7B61FF', '#F0EDFF') +
      '</div>' +
      '<div class="card" style="margin-top:12px"><div class="card-title">近 7 日收入趋势（样例）</div>' +
      barChart(['周一', '周二', '周三', '周四', '周五', '周六', '周日'], [42, 58, 36, 71, 64, 88, 52], '#2878F0') + '</div>' +
      '<div class="card"><div class="card-title">快捷操作</div>' +
      '<div class="row gap12" style="margin-top:12px;flex-wrap:wrap">' +
      '<button class="btn btn-primary grow" data-act="go" data-page="publish">' + icon('plus') + ' 发布车位</button>' +
      '<button class="btn btn-ghost grow" data-act="go" data-page="spots">' + icon('pin') + ' 管理车位</button></div></div>' +
      '<div class="card"><div class="card-title">最近预约 <span class="more" data-act="go" data-page="earnings">查看全部</span></div>' +
      (bookings.length ? bookings.map(function (o) {
        var s = getSpot(o.spotId);
        return '<div class="between" style="padding:10px 0;border-bottom:1px solid var(--line)"><div><b style="font-size:13px">' + esc(s ? s.name : '-') + '</b>' +
          '<div class="sub">' + o.date + ' ' + o.start + '–' + o.end + '</div></div>' +
          '<div style="text-align:right"><b style="color:var(--blue)">+¥' + money(split(o.amount).owner) + '</b><div class="sub">业主分成 70%</div></div></div>';
      }).join('') : '<p class="sub" style="margin-top:10px">暂无预约</p>') + '</div></div>';
  }
  function statCard(label, value, delta, ic, color, bg) {
    return '<div class="stat-card"><div class="stat-ico" style="background:' + bg + ';color:' + color + '">' + icon(ic) + '</div>' +
      '<div class="label">' + label + '</div><div class="value">' + value + '</div><div class="delta">↗ ' + delta + '</div></div>';
  }
  function renderOwnerSpots() {
    var arr = mySpots();
    return '<div class="page"><div class="between" style="margin-bottom:12px"><b style="font-size:16px;color:var(--navy)">我的共享车位</b>' +
      '<button class="btn btn-primary btn-sm" data-act="go" data-page="publish">' + icon('plus', 14) + ' 新增</button></div>' +
      (arr.length ? arr.map(function (s) {
        return '<div class="card"><div class="row gap10" style="gap:10px">' +
          '<div style="width:66px;height:66px;border-radius:10px;overflow:hidden;flex:0 0 auto">' + photoHTML(s) + '</div>' +
          '<div class="grow"><div class="between"><b style="font-size:14px">' + esc(s.name) + '</b><span class="tag ' + (s.status === 'active' ? 'green' : 'amber') + '">' + spotStatus(s) + '</span></div>' +
          '<div class="sub" style="margin-top:3px">' + esc(s.spotNo) + ' · ¥' + money(s.price) + '/h</div>' +
          '<div class="sub">出租率 ' + Math.round(s.occupancy * 100) + '% · ' + s.schedule.start + '–' + s.schedule.end + '</div></div></div>' +
          '<div class="divider"></div><div class="between"><div class="row gap8" style="font-size:12px;color:var(--ink2)">共享状态' +
          '<button aria-label="切换车位上下线" ' + (s.status === 'pending' ? 'disabled ' : '') + 'class="switch ' + (s.status === 'active' ? 'on' : '') + '" data-act="toggle" data-id="' + s.id + '"></button></div>' +
          '<div class="row gap8"><button class="btn btn-line btn-sm" data-act="edit" data-id="' + s.id + '">' + icon('edit', 13) + ' 编辑</button>' +
          '<button class="btn btn-danger btn-sm" data-act="delete" data-id="' + s.id + '">' + icon('trash', 13) + '</button></div></div></div>';
      }).join('') : emptyHTML('还没有发布车位', '点击右上角新增，发布你的闲置车位')) +
      '<div class="notice">' + icon('info') + '<span>新增车位需物业审核通过后才会出现在用户端地图中。演示中可在物业后台完成审核。</span></div></div>';
  }
  function initDraft(id) {
    if (id) {
      var s = getSpot(id);
      ui.editingId = id;
      ui.draft = {
        name: s.name, area: s.area, address: s.address, spotNo: s.spotNo, price: String(s.price), distance: String(s.distance),
        type: s.type, size: s.size, entry: s.entry, rules: s.rules.join('\n'),
        days: s.schedule.days.slice(), start: s.schedule.start, end: s.schedule.end,
        tempSlot: s.tempSlot || '', photo: s.photo, photoData: s.photoData || ''
      };
    } else {
      ui.editingId = null;
      ui.draft = {
        name: '', area: '普通住宅区', address: '', spotNo: '', price: '5', distance: '300', type: '地下车库',
        size: '标准车位 / 2.4m×5.3m', entry: '', rules: '', days: [1, 2, 3, 4, 5],
        start: '08:00', end: '18:00', tempSlot: '', photo: 0, photoData: ''
      };
    }
  }
  function renderPublish() {
    if (!ui.draft) initDraft(null);
    var d = ui.draft;
    var areas = ['普通住宅区', '商业区周边', '核心商圈', '夜间共享'];
    var types = ['地下车库', '地上停车场', '地面车位', '临时停车场'];
    var opts = timeOptions().map(function (t) {
      return '<option value="' + t + '"' + (t === d.start ? ' selected' : '') + '>' + t + '</option>';
    }).join('');
    var optsEnd = timeOptions().map(function (t) {
      return '<option value="' + t + '"' + (t === d.end ? ' selected' : '') + '>' + t + '</option>';
    }).join('');
    var days = ['日', '一', '二', '三', '四', '五', '六'];
    var rec = d.price ? smartPrice({ price: Number(d.price), id: '__new', occupancy: 0.6 }) : null;
    return '<div class="page">' +
      '<div class="card"><div class="card-title">' + (ui.editingId ? '编辑车位' : '发布共享车位') + '</div>' +
      '<p class="sub" style="margin-top:5px">填写车位信息，设置共享时间，审核通过后即可上线。</p>' +
      '<div class="field"><label>车位照片</label>' +
      '<div class="upload-box">' + (d.photoData ? '<img src="' + d.photoData + '" alt="预览">' : photoSVG(d.photo || 0)) +
      '<input type="file" accept="image/*" data-field="photoFile">' + (d.photoData ? '' : icon('camera') + '<span>点击上传照片（支持本地预览）</span>') + '</div></div>' +
      '<div class="field"><label>车位名称</label><input class="input" data-field="dname" value="' + esc(d.name) + '" placeholder="例如：阳光花园小区"></div>' +
      '<div class="field"><label>所属区域类型</label><select class="select" data-field="darea">' +
      areas.map(function (a) { return '<option ' + (d.area === a ? 'selected' : '') + '>' + a + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>详细地址</label><input class="input" data-field="daddress" value="' + esc(d.address) + '" placeholder="小区名称 + 门牌号 + 楼层区域"></div>' +
      '<div class="field"><label>车位编号</label><input class="input" data-field="dspotNo" value="' + esc(d.spotNo) + '" placeholder="例如：B2-A012"></div>' +
      '<div class="field"><label>车位类型</label><select class="select" data-field="dtype">' +
      types.map(function (a) { return '<option ' + (d.type === a ? 'selected' : '') + '>' + a + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>每小时价格（元）</label><input class="input" type="number" min="1" max="99" step="0.5" data-field="dprice" value="' + esc(d.price) + '">' +
      (rec ? '<div class="notice">' + icon('sparkle') + '<span>' + rec.text + '（模拟建议，最终价格由你确认）</span></div>' : '') + '</div>' +
      '<div class="field"><label>距示意起点的步行距离（米）</label><input class="input" type="number" min="1" max="5000" data-field="ddistance" value="' + esc(d.distance) + '"></div>' +
      '<div class="field"><label>车位尺寸</label><input class="input" data-field="dsize" value="' + esc(d.size) + '"></div>' +
      '<div class="field"><label>入场方式说明</label><textarea class="textarea" data-field="dentry" placeholder="例如：地库入口刷车牌，B2 层 A 区">' + esc(d.entry) + '</textarea></div>' +
      '<div class="field"><label>停车规则（每行一条）</label><textarea class="textarea" data-field="drules" placeholder="例如：仅限小型车">' + esc(d.rules) + '</textarea></div>' +
      '</div>' +

      '<div class="card"><div class="card-title">设置可共享时间</div>' +
      '<div class="field"><label>重复出租日</label><div class="row gap8" style="flex-wrap:wrap">' +
      days.map(function (day, i) {
        return '<button class="time-cell ' + (d.days.indexOf(i) >= 0 ? 'on' : '') + '" style="min-width:40px" data-act="day" data-d="' + i + '">周' + day + '</button>';
      }).join('') + '</div></div>' +
      '<div class="field"><label>每日共享时段</label><div class="row gap12">' +
      '<div class="grow"><select class="select" data-field="dstart">' + opts + '</select></div><span style="padding-top:12px">至</span>' +
      '<div class="grow"><select class="select" data-field="dend">' + optsEnd + '</select></div></div></div>' +
      '<div class="field"><label>共享备注（选填）</label><input class="input" data-field="dtemp" value="' + esc(d.tempSlot) + '" placeholder="例如：工作日请从北门进入"></div>' +
      '<div class="notice">' + icon('info') + '<span>预约可用性按重复出租日与每日共享时段判断。备注只用于展示。</span></div></div>' +

      '<div class="card"><div class="card-title">三方分成预览</div>' +
      '<div class="split-bar"><i style="width:70%;background:#2878F0"></i><i style="width:10%;background:#18A97A"></i><i style="width:20%;background:#E89A20"></i></div>' +
      '<div class="split-legend"><span>业主 70%<b>¥' + money(Number(d.price || 0) * 0.7) + '</b></span>' +
      '<span style="text-align:center">物业 10%<b>¥' + money(Number(d.price || 0) * 0.1) + '</b></span>' +
      '<span style="text-align:right">平台 20%<b>¥' + money(Number(d.price || 0) * 0.2) + '</b></span></div></div>' +

      '<button class="btn btn-primary btn-lg" style="margin-top:16px" data-act="save-spot">' + (ui.editingId ? '保存修改' : '提交发布审核') + '</button>' +
      (ui.editingId ? '<button class="btn btn-line btn-lg" style="margin-top:10px" data-act="cancel-edit">取消编辑</button>' : '') +
      '</div>';
  }
  function renderOwnerEarnings() {
    var inc = ownerIncome();
    var b = ownerBookings().filter(function (o) { return o.status === '已完成'; }).reverse();
    return '<div class="page"><div class="card-title" style="margin-bottom:12px">收益与提现</div>' +
      '<div class="stat-grid">' +
      statCard('总收入', '¥' + money(inc.total), '业主 70%', 'wallet', '#2878F0', '#EAF2FF') +
      statCard('本月收入', '¥' + money(inc.month), '持续增长', 'money', '#18A97A', '#E7F8F1') +
      '</div>' +
      '<div class="card" style="margin-top:12px"><div class="card-title">收入明细 <span class="sub">' + b.length + ' 笔</span></div>' +
      (b.length ? b.map(function (o) {
        var s = getSpot(o.spotId);
        return '<div class="between" style="padding:10px 0;border-bottom:1px solid var(--line)"><div><b style="font-size:13px">' + esc(s ? s.name : '-') + '</b>' +
          '<div class="sub">' + o.date + ' · 订单 ' + esc(o.id) + '</div></div>' +
          '<b style="color:var(--green)">+¥' + money(split(o.amount).owner) + '</b></div>';
      }).join('') : '<p class="sub" style="margin-top:10px">暂无收入记录</p>') + '</div>' +
      '<div class="card"><div class="card-title">模拟提现</div>' +
      '<p class="sub" style="margin-top:6px">可提现余额 ¥' + money(inc.balance) + '，提现为演示操作，不会真实转账。</p>' +
      '<button class="btn btn-primary btn-lg" style="margin-top:12px" data-act="withdraw">立即提现</button>' +
      (state.withdraws.length ? '<div class="divider"></div><div class="sub">提现记录</div>' + state.withdraws.map(function (w) {
        return '<div class="price-row"><span>' + w.time + '</span><span>¥' + money(w.amount) + ' · 已到账（模拟）</span></div>';
      }).join('') : '') + '</div></div>';
  }

  /* ============ 物业 PC 后台 ============ */
  function renderAdmin() {
    var tabs = [
      { k: 'overview', n: '运营概览', i: 'grid' }, { k: 'spots', n: '车位审核', i: 'pin' },
      { k: 'orders', n: '订单管理', i: 'doc' }, { k: 'vehicles', n: '停车车辆', i: 'car' },
      { k: 'complaints', n: '投诉处理', i: 'headset' }, { k: 'stats', n: '数据报表', i: 'chart' },
      { k: 'business', n: '商业模式', i: 'money' }, { k: 'messages', n: '消息中心', i: 'bell' }
    ];
    var content;
    if (ui.adminTab === 'business') content = businessHTML(true);
    else if (ui.adminTab === 'messages') content = renderMessages();
    else content = adminContent();
    return '<div class="admin"><aside class="sidebar">' +
      '<div class="brand"><div class="brand-logo">' + logoSVG() + '</div><div>ShareSpace<small>Property Console</small></div></div>' +
      '<div class="side-nav">' + tabs.map(function (t) {
        return '<button class="' + (ui.adminTab === t.k ? 'on' : '') + '" data-act="admin-tab" data-k="' + t.k + '">' + icon(t.i) + t.n + '</button>';
      }).join('') + '</div>' +
      '<div class="side-nav" style="margin-top:10px"><button data-act="role-open" style="width:100%;display:flex;align-items:center;gap:11px;padding:11px 12px;border-radius:10px;color:#B9CBE4;font-size:13px;font-weight:600;text-align:left">' + icon('swap') + ' 切换身份</button></div>' +
      '<div class="slogan">Park Smarter. Share Better.<br>让每一个闲置车位创造价值</div></aside>' +
      '<main class="admin-main"><div class="admin-top"><div><h1>' + (tabs.filter(function (t) { return t.k === ui.adminTab; })[0] || tabs[0]).n + '</h1>' +
      '<div class="sub">ShareSpace 物业后台 · 本地课堂演示</div></div>' +
      '<div class="row gap12">' + bellButton() + icon('shield', 18) + '<b style="color:var(--navy)">物业管理员</b></div></div>' +
      content + '</main></div>';
  }
  function platformStats() {
    var total = state.orders.filter(function (o) { return o.status !== '已取消'; }).reduce(function (a, o) { return a + o.amount; }, 0);
    var sp = split(total);
    var active = state.spots.filter(function (s) { return s.status === 'active'; }).length;
    var occ = Math.round(state.spots.reduce(function (a, s) { return a + s.occupancy; }, 0) / (state.spots.length || 1) * 100);
    return { total: total, owner: sp.owner, property: sp.property, platform: sp.platform, active: active, occ: occ, today: state.orders.filter(function (o) { return o.date === D.dateStr(0) && o.status !== '已取消'; }).length };
  }
  function adminContent() {
    var st = platformStats();
    var overview =
      '<div class="admin-stat-grid">' +
      adminStat('今日订单', st.today + ' 单', '按预约日期', 'doc', '#2878F0', '#EAF2FF') +
      adminStat('共享车位', st.active + ' 个', '+6 个本周新增', 'pin', '#18A97A', '#E7F8F1') +
      adminStat('停车位利用率', st.occ + '%', '+4.1% 较上周', 'chart', '#E89A20', '#FFF5E3') +
      adminStat('平台累计收入', '¥' + money(st.platform), '20% 交易佣金', 'money', '#7B61FF', '#F0EDFF') +
      '</div>' +
      '<div class="admin-grid2"><div class="admin-panel"><h3>每日订单量（样例）</h3>' + barChart(['周一', '周二', '周三', '周四', '周五', '周六', '周日'], [12, 18, 15, 24, 29, 35, 31], '#2878F0') + '</div>' +
      '<div class="admin-panel"><h3>三方分成结构</h3>' + donutHTML() + '</div></div>' +
      '<div class="admin-panel"><h3>社区共享停车利用率</h3>' + state.spots.map(function (s) {
        return '<div style="display:flex;align-items:center;gap:10px;margin-bottom:9px"><span style="width:130px;font-size:12px;color:var(--ink2)">' + esc(s.name) + '</span>' +
          '<div style="flex:1;height:8px;background:#EDF2F8;border-radius:9px;overflow:hidden"><i style="display:block;height:100%;width:' + Math.round(s.occupancy * 100) + '%;background:' + (s.occupancy > 0.8 ? '#E89A20' : '#2878F0') + ';border-radius:9px"></i></div>' +
          '<b style="font-size:12px;width:40px;text-align:right">' + Math.round(s.occupancy * 100) + '%</b></div>';
      }).join('') + '</div>';

    var spots = '<div class="admin-panel"><h3>车位审核与管理</h3><div class="table-wrap"><table><thead><tr><th>车位名称</th><th>编号</th><th>业主</th><th>价格</th><th>状态</th><th>操作</th></tr></thead><tbody>' +
      state.spots.map(function (s) {
        return '<tr><td><b>' + esc(s.name) + '</b><br><span class="sub">' + esc(s.area) + '</span></td><td>' + esc(s.spotNo) + '</td>' +
          '<td>' + (s.owner === 'me' ? '陈业主' : '其他业主') + '</td><td>¥' + money(s.price) + '/h</td>' +
          '<td><span class="status ' + statusClass(spotStatus(s)) + '">' + spotStatus(s) + '</span></td>' +
          '<td>' + (s.status === 'pending' ? '<button class="btn btn-primary btn-sm" data-act="approve" data-id="' + s.id + '">通过</button>' :
            '<button class="btn btn-line btn-sm" data-act="toggle" data-id="' + s.id + '">' + (s.status === 'active' ? '下线' : '上线') + '</button>') +
          '</td></tr>';
      }).join('') + '</tbody></table></div></div>';

    var orders = '<div class="admin-panel"><h3>预约订单管理（' + state.orders.length + '）</h3><div class="table-wrap"><table><thead><tr><th>订单号</th><th>车位</th><th>日期 / 时段</th><th>金额</th><th>状态</th><th>分成（业主/物业/平台）</th></tr></thead><tbody>' +
      state.orders.slice().reverse().map(function (o) {
        var s = getSpot(o.spotId), sp = split(o.amount);
        return '<tr><td>' + esc(o.id) + '</td><td>' + esc(s ? s.name : '-') + '</td><td>' + o.date + ' ' + o.start + '–' + o.end + '</td>' +
          '<td>¥' + money(o.amount) + '</td><td><span class="status ' + statusClass(o.status) + '">' + o.status + '</span></td>' +
          '<td>¥' + money(sp.owner) + ' / ¥' + money(sp.property) + ' / ¥' + money(sp.platform) + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';

    var plates = {};
    state.orders.forEach(function (o) { plates[o.plate] = (plates[o.plate] || 0) + 1; });
    var vehicles = '<div class="admin-panel"><h3>停车车辆记录</h3><div class="table-wrap"><table><thead><tr><th>车牌号</th><th>停车次数</th><th>最近订单</th><th>状态</th></tr></thead><tbody>' +
      Object.keys(plates).map(function (p) {
        var last = state.orders.filter(function (o) { return o.plate === p; }).sort(function (a, b) { return b.date.localeCompare(a.date); })[0];
        return '<tr><td><b>' + esc(p) + '</b></td><td>' + plates[p] + ' 次</td><td>' + (last ? esc((getSpot(last.spotId) || {}).name || '-') + ' · ' + last.date : '-') + '</td><td><span class="tag green">正常</span></td></tr>';
      }).join('') + '</tbody></table></div></div>';

    var complaints = '<div class="admin-panel"><h3>投诉与异常（' + state.complaints.filter(function (c) { return c.status === '待处理'; }).length + ' 待处理）</h3><div class="table-wrap"><table><thead><tr><th>编号</th><th>用户</th><th>车位</th><th>类型</th><th>等级</th><th>时间</th><th>状态</th><th>操作</th></tr></thead><tbody>' +
      state.complaints.map(function (c) {
        return '<tr><td>' + c.id + '</td><td>' + esc(c.user) + '</td><td>' + esc(c.spot) + '</td><td>' + esc(c.type) + '<br><span class="sub">' + esc(c.detail) + '</span></td>' +
          '<td><span class="tag ' + (c.level === '高' ? 'red' : c.level === '中' ? 'amber' : 'gray') + '">' + c.level + '</span></td><td>' + c.time + '</td>' +
          '<td><span class="status ' + (c.status === '待处理' ? 'amber' : 'gray') + '">' + c.status + '</span></td>' +
          '<td>' + (c.status === '待处理' ? '<button class="btn btn-primary btn-sm" data-act="resolve" data-id="' + c.id + '">标记处理</button>' : '<span class="sub">已处理</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';

    var stats = '<div class="admin-grid2">' +
      '<div class="admin-panel"><h3>月度收入趋势（样例）</h3>' + lineChart(['1月', '2月', '3月', '4月', '5月', '6月', '7月'], [18, 26, 32, 29, 41, 55, 68], '#2878F0') + '</div>' +
      '<div class="admin-panel"><h3>共享车位数量（样例）</h3>' + barChart(['1月', '2月', '3月', '4月', '5月', '6月', '7月'], [12, 18, 26, 31, 42, 58, st.active], '#18A97A') + '</div></div>' +
      '<div class="admin-panel"><h3>平台收入及物业分成</h3>' + donutHTML() +
      '<div class="divider"></div><div class="price-row"><span>订单总流水（模拟）</span><b>¥' + money(st.total) + '</b></div>' +
      '<div class="price-row"><span>车位业主分成 70%</span><b>¥' + money(st.owner) + '</b></div>' +
      '<div class="price-row"><span>物业管理方分成 10%</span><b>¥' + money(st.property) + '</b></div>' +
      '<div class="price-row"><span>ShareSpace 平台佣金 20%</span><b>¥' + money(st.platform) + '</b></div></div>';
    return ({ overview: overview, spots: spots, orders: orders, vehicles: vehicles, complaints: complaints, stats: stats })[ui.adminTab] || overview;
  }
  function adminStat(label, value, delta, ic, color, bg) {
    return '<div class="stat-card"><div class="stat-ico" style="background:' + bg + ';color:' + color + '">' + icon(ic) + '</div>' +
      '<div class="label">' + label + '</div><div class="value">' + value + '</div><div class="delta">↗ ' + delta + '</div></div>';
  }
  function donutHTML() {
    var st = platformStats();
    var total = st.total || 1;
    var r = 52, c = 2 * Math.PI * r;
    var a = c * 0.7, b = c * 0.1, d = c * 0.2;
    return '<div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap">' +
      '<svg width="140" height="140" viewBox="0 0 140 140"><g transform="rotate(-90 70 70)">' +
      '<circle cx="70" cy="70" r="' + r + '" fill="none" stroke="#2878F0" stroke-width="18" stroke-dasharray="' + a + ' ' + c + '"/>' +
      '<circle cx="70" cy="70" r="' + r + '" fill="none" stroke="#18A97A" stroke-width="18" stroke-dasharray="' + b + ' ' + c + '" stroke-dashoffset="' + (-a) + '"/>' +
      '<circle cx="70" cy="70" r="' + r + '" fill="none" stroke="#E89A20" stroke-width="18" stroke-dasharray="' + d + ' ' + c + '" stroke-dashoffset="' + (-(a + b)) + '"/>' +
      '</g><text x="70" y="66" text-anchor="middle" font-size="11" fill="#7B8AA0">总流水</text><text x="70" y="84" text-anchor="middle" font-size="16" font-weight="800" fill="#17345D">¥' + money(st.total) + '</text></svg>' +
      '<div style="flex:1;min-width:150px">' +
      '<div class="price-row"><span><i style="display:inline-block;width:9px;height:9px;border-radius:3px;background:#2878F0;margin-right:6px"></i>车位业主 70%</span><b>¥' + money(st.owner) + '</b></div>' +
      '<div class="price-row"><span><i style="display:inline-block;width:9px;height:9px;border-radius:3px;background:#18A97A;margin-right:6px"></i>物业管理 10%</span><b>¥' + money(st.property) + '</b></div>' +
      '<div class="price-row"><span><i style="display:inline-block;width:9px;height:9px;border-radius:3px;background:#E89A20;margin-right:6px"></i>平台佣金 20%</span><b>¥' + money(st.platform) + '</b></div>' +
      '</div></div>';
  }

  /* ============ 图表 ============ */
  function barChart(labels, values, color) {
    var max = Math.max.apply(null, values.concat([1]));
    var W = 340, H = 130, pad = 18, bw = (W - pad * 2) / values.length;
    var bars = values.map(function (v, i) {
      var h = (v / max) * (H - 42);
      var x = pad + i * bw + bw * 0.18;
      var y = H - 24 - h;
      return '<rect x="' + x + '" y="' + y + '" width="' + bw * 0.64 + '" height="' + h + '" rx="4" fill="' + color + '" opacity="' + (0.55 + 0.45 * v / max) + '"/>' +
        '<text x="' + (x + bw * 0.32) + '" y="' + (y - 4) + '" font-size="9" text-anchor="middle" fill="#17345D" font-weight="700">' + v + '</text>' +
        '<text x="' + (x + bw * 0.32) + '" y="' + (H - 8) + '" font-size="9" text-anchor="middle" fill="#7B8AA0">' + esc(labels[i]) + '</text>';
    }).join('');
    return '<div class="chart-box"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet">' +
      '<line x1="12" y1="' + (H - 24) + '" x2="' + (W - 12) + '" y2="' + (H - 24) + '" stroke="#E6EDF6" stroke-width="1"/>' + bars + '</svg></div>';
  }
  function lineChart(labels, values, color) {
    var max = Math.max.apply(null, values.concat([1]));
    var W = 340, H = 130, pad = 22;
    var pts = values.map(function (v, i) {
      var x = pad + i * (W - pad * 2) / (values.length - 1);
      var y = H - 28 - (v / max) * (H - 50);
      return [x, y];
    });
    var path = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
    var area = path + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + (H - 28) + ' L' + pts[0][0].toFixed(1) + ' ' + (H - 28) + ' Z';
    return '<div class="chart-box"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet">' +
      '<line x1="12" y1="' + (H - 28) + '" x2="' + (W - 12) + '" y2="' + (H - 28) + '" stroke="#E6EDF6"/>' +
      '<path d="' + area + '" fill="' + color + '" opacity=".1"/>' +
      '<path d="' + path + '" fill="none" stroke="' + color + '" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      pts.map(function (p, i) { return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3" fill="#fff" stroke="' + color + '" stroke-width="2"/>' +
        '<text x="' + p[0].toFixed(1) + '" y="' + (H - 10) + '" font-size="9" text-anchor="middle" fill="#7B8AA0">' + esc(labels[i]) + '</text>'; }).join('') +
      '</svg></div>';
  }

  /* ============ 商业模式页 ============ */
  function businessHTML(admin) {
    var wrap = function (inner) { return admin ? inner : '<div class="page">' + inner + '</div>'; };
    var st = platformStats();
    return wrap(
      '<div class="bm-hero"><h2>ShareSpace 商业模式</h2><p>闲置车位 × 共享经济 × 三方共赢<br>Park Smarter. Share Better.</p></div>' +
      '<div style="height:14px"></div>' +
      '<div class="card-title" style="margin-bottom:10px">四方价值主张</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' +
      valueCard('car', '#2878F0', '#EAF2FF', '停车用户', '附近空闲车位随时预约，价格透明，平均节省 30% 停车成本。') +
      valueCard('wallet', '#18A97A', '#E7F8F1', '车位业主', '闲置时段变成稳定收入，自主定价，月均增收 ¥500+。') +
      valueCard('building', '#E89A20', '#FFF5E3', '物业管理方', '提升车位利用率，获得 10% 分成，社区停车管理更有序。') +
      valueCard('chart', '#7B61FF', '#F0EDFF', 'ShareSpace', '每笔订单抽取 20% 佣金，轻资产模式规模化复制。') +
      '</div>' +
      '<div class="card" style="margin-top:12px"><div class="card-title">三方分成逻辑</div>' +
      '<p class="sub" style="margin-top:5px">每笔停车收入按比例自动分配，公开透明，订单详情页可查看具体金额。</p>' +
      '<div style="text-align:center;margin:14px 0">' + donutHTML() + '</div>' +
      '<div class="notice">' + icon('info') + '<span>示例：停车费 ¥10 → 业主 ¥7 / 物业 ¥1 / 平台 ¥2</span></div></div>' +
      '<div class="card"><div class="card-title">收入来源</div>' +
      '<div class="rule-item">' + icon('checkcircle') + '<span><b>交易佣金</b>：每笔订单 20%，核心收入来源</span></div>' +
      '<div class="rule-item">' + icon('checkcircle') + '<span><b>增值服务</b>：车位优先推荐、充电服务分成（规划中）</span></div>' +
      '<div class="rule-item">' + icon('checkcircle') + '<span><b>企业api</b>：面向物业的 SaaS 管理输出（规划中）</span></div></div>' +
      '<div class="card"><div class="card-title">平台增长路径</div><div class="timeline" style="margin-top:14px">' +
      tl('阶段一 · 冷启动', '社区地推，积累业主车位与首批停车用户，验证匹配效率。') +
      tl('阶段二 · 区域扩张', '复制成熟社区模型，接入写字楼与商圈，提升车位密度。') +
      tl('阶段三 · 智能调度', '上线 AI 需求预测与动态定价，提升出租率至 80% 以上。') +
      tl('阶段四 · 生态变现', '充电、洗车、保险等车后服务接入，放大单车位价值。') +
      '</div></div>' +
      '<div class="card"><div class="card-title">智能能力（模拟展示）</div>' +
      '<div class="rule-item">' + icon('sparkle') + '<span><b>Smart Price Recommendation</b>：综合附近价格、时段、需求与出租率推荐定价。</span></div>' +
      '<div class="rule-item">' + icon('sparkle') + '<span><b>Smart Availability</b>：按业主共享时间自动匹配停车需求。</span></div>' +
      '<div class="rule-item">' + icon('sparkle') + '<span><b>Parking Prediction</b>：预测未来 6 小时需求，辅助用户与业主决策。</span></div>' +
      '<div class="notice">' + icon('info') + '<span>当前为演示原型，以上智能结果使用模拟数据计算，不接入真实 AI 模型。</span></div></div>' +
      '<p class="sub" style="text-align:center;margin-top:16px">当前模拟平台佣金收入：¥' + money(st.platform) + '</p>'
    );
  }
  function valueCard(ic, color, bg, title, text) {
    return '<div class="value-card"><div class="value-ico" style="background:' + bg + ';color:' + color + '">' + icon(ic) + '</div>' +
      '<h4>' + title + '</h4><p>' + text + '</p></div>';
  }
  function tl(title, text) {
    return '<div class="tl-item"><h4>' + title + '</h4><p>' + text + '</p></div>';
  }

  /* ============ 弹窗 ============ */
  function renderModal() {
    var root = document.getElementById('modal-root');
    if (!ui.modal) { root.innerHTML = ''; return; }
    root.innerHTML = '<div class="modal-mask" data-act="modal-close"><div class="modal-card" data-stop="1">' +
      '<div class="modal-title">' + esc(ui.modal.title) + '</div>' +
      '<div class="sub" style="line-height:1.7;margin-bottom:16px">' + ui.modal.body + '</div>' +
      '<div class="row gap12">' +
      (ui.modal.cancel !== false ? '<button class="btn btn-line grow" data-act="modal-close">取消</button>' : '') +
      '<button class="btn btn-primary grow" data-act="modal-ok">' + esc(ui.modal.ok || '确定') + '</button></div></div></div>';
  }
  function closeModal() { ui.modal = null; renderModal(); }

  /* ============ 主渲染 ============ */
  function render(resetScroll) {
    var scroller = document.querySelector('.main-scroll');
    var top = resetScroll ? 0 : (scroller ? scroller.scrollTop : 0);
    var html;
    if (state.role === 'manager') {
      html = renderAdmin();
    } else {
      var content;
      if (state.role === 'owner') {
        content = ({ dashboard: renderOwnerDashboard, spots: renderOwnerSpots, publish: renderPublish, earnings: renderOwnerEarnings,
          business: function () { return businessHTML(false); }, profile: renderProfile, favorites: renderFavorites,
          messages: renderMessages, submit: renderSubmitOrder,
          orders: renderOrders, orderDetail: renderOrderDetail, detail: renderDetail, booking: renderBooking })[ui.page];
      } else {
        content = ({ home: renderHome, assistant: renderAssistant, detail: renderDetail, booking: renderBooking,
          success: function () { return renderSuccess(ui.successOrder); },
          orders: renderOrders, orderDetail: renderOrderDetail, favorites: renderFavorites, profile: renderProfile,
          messages: renderMessages, submit: renderSubmitOrder,
          business: function () { return businessHTML(false); }, dashboard: renderOwnerDashboard, spots: renderOwnerSpots,
          publish: renderPublish, earnings: renderOwnerEarnings })[ui.page];
      }
      if (!content) { ui.page = 'home'; content = renderHome; }
      var showBack = ['detail', 'booking', 'orderDetail', 'success', 'business', 'service', 'settings', 'vehicles', 'submit', 'assistant'].indexOf(ui.page) >= 0;
      var titleMap = { detail: '车位详情', booking: '预约与支付', orderDetail: '订单详情', success: '预约成功', business: '商业模式', service: '客服中心', settings: '账户设置', vehicles: '我的车辆', submit: '客户提交订单', assistant: '停车助手' };
      html = '<div class="device"><div class="app-shell">' + topBar(titleMap[ui.page] || '', showBack) +
        '<div class="main-scroll">' + content() + '</div>' + bottomNav() + '</div></div>';
    }
    document.getElementById('app').innerHTML = html;
    var ns = document.querySelector('.main-scroll');
    if (ns) ns.scrollTop = top;
    renderModal();
  }
  function go(page) {
    if (page !== ui.page) navigation.push(ui.page);
    ui.page = page;
    render(true);
  }
  function switchRole(role) {
    if (!['driver', 'owner', 'manager'].includes(role)) return;
    state.role = role;
    try { sessionStorage.setItem('ss-demo-role', role); } catch (error) {}
    navigation.length = 0;
    closeModal();
    ui.page = role === 'manager' ? 'overview' : role === 'owner' ? 'dashboard' : 'home';
    ui.adminTab = 'overview';
    render(true);
    toast('已切换为' + roleName());
  }

  /* ============ 事件委托 ============ */
  document.addEventListener('click', function (event) {
    var el = event.target.closest('[data-act]');
    if (!el) return;
    if ((el.dataset.act === 'filter-more' || el.dataset.act === 'role-open') && ui.modal) return;
    function run() {
      if (!el.isConnected) return;
      readSharedState();
      handleClick(event, el);
    }
    if (navigator.locks) navigator.locks.request(D.STORAGE_KEY, run).catch(handleActionError);
    else {
      try { run(); } catch (error) { handleActionError(error); }
    }
  });

  function handleClick(e, el) {
    var act = el.getAttribute('data-act');
    var id = el.getAttribute('data-id');
    var s;

    if (act === 'modal-close') { if (e.target.closest('.modal-card') && el.classList.contains('modal-mask')) return; closeModal(); return; }
    if (act === 'modal-ok') {
      var fn = ui.modal && ui.modal.onOk;
      ui.modal = null;
      if (fn) fn();
      renderModal();
      return;
    }
    if (act === 'role-open') {
      ui.modal = {
        title: '切换身份', body: '选择要演示的角色，界面会同步切换。', ok: '关闭', cancel: false,
        onOk: null
      };
      renderModal();
      // 用自定义内容替换
      var box = document.querySelector('.modal-card');
      if (box) {
        box.querySelector('.sub').innerHTML = [
          { r: 'driver', n: '停车用户', d: '找车位、预约、支付、看订单' },
          { r: 'owner', n: '车位业主', d: '发布车位、管理出租、看收入' },
          { r: 'manager', n: '物业管理方', d: '审核车位、看运营数据、处理投诉' }
        ].map(function (x) {
          return '<button class="pay-option ' + (state.role === x.r ? 'on' : '') + '" data-act="role-set" data-r="' + x.r + '" style="width:100%">' +
            '<span class="menu-ico">' + icon(x.r === 'driver' ? 'car' : x.r === 'owner' ? 'wallet' : 'building') + '</span>' +
            '<span class="grow"><b>' + x.n + '</b><br><span class="sub">' + x.d + '</span></span>' +
            '<span class="radio ' + (state.role === x.r ? 'on' : '') + '"></span></button>';
        }).join('') + '<div style="height:8px"></div>';
        box.querySelector('[data-act="modal-ok"]').textContent = '关闭';
      }
      return;
    }
    if (act === 'role-set') { switchRole(el.getAttribute('data-r')); return; }
    if (act === 'back') { historyBack(); return; }
    if (act === 'go') { go(el.getAttribute('data-page')); return; }
    if (act === 'business') { go('business'); return; }
    if (act === 'messages') {
      if (state.role === 'manager') { ui.adminTab = 'messages'; render(true); }
      else go('messages');
      return;
    }
    if (act === 'assistant-book') { initBooking(id, ui.assistantCriteria); go('booking'); return; }
    if (act === 'read-one') {
      state.messages.forEach(function (m) { if (m.id === id) m.isRead = true; });
      persist(); render(false); return;
    }
    if (act === 'read-all') {
      audienceMessages().forEach(function (m) { m.isRead = true; });
      persist(); render(false); toast('已全部标记为已读'); return;
    }
    if (act === 'sdate') {
      ui.submitDraft.date = el.getAttribute('data-date'); render(false); return;
    }
    if (act === 'submit-order') { submitCustomerOrder(); return; }
    if (act === 'filter-more') {
      ui.modal = {
        title: '更多筛选', body: '', ok: '应用筛选',
        onOk: function () {
          var mx = document.getElementById('fmax');
          var ar = document.getElementById('farea');
          state.filter.maxPrice = mx && mx.value ? Number(mx.value) : null;
          state.filter.area = ar && ar.value ? ar.value : '全部区域';
          persist(); render(false); toast('筛选条件已应用');
        }
      };
      renderModal();
      var box2 = document.querySelector('.modal-card');
      if (box2) {
        box2.querySelector('.sub').innerHTML =
          '<div class="field"><label>每小时价格上限</label><select class="select" id="fmax">' +
          [0, 4, 5, 6, 8, 10, 15].map(function (v) {
            return '<option value="' + v + '"' + ((state.filter.maxPrice || 0) === v ? ' selected' : '') + '>' + (v === 0 ? '不限' : '¥' + v + '/h 以内') + '</option>';
          }).join('') + '</select></div>' +
          '<div class="field"><label>区域类型</label><select class="select" id="farea">' +
          ['全部区域', '普通住宅区', '商业区周边', '核心商圈', '夜间共享'].map(function (v) {
            return '<option ' + ((state.filter.area || '全部区域') === v ? 'selected' : '') + '>' + v + '</option>';
          }).join('') + '</select></div>';
      }
      return;
    }
    if (act === 'filter') { state.filter.key = el.getAttribute('data-key'); if (state.filter.key === 'time') toast('已筛选当前时段空闲车位'); persist(); refreshResults(); return; }
    if (act === 'view') { state.filter.view = el.getAttribute('data-v'); persist(); refreshResults(); return; }
    if (act === 'marker') { ui.selectedMarker = id; refreshResults(); return; }
    if (act === 'fav') {
      e.stopPropagation();
      var idx = state.favorites.indexOf(id);
      if (idx >= 0) { state.favorites.splice(idx, 1); toast('已取消收藏'); }
      else { state.favorites.push(id); toast('已加入收藏'); }
      persist();
      if (ui.page === 'favorites' || ui.page === 'home' || ui.page === 'detail') render(false);
      return;
    }
    if (act === 'detail') { ui.selectedMarker = id; ui.selectedSpot = id; go('detail'); return; }
    if (act === 'book') { initBooking(id); go('booking'); return; }
    if (act === 'date') { ui.booking.date = el.getAttribute('data-date'); render(false); return; }
    if (act === 'pay') {
      ui.booking.method = el.getAttribute('data-m');
      render(false); return;
    }
    if (act === 'pay-confirm') {
      completeBooking(getSpot(ui.selectedSpot), ui.booking, {
        method: ui.booking.method === 'wechat' ? '微信支付' : '支付宝',
        plate: state.vehicles[0] ? state.vehicles[0].plate : '未登记'
      });
      return;
    }
    if (act === 'tab') { ui.tab = el.getAttribute('data-k'); render(false); return; }
    if (act === 'orderDetail') { ui.selectedOrder = id; go('orderDetail'); return; }
    if (act === 'cancel') {
      ui.modal = { title: '取消订单', body: '确定要取消这笔预约吗？取消后车位将重新释放。', ok: '确认取消', onOk: function () {
        changeOrderStatus(id, 'cancel');
      } };
      renderModal(); return;
    }
    if (act === 'start' || act === 'finish') { changeOrderStatus(id, act); return; }
    if (act === 'nav') {
      var o2 = getOrder(id), sp = o2 ? getSpot(o2.spotId) : null;
      ui.modal = { title: '导航到车位', body: '<b>' + esc(sp ? sp.name : '') + '</b><br>' + esc(sp ? sp.address : '') +
        '<br><br>' + (sp && sp.publicParking ? '地址取自公开资料，请以场库的实际地址及入口为准。' :
          '导航演示，当前显示样例地址。'), ok: '知道啦', cancel: false };
      renderModal(); return;
    }
    if (act === 'vehicles') {
      ui.modal = { title: '我的车辆', body: state.vehicles.map(function (v) { return '<b>' + esc(v.plate) + '</b> · ' + esc(v.model) + (v.primary ? '（默认）' : ''); }).join('<br>') + '<br><br>原型演示，暂不支持新增车辆。', ok: '关闭', cancel: false };
      renderModal(); return;
    }
    if (act === 'service') {
      ui.modal = { title: '客服中心', body: '7×24 小时在线客服<br>电话：400-000-ShareSpace（演示号码）<br>常见问题：预约、支付、入场、取消订单。', ok: '关闭', cancel: false };
      renderModal(); return;
    }
    if (act === 'settings') {
      ui.modal = { title: '账户设置', body: '姓名：林小满<br>手机号：138****8888（模拟）<br>实名认证：已通过<br><br>原型演示，暂不支持修改。', ok: '关闭', cancel: false };
      renderModal(); return;
    }
    if (act === 'reset-data') {
      ui.modal = { title: '重置演示数据', body: '这会清除你在本原型中的所有操作（预约、收藏、新增车位等），恢复到初始演示状态。确定继续吗？', ok: '确认重置', onOk: function () {
        state = D.seed();
        persist();
        switchRole('driver');
        ui.tab = 'upcoming'; ui.draft = null; ui.submitDraft = null; ui.selectedMarker = null;
        ui.assistantCriteria = null; ui.successOrder = null;
        render(true);
        toast('演示数据已重置');
      } };
      renderModal(); return;
    }
    if (act === 'toggle') {
      s = getSpot(id);
      if (s && canManageSpot(s) && ['active', 'offline'].includes(s.status)) {
        s.status = s.status === 'active' ? 'offline' : 'active';
        persist(); render(false); toast(s.status === 'active' ? '车位已上线' : '车位已下线');
      }
      return;
    }
    if (act === 'edit') { initDraft(id); go('publish'); return; }
    if (act === 'cancel-edit') { initDraft(null); go('spots'); return; }
    if (act === 'delete') {
      s = getSpot(id);
      ui.modal = { title: '删除车位', body: '确定删除「' + esc(s ? s.name : '') + '」吗？该操作不可撤销。', ok: '确认删除', onOk: function () {
        var target = getSpot(id);
        if (!target || !canManageSpot(target)) return;
        if (state.orders.some(function (o) { return o.spotId === id && B.holdsSlot(o, Date.now()); })) {
          toast('该车位还有有效预约，请处理订单后再删除');
          return;
        }
        state.spots = state.spots.filter(function (x) { return x.id !== id; });
        persist(); render(false); toast('车位已删除');
      } };
      renderModal(); return;
    }
    if (act === 'day') {
      var d = Number(el.getAttribute('data-d'));
      var arr = ui.draft.days, k = arr.indexOf(d);
      if (k >= 0) arr.splice(k, 1); else arr.push(d);
      render(false); return;
    }
    if (act === 'save-spot') { saveSpot(); return; }
    if (act === 'withdraw') {
      var inc = ownerIncome();
      if (inc.balance <= 0) { toast('暂无可提现收入'); return; }
      state.withdraws.push({ time: new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }), amount: inc.balance });
      persist(); render(false); toast('模拟提现成功 ¥' + money(inc.balance)); return;
    }
    if (act === 'admin-tab') { ui.adminTab = el.getAttribute('data-k'); render(true); return; }
    if (act === 'approve') {
      s = getSpot(id);
      if (s && s.status === 'pending' && state.role === 'manager') { s.status = 'active'; persist(); render(false); toast('审核通过，车位已上线'); }
      return;
    }
    if (act === 'resolve' && state.role === 'manager') {
      state.complaints.forEach(function (c) { if (c.id === id) c.status = '已处理'; });
      persist(); render(false); toast('投诉已标记处理'); return;
    }
  }

  function historyBack() {
    ui.page = navigation.pop() || (state.role === 'owner' ? 'dashboard' : 'home');
    render(true);
  }

  function spotStatus(spot) {
    return { active: '已上线', pending: '待审核', offline: '已下线' }[spot.status];
  }

  function canManageSpot(spot) {
    return state.role === 'manager' || (state.role === 'owner' && spot.owner === 'me');
  }

  function changeOrderStatus(id, action) {
    var order = getOrder(id);
    var next = order && B.transition(order, action, Date.now());
    if (!next) { toast('当前订单无法执行此操作'); return; }
    order.status = next;
    if (action === 'cancel') {
      addOrderMessage('owner', order, '预约已取消', '原预约时段已释放。');
      addOrderMessage('manager', order, '预约已取消', order.spotName + ' 的预约已取消。');
    }
    persist(); render(false); toast(next);
  }

  function refreshResults() {
    var box = document.getElementById('results');
    if (box) {
      var scroller = document.querySelector('.main-scroll');
      var top = scroller ? scroller.scrollTop : 0;
      box.innerHTML = resultsHTML();
      if (scroller) scroller.scrollTop = top;
    } else render(false);
  }

  document.addEventListener('input', function (e) {
    var f = e.target.getAttribute('data-field');
    if (!f) return;
    if (f === 'searchText') { state.searchText = e.target.value; refreshResults(); return; }
    if (f === 'bs') { ui.booking.start = e.target.value; updateBooking(); return; }
    if (f === 'be') { ui.booking.end = e.target.value; updateBooking(); return; }
    if (ui.submitDraft) {
      var smap = { scontact: 'contact', sphone: 'phone', splate: 'plate', snote: 'note' };
      if (smap[f]) { ui.submitDraft[smap[f]] = e.target.value; return; }
    }
    if (ui.draft && f.indexOf('d') === 0) {
      ui.draft[{ dname: 'name', darea: 'area', daddress: 'address', dspotNo: 'spotNo', dprice: 'price',
        dtype: 'type', dsize: 'size', dentry: 'entry', drules: 'rules', ddistance: 'distance', dstart: 'start', dend: 'end',
        dtemp: 'tempSlot' }[f]] = e.target.value;
      return;
    }
  });

  document.addEventListener('change', function (e) {
    var f = e.target.getAttribute('data-field');
    if (!f) return;
    if (f === 'photoFile' && e.target.files && e.target.files[0]) {
      var file = e.target.files[0], draft = ui.draft;
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 750 * 1024) {
        toast('请选择 750 KB 以内的 JPG、PNG 或 WebP 图片');
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        if (ui.draft !== draft || ui.page !== 'publish') return;
        draft.photoData = reader.result; render(false); toast('照片已选中');
      };
      reader.onerror = function () { toast('照片读取失败'); };
      reader.readAsDataURL(file);
      return;
    }
    if (ui.submitDraft) {
      var smap2 = { sspot: 'spotId', sstart: 'start', send: 'end' };
      if (smap2[f]) {
        ui.submitDraft[smap2[f]] = e.target.value;
        if (f === 'sspot') Object.assign(ui.submitDraft, defaultSlot(getSpot(e.target.value)));
        render(false); return;
      }
    }
    if (f === 'darea' || f === 'dtype' || f === 'dstart' || f === 'dend') {
      ui.draft[{ darea: 'area', dtype: 'type', dstart: 'start', dend: 'end' }[f]] = e.target.value;
      return;
    }
  });

  function submitCustomerOrder() {
    var d = ui.submitDraft;
    if (!d.contact.trim()) { toast('请填写联系人'); return; }
    if (!/^1\d{10}$/.test(d.phone.trim())) { toast('请填写 11 位手机号'); return; }
    if (!d.plate.trim()) { toast('请填写车牌号'); return; }
    var order = completeBooking(getSpot(d.spotId), d, {
      method: '课堂模拟支付', plate: d.plate.trim(),
      contact: d.contact.trim(), phone: d.phone.trim(), note: d.note.trim()
    });
    if (order) ui.submitDraft = null;
  }

  function addOrderMessage(audience, order, title, body) {
    state.messages.push({
      id: newId('M-'), audience: audience, kind: order.status === '已取消' ? 'system' : 'new_order',
      title: title, body: body, orderId: order.id, spotId: order.spotId,
      isRead: false, createdAt: new Date().toISOString()
    });
  }

  function completeBooking(spot, slot, details) {
    var error = B.check(spot, slot, state.orders, Date.now());
    if (error) { toast(error); return null; }
    var quote = B.quote(spot, slot.start, slot.end);
    var order = Object.assign({
      id: newId('SS-'), spotId: spot.id, spotName: spot.name, date: slot.date,
      start: slot.start, end: slot.end, hours: quote.hours, amount: quote.amount,
      status: '已预约', createdAt: new Date().toISOString(),
      ...(spot.publicParking ? { publicParking: true } : {})
    }, details);
    state.orders.push(order);
    var summary = spot.name + ' · ' + slot.date + ' ' + slot.start + '–' + slot.end;
    addOrderMessage('owner', order, '收到新预约', summary);
    addOrderMessage('manager', order, '平台新增预约', summary);
    addOrderMessage('driver', order, '预约成功', summary);
    persist();
    ui.successOrder = order;
    go('success');
    toast('预约已保存 · 已生成三方通知');
    return order;
  }

  function saveSpot() {
    var d = ui.draft;
    if (!d.name.trim()) { toast('请填写车位名称'); return; }
    if (!d.address.trim()) { toast('请填写详细地址'); return; }
    var p = Number(d.price);
    if (!Number.isFinite(p) || p < 1 || p > 99) { toast('请输入 1 到 99 元之间的价格'); return; }
    var distance = Number(d.distance);
    if (!Number.isInteger(distance) || distance < 1 || distance > 5000) { toast('请输入 1 到 5000 米的步行距离'); return; }
    if (!d.days.length) { toast('请至少选择一个共享日'); return; }
    if (timeToMin(d.end) <= timeToMin(d.start)) { toast('结束时间需要晚于开始时间'); return; }
    var previous = ui.editingId ? getSpot(ui.editingId) : null;
    if (state.role !== 'owner' || (ui.editingId && (!previous || !canManageSpot(previous)))) {
      toast('该车位无法编辑'); return;
    }
    var obj = {
      id: ui.editingId || newId('S-'),
      name: d.name.trim(), area: d.area, type: d.type, address: d.address.trim(), spotNo: (d.spotNo || 'NEW-001').trim(),
      price: p, rating: ui.editingId ? (getSpot(ui.editingId).rating) : 5.0, reviews: ui.editingId ? getSpot(ui.editingId).reviews : 0,
      distance: distance, duration: '步行约 ' + Math.ceil(distance / 70) + ' 分钟（估算）',
      size: d.size, entry: d.entry || '到达后联系业主获取进入方式',
      rules: d.rules.split('\n').filter(function (x) { return x.trim(); }),
      schedule: { days: d.days.slice().sort(), start: d.start, end: d.end },
      tempSlot: d.tempSlot, mapX: previous ? previous.mapX : 45 + Math.floor(Math.random() * 25), mapY: previous ? previous.mapY : 35 + Math.floor(Math.random() * 35),
      photo: d.photoData ? d.photo : 0, photoData: d.photoData, owner: 'me',
      status: previous ? previous.status : 'pending', occupancy: previous ? previous.occupancy : 0,
      tags: ['业主发布', '共享车位']
    };
    if (ui.editingId) {
      state.spots = state.spots.map(function (x) { return x.id === ui.editingId ? obj : x; });
    } else state.spots.push(obj);
    persist();
    initDraft(null);
    go('spots');
    toast(previous ? '车位信息已保存' : '发布成功，等待物业审核');
  }

  window.addEventListener('storage', function (event) {
    if (event.key !== D.STORAGE_KEY) return;
    readSharedState();
    if (ui.modal || document.activeElement.matches('input, textarea, select')) refreshBell();
    else render(false);
  });

  ui.page = state.role === 'manager' ? 'overview' : state.role === 'owner' ? 'dashboard' : 'home';
  var params = new URLSearchParams(window.location.search);
  var publicSpot = window.SSParking.bookingSpot(params.get('parking'));
  if (publicSpot) {
    var requestedSlot = { date: params.get('date') || '', start: params.get('start'), end: params.get('end') };
    var usableDate = Array.from({ length: 7 }, function (_, offset) { return D.dateStr(offset); }).includes(requestedSlot.date);
    var options = timeOptions(15);
    var hasRequestedSlot = usableDate && options.includes(requestedSlot.start) && options.includes(requestedSlot.end);
    state.role = 'driver';
    try { sessionStorage.setItem('ss-demo-role', 'driver'); } catch (error) {}
    initBooking(publicSpot.id, hasRequestedSlot ? requestedSlot : null);
    ui.page = 'booking';
  }
  render(true);
})();

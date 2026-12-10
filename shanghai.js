(function () {
  'use strict';

  var catalog = window.SSParking;
  var providers = window.SSMapProviders;
  var data = window.SSData;
  var booking = window.SSBooking;
  var form = document.getElementById('filters');
  var fields = form.elements;
  var list = document.getElementById('lot-list');
  var count = document.getElementById('result-count');
  var mapStatus = document.getElementById('map-status');
  var selection = document.getElementById('map-selection');
  var referenceButton = document.getElementById('update-reference');
  var filterNote = document.getElementById('filter-note');
  var reference = providers.xuhui;
  var referenceLabel = '徐汇地图初始中心';
  var selectedId = null;
  var map = null;
  var results = [];

  function escape(text) {
    return String(text).replace(/[&<>"']/g, function (character) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character];
    });
  }

  function formattedPrice(value, unit) {
    return Number.isFinite(value) ? '¥' + value + '/' + unit : '未知';
  }

  function formattedDistance(value) {
    if (value === null) return '距离未知';
    return value < 1000 ? value + ' 米' : (value / 1000).toFixed(1) + ' 公里';
  }

  function formattedRanges(window) {
    if (!window || !window.length) return '清单未列';
    return window.map(function (range) {
      return range[0] + '–' + range[1] + (range[1] < range[0] ? '（次日）' : '');
    }).join('、');
  }

  function selectionSlot() {
    return { date: fields.date.value, start: fields.start.value, end: fields.end.value };
  }

  function sortKey(item, sort) {
    if (sort === 'hourly') return item.record.hourlyCny ?? Infinity;
    if (sort === 'monthly') return item.record.monthlyCny ?? Infinity;
    if (sort === 'time') return item.next ? item.next.date + 'T' + item.next.start : '~';
    return item.distance ?? Infinity;
  }

  function filterResults(slot, orders, now) {
    var query = fields.query.value.trim().toLowerCase();
    var district = fields.district.value;
    var price = fields.price.value === '' ? Infinity : fields.price.valueAsNumber;
    var radius = Number(fields.radius.value);
    var filterByTime = slot.date && slot.start && slot.end && booking.minutes(slot.start) < booking.minutes(slot.end);
    var sort = fields.sort.value;
    return catalog.records.filter(function (record) {
      return (!query || (record.name + record.district.name + record.address).toLowerCase().includes(query)) &&
        (!district || district === record.district.code) &&
        (price === Infinity || Number.isFinite(record.hourlyCny) && record.hourlyCny <= price);
    }).map(function (record) {
      var distance = catalog.distanceMeters(reference, record.coordinate);
      return { record: record, distance: distance,
        availability: filterByTime ? catalog.sharingStatus(record, slot) : null,
        next: sort === 'time' ? booking.firstSlot(catalog.bookingSpot(record.id), orders, now) : null };
    }).filter(function (item) {
      return (!radius || item.distance !== null && item.distance <= radius) &&
        (!filterByTime || item.availability === 'match');
    }).sort(function (a, b) {
      var x = sortKey(a, sort), y = sortKey(b, sort);
      return (x < y ? -1 : x > y ? 1 : 0) || a.record.id.localeCompare(b.record.id);
    });
  }

  function recordCard(item, slot, orders, now) {
    var r = item.record;
    var query = new URLSearchParams({ parking: r.id });
    var hasSlot = Boolean(slot.date && slot.start && slot.end);
    if (hasSlot) {
      ['date', 'start', 'end'].forEach(function (field) { query.set(field, slot[field]); });
    }
    var problems = hasSlot ? booking.check(catalog.bookingSpot(r.id), slot, orders, now) : '';
    var canReserve = Number.isFinite(r.hourlyCny) && !problems;
    var demoSpace = hasSlot ? (canReserve ? '模拟余位 1 个' :
      problems.includes('已有预约') ? '模拟余位 0 个' : '模拟余位未计算') : '选定时段后查看模拟余位';
    var hint = problems || (r.coordinate ? formattedDistance(item.distance) + ' · ' + r.coordinate.precision : '坐标未知 · 无法在地图定位');
    return '<article class="lot" data-lot="' + escape(r.id) + '">' +
      '<div class="lot-title"><button type="button" data-select="' + escape(r.id) + '" aria-pressed="false">' + escape(r.name) + '</button>' +
      '<strong>' + formattedPrice(r.hourlyCny, '小时') + '</strong></div>' +
      '<p>' + escape(r.district.name + ' · ' + r.address) + '</p>' +
      '<p>月租 ' + formattedPrice(r.monthlyCny, '月') + ' · 公开共享泊位 ' +
        (Number.isFinite(r.sharedSpaces) ? r.sharedSpaces + ' 个' : '未知') + '</p>' +
      '<p>' + demoSpace + ' · 实时余位未知</p>' +
      (item.next ? '<p class="next-slot">最早模拟时段 ' + escape(item.next.date + ' ' + item.next.start + '–' + item.next.end) + '</p>' : '') +
      '<details><summary>共享时段和出处</summary><p>工作日 ' + escape(formattedRanges(r.hours.workday)) +
        '<br>节假日 ' + escape(formattedRanges(r.hours.holiday)) + '</p>' +
      '<p>资料发布日期 ' + escape(r.source.published) + ' · <a href="' + escape(r.source.url) + '">' + escape(r.source.name) + '</a><br>' +
      (r.coordinate ? '<a href="' + escape(r.coordinate.url) + '">核对地图位置</a> · ' + escape(r.coordinate.precision) :
        '暂无可核对的地址坐标') +
      (r.coordinate && r.coordinate.additionalSource ? ' · <a href="' + escape(r.coordinate.additionalSource) + '">对应地址依据</a>' : '') +
      '</p><p>实时余位未知；共享泊位数为清单公布数量。</p></details>' +
      '<div class="lot-actions"><span>' + escape(hint) + '</span>' +
      (canReserve ? '<a class="button" href="index.html?' + escape(query.toString()) + '">模拟预约</a>' :
        '<span class="button" aria-disabled="true">模拟预约</span>') + '</div></article>';
  }

  function highlight() {
    if (map) map.highlight(selectedId);
    list.querySelectorAll('[data-lot]').forEach(function (card) {
      var active = card.dataset.lot === selectedId;
      card.classList.toggle('is-selected', active);
      card.querySelector('[data-select]').setAttribute('aria-pressed', active);
    });
    var record = catalog.find(selectedId);
    selection.hidden = !record;
    selection.textContent = record ? record.name + ' · ' +
      (record.coordinate ? formattedPrice(record.hourlyCny, '小时') + ' · ' + record.coordinate.precision : '坐标未知') : '';
  }

  function select(id, viaMarker) {
    selectedId = id;
    highlight();
    var record = catalog.find(id);
    if (!record) return;
    if (viaMarker) {
      var card = list.querySelector('[data-lot="' + CSS.escape(id) + '"]');
      if (card) card.scrollIntoView({ block: 'nearest' });
    } else if (map && record.coordinate) {
      map.focus(record.coordinate, record.id);
      if (window.matchMedia('(max-width: 650px)').matches) {
        document.getElementById('map').scrollIntoView({ block: 'nearest' });
      }
    }
  }

  function render() {
    var slot = selectionSlot(), now = Date.now(), orders = data.load().orders;
    var invalidTime = slot.start && slot.end && booking.minutes(slot.start) >= booking.minutes(slot.end);
    var dateUnknown = slot.date && !catalog.dateKind(slot.date);
    var complete = slot.date && slot.start && slot.end;
    var status = invalidTime ? '结束时间须晚于开始时间。' :
      dateUnknown ? '该日适用规则未确认。' :
      complete ? '显示符合公开共享时段的记录，不代表有真实空位。' : '时段筛选依据公开清单。';
    filterNote.textContent = '直线距离参考点为' + referenceLabel + '。' + status;
    results = filterResults(slot, orders, now);
    if (!results.some(function (item) { return item.record.id === selectedId; })) selectedId = null;
    var located = results.filter(function (item) { return item.record.coordinate; }).length;
    count.textContent = results.length + ' 条记录 · ' + located + ' 条有坐标 · ' +
      (results.length - located) + ' 条坐标未知';
    list.innerHTML = results.length ? results.map(function (item) { return recordCard(item, slot, orders, now); }).join('') :
      '<p class="empty-results">没有符合条件的场库。可以放宽距离、价格或时段。</p>';
    if (map) map.setRecords(results.map(function (item) { return item.record; }));
    highlight();
  }

  catalog.districts.forEach(function (dataset) {
    fields.district.add(new Option(dataset.district.name, dataset.district.code));
  });
  if (catalog.districts.length) fields.district.value = '310104';
  fields.date.min = data.dateStr(0);
  fields.date.max = data.dateStr(6);
  [fields.start, fields.end].forEach(function (field) {
    field.add(new Option('任意时段', ''));
    for (var time = 0; time <= 1440; time += 15) {
      var label = booking.timeAt(time);
      field.add(new Option(label, label));
    }
  });

  form.addEventListener('input', render);
  form.addEventListener('submit', function (event) { event.preventDefault(); render(); });
  document.getElementById('clear-time').addEventListener('click', function () {
    fields.date.value = ''; fields.start.value = ''; fields.end.value = ''; render();
  });
  list.addEventListener('click', function (event) {
    var button = event.target.closest('[data-select]');
    if (button) select(button.dataset.select, false);
  });
  document.getElementById('show-xuhui').addEventListener('click', function () { if (map) map.showDistrict(); });
  document.getElementById('show-shanghai').addEventListener('click', function () { if (map) map.showCity(); });
  referenceButton.addEventListener('click', function () {
    if (!map || !map.referencePoint) return;
    reference = map.referencePoint();
    referenceLabel = '所选地图中心';
    render();
  });
  window.addEventListener('storage', function (event) { if (event.key === data.STORAGE_KEY) render(); });
  referenceButton.disabled = true;
  render();
  providers.open(document.getElementById('map'), function (id) { select(id, true); }, function (text) {
    mapStatus.textContent = text;
  }, catalog.records).then(function (provider) {
    map = provider;
    referenceButton.disabled = !map || !map.referencePoint;
    render();
  }).catch(function () {
    mapStatus.textContent = '底图暂不可用，仍可查看场库清单和模拟预约。';
  });
})();

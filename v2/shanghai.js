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
  var mapDensity = document.getElementById('map-density');
  var selection = document.getElementById('map-selection');
  var parkingModeButton = document.getElementById('parking-map-mode');
  var streetModeButton = document.getElementById('street-map-mode');
  var parkingMap = document.getElementById('map');
  var streetMap = document.getElementById('street-map');
  var parkingMapTools = document.getElementById('parking-map-tools');
  var parkingMapInfo = document.getElementById('parking-map-info');
  var streetMapInfo = document.getElementById('street-map-info');
  var referenceButton = document.getElementById('update-reference');
  var filterNote = document.getElementById('filter-note');
  var destinationForm = document.getElementById('destination-form');
  var destinationInput = destinationForm.elements.place;
  var destinationRadius = destinationForm.elements.radius;
  var destinationStatus = document.getElementById('destination-status');
  var destinationMatches = document.getElementById('destination-matches');
  var destination = null;
  var params = new URLSearchParams(window.location.search);
  var embedded = params.get('embed') === '1';
  document.body.classList.toggle('embedded', embedded);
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
    return { date: fields.date.value, start: fields.start.value, end: window.SSTimeFields.read(fields.end) };
  }

  function sortKey(item, sort) {
    if (sort === 'hourly') return catalog.comparisonPrice(item.record) ?? Infinity;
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
        (price === Infinity || Number.isFinite(catalog.comparisonPrice(record)) && catalog.comparisonPrice(record) <= price);
    }).map(function (record) {
      var distance = catalog.distanceMeters(reference, record.coordinate);
      return { record: record, distance: distance,
        availability: filterByTime && record.kind !== 'publicParking' ? catalog.sharingStatus(record, slot) : null,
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
    if (r.kind === 'publicParking') return publicParkingCard(item);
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
      (canReserve ? '<a class="button" target="_top" href="index.html?' + escape(query.toString()) + '">模拟预约</a>' :
        '<span class="button" aria-disabled="true">模拟预约</span>') + '</div></article>';
  }

  function rateLabel(record) {
    return Number.isFinite(record.firstHourCny) ? '首小时 ¥' + record.firstHourCny :
      Number.isFinite(record.hourlyCny) ? formattedPrice(record.hourlyCny, '小时') : '收费未知';
  }

  function publicParkingCard(item) {
    var r = item.record;
    var distance = r.coordinate ? formattedDistance(item.distance) + ' · ' + r.coordinate.precision : '坐标未知';
    var source = r.source;
    return '<article class="lot" data-lot="' + escape(r.id) + '">' +
      '<div class="lot-title"><button type="button" data-select="' + escape(r.id) + '" aria-pressed="false">' + escape(r.name) +
      '</button><strong>' + rateLabel(r) + '</strong></div>' +
      '<p>' + escape(r.district.name + ' · ' + r.address) + '</p>' +
      '<p>' + escape(distance) + ' · 公开停车参考</p>' +
      '<details><summary>收费规则与出处</summary><p>' + escape(r.rateNote || '暂无可靠的临停收费资料。') + '</p>' +
      '<p><a href="' + escape(source.url) + '" target="_blank" rel="noopener noreferrer">' + escape(source.name) + '</a> · ' +
      escape(source.published || '来源未注明日期') +
      (r.coordinate ? ' · <a href="' + escape(r.coordinate.url) + '" target="_blank" rel="noopener noreferrer">核对地图位置</a>' : '') +
      '</p></details><p>未核实实时余位，不提供预约。</p></article>';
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
      (record.coordinate ? rateLabel(record) + ' · ' + record.coordinate.precision : '坐标未知') : '';
  }

  function showStreetMap(show) {
    parkingModeButton.setAttribute('aria-pressed', String(!show));
    streetModeButton.setAttribute('aria-pressed', String(show));
    parkingMapTools.hidden = show;
    parkingMapInfo.hidden = show;
    parkingMap.inert = show;
    streetMap.hidden = !show;
    streetMapInfo.hidden = !show;
    if (show && !streetMap.hasAttribute('src')) streetMap.src = streetMap.dataset.src;
  }

  parkingModeButton.addEventListener('click', function () { showStreetMap(false); });
  streetModeButton.addEventListener('click', function () { showStreetMap(true); });
  if (params.get('view') === 'street') showStreetMap(true);

  function select(id, viaMarker) {
    selectedId = id;
    highlight();
    var record = catalog.find(id);
    if (!record) return;
    if (viaMarker) {
      var card = list.querySelector('[data-lot="' + CSS.escape(id) + '"]');
      if (card) card.scrollIntoView({ block: 'nearest' });
    } else if (map && record.coordinate) {
      showStreetMap(false);
      map.focus(record.coordinate, record.id);
      if (!embedded && window.matchMedia('(max-width: 650px)').matches) {
        document.getElementById('map').scrollIntoView({ block: 'nearest' });
      }
    }
  }

  function renderMarkers() {
    if (!map) return;
    map.setRecords(results.map(function (item) { return item.record; }));
    map.highlight(selectedId);
    mapDensity.textContent = map.zoom() < providers.streetZoom ?
      '总览只显示商场。点击聚合图钉或放大，可查看小区和其他停车场。' :
      '街区视图显示商场、小区和其他收录停车场。';
  }

  function render() {
    var slot = selectionSlot(), now = Date.now(), orders = data.load().orders;
    var invalidTime = slot.start && slot.end && booking.minutes(slot.start) >= booking.minutes(slot.end);
    var dateUnknown = slot.date && !catalog.dateKind(slot.date);
    var complete = slot.date && slot.start && slot.end;
    var status = invalidTime ? '结束时间须晚于开始时间。' :
      dateUnknown ? '该日适用规则未确认。' :
      complete ? '仅显示符合公开共享时段的记录。' : '时段筛选仅适用于已收录共享规则的场库。';
    filterNote.textContent = '直线距离参考点为' + referenceLabel + '。' + status;
    results = filterResults(slot, orders, now);
    if (!results.some(function (item) { return item.record.id === selectedId; })) selectedId = null;
    var located = results.filter(function (item) { return item.record.coordinate; }).length;
    document.getElementById('results-heading').textContent = destination ? destination.name + '附近的停车场' : '停车场';
    count.textContent = results.length + ' 条记录 · ' + located + ' 条有坐标' +
      (results.length === located ? '' : ' · ' + (results.length - located) + ' 条坐标未知');
    list.innerHTML = results.length ? results.map(function (item) { return recordCard(item, slot, orders, now); }).join('') :
      '<p class="empty-results">' + (destination ? '这个范围内暂无符合条件的收录场库。可以扩大范围。' :
        '没有符合条件的场库。可以放宽距离、价格或时段。') + '</p>';
    renderMarkers();
    highlight();
  }

  function focusDestination() {
    if (!map || !destination) return;
    showStreetMap(false);
    Promise.resolve(map.showDestination(destination)).catch(function () {
      mapStatus.textContent = '地图暂时无法移动到目的地，附近列表仍可查看。';
    });
  }

  function chooseDestination(place) {
    destination = place;
    destinationInput.value = place.name;
    destinationMatches.replaceChildren();
    destinationMatches.hidden = true;
    destinationStatus.textContent = [place.address, place.source].filter(Boolean).join(' · ');
    reference = place.coordinate;
    referenceLabel = place.name;
    selectedId = null;
    fields.district.value = '';
    fields.query.value = '';
    fields.radius.value = destinationRadius.value;
    fields.sort.value = 'distance';
    render();
    focusDestination();
  }

  async function findDestination() {
    var query = destinationInput.value.trim();
    if (!query) return;
    var submit = destinationForm.querySelector('button[type=submit]');
    if (submit.disabled) return;
    submit.disabled = true;
    destinationMatches.replaceChildren();
    destinationMatches.hidden = true;
    destinationStatus.textContent = '正在查找目的地…';
    try {
      var matches = await window.SSDestinationSearch.search(query);
      if (matches.length === 1) { chooseDestination(matches[0]); return; }
      if (!matches.length) {
        destinationStatus.textContent = '未找到目的地，可补充区名、道路或门牌号。';
        return;
      }
      destinationMatches.hidden = false;
      destinationStatus.textContent = '请选择一个目的地。';
      matches.forEach(function (place) {
        var row = document.createElement('li');
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'button secondary';
        button.textContent = [place.name, place.address].filter(Boolean).join(' · ');
        button.addEventListener('click', function () { chooseDestination(place); });
        row.append(button);
        destinationMatches.append(row);
      });
    } catch (error) {
      destinationStatus.textContent = '在线地址搜索暂不可用。可试搜已收录地点，例如源深体育中心。';
    } finally {
      submit.disabled = false;
    }
  }

  var districts = new Map(catalog.districts.map(function (dataset) {
    return [dataset.district.code, dataset.district.name];
  }));
  districts.forEach(function (name, code) {
    fields.district.add(new Option(name, code));
  });
  if (districts.has('310104')) fields.district.value = '310104';
  fields.date.min = data.dateStr(0);
  fields.date.max = data.dateStr(6);
  form.addEventListener('input', function (event) {
    window.SSTimeFields.synchronize(event.target);
    render();
  });
  form.addEventListener('submit', function (event) { event.preventDefault(); render(); });
  document.getElementById('clear-time').addEventListener('click', function () {
    fields.date.value = ''; fields.start.value = ''; window.SSTimeFields.clear(fields.end); render();
  });
  list.addEventListener('click', function (event) {
    var button = event.target.closest('[data-select]');
    if (button) select(button.dataset.select, false);
  });
  function resetMapArea(district, point, label) {
    destination = null;
    destinationInput.value = '';
    destinationMatches.replaceChildren();
    destinationMatches.hidden = true;
    destinationStatus.textContent = '可输入上海的公共场馆、商场或街道。';
    reference = point;
    referenceLabel = label;
    selectedId = null;
    fields.district.value = district;
    fields.radius.value = '';
    if (map) map.clearDestination();
    render();
  }

  document.getElementById('show-xuhui').addEventListener('click', function () {
    resetMapArea('310104', providers.xuhui, '徐汇地图中心');
    if (map) map.showDistrict();
  });
  document.getElementById('show-shanghai').addEventListener('click', function () {
    resetMapArea('', providers.shanghai, '上海地图中心');
    if (map) map.showCity();
  });
  referenceButton.addEventListener('click', function () {
    if (!map || !map.referencePoint) return;
    destination = null;
    map.clearDestination();
    reference = map.referencePoint();
    referenceLabel = '所选地图中心';
    render();
  });
  destinationForm.addEventListener('submit', function (event) { event.preventDefault(); findDestination(); });
  var destinationExample = document.getElementById('destination-example');
  destinationExample.addEventListener('click', function () {
    destinationInput.value = '源深体育中心'; findDestination();
  });
  destinationForm.querySelector('button[type=submit]').disabled = false;
  destinationExample.disabled = false;
  destinationRadius.addEventListener('change', function () {
    if (!destination) return;
    fields.radius.value = destinationRadius.value;
    render();
  });
  if (embedded && window.parent !== window && window.ResizeObserver && window.location.origin !== 'null') {
    var embedSize = new ResizeObserver(function () {
      window.parent.postMessage({ type: 'sharespace-map-height', height: document.querySelector('main').offsetHeight }, window.location.origin);
    });
    embedSize.observe(document.querySelector('main'));
  }
  window.addEventListener('storage', function (event) { if (event.key === data.STORAGE_KEY) render(); });
  referenceButton.disabled = true;
  render();
  providers.open(document.getElementById('map'), function (id) { select(id, true); }, function (text) {
    mapStatus.textContent = text;
  }, catalog.records).then(function (provider) {
    map = provider;
    if (map) map.onZoom(renderMarkers);
    referenceButton.disabled = !map || !map.referencePoint;
    render();
    focusDestination();
  }).catch(function () {
    mapStatus.textContent = '底图暂不可用，仍可查看场库清单和模拟预约。';
  });
})();

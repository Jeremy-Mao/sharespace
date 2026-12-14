(function () {
  'use strict';

  var catalog = window.SSParking;
  var providers = window.SSMapProviders;
  var data = window.SSData;
  var booking = window.SSBooking;
  var form = document.getElementById('filters');
  var fields = form.elements;
  var feeForm = document.getElementById('fee-estimator');
  var feeFields = feeForm.elements;
  var feeResult = document.getElementById('fee-result');
  var list = document.getElementById('lot-list');
  var count = document.getElementById('result-count');
  var mapStatus = document.getElementById('map-status');
  var mapDensity = document.getElementById('map-density');
  var selection = document.getElementById('map-selection');
  var mapContainer = document.getElementById('map');
  var referenceButton = document.getElementById('update-reference');
  var retryBasemapButton = document.getElementById('retry-basemap');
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
  var reference = providers.shanghai;
  var referenceLabel = '上海地图中心';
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

  function sortKey(item, sort) {
    if (sort === 'hourly') return catalog.comparisonPrice(item.record) ?? Infinity;
    if (sort === 'monthly') return item.record.monthlyCny ?? Infinity;
    if (sort === 'time') return item.next ? item.next.date + 'T' + item.next.start : '~';
    return item.distance ?? Infinity;
  }

  function filterResults() {
    var query = fields.query.value.trim().toLowerCase();
    var price = fields.price.value === '' ? Infinity : fields.price.valueAsNumber;
    var radius = Number(fields.radius.value || (destination ? destinationRadius.value : 0));
    var sort = fields.sort.value;
    var orders = sort === 'time' ? data.load().orders : [];
    var now = Date.now();
    return catalog.records.filter(function (record) {
      return (destination || record.category === 'mall') &&
        (!query || (record.name + record.district.name + record.address + (record.aliases || []).join('')).toLowerCase().includes(query)) &&
        (price === Infinity || Number.isFinite(catalog.comparisonPrice(record)) && catalog.comparisonPrice(record) <= price);
    }).map(function (record) {
      var distance = catalog.distanceMeters(reference, record.coordinate);
      return { record: record, distance: distance,
        next: sort === 'time' ? booking.firstSlot(catalog.bookingSpot(record.id), orders, now) : null };
    }).filter(function (item) {
      return !radius || item.distance !== null && item.distance <= radius;
    }).sort(function (a, b) {
      var x = sortKey(a, sort), y = sortKey(b, sort);
      return (x < y ? -1 : x > y ? 1 : 0) || a.record.id.localeCompare(b.record.id);
    });
  }

  function recordCard(item) {
    var r = item.record;
    if (r.kind === 'publicParking') return publicParkingCard(item);
    var query = new URLSearchParams({ parking: r.id });
    var canReserve = Number.isFinite(r.hourlyCny);
    var hint = r.coordinate ? formattedDistance(item.distance) + ' · ' + r.coordinate.precision : '坐标未知 · 无法在地图定位';
    return '<article class="lot" data-lot="' + escape(r.id) + '">' +
      '<div class="lot-title"><button type="button" data-select="' + escape(r.id) + '" aria-pressed="false">' + escape(r.name) + '</button>' +
      '<strong>' + formattedPrice(r.hourlyCny, '小时') + '</strong></div>' +
      '<p>' + escape(r.district.name + ' · ' + r.address) + '</p>' +
      '<p>月租 ' + formattedPrice(r.monthlyCny, '月') + ' · 公开共享泊位 ' +
        (Number.isFinite(r.sharedSpaces) ? r.sharedSpaces + ' 个' : '未知') + '</p>' +
      '<p>可在模拟预约页选择日期和时段 · 实时余位未知</p>' +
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

  function updateEstimate() {
    var record = catalog.find(selectedId);
    var start = feeFields.start.value;
    var end = window.SSTimeFields.read(feeFields.end);
    if (!record || !start || !end) {
      feeResult.textContent = record ? '请输入开始时间和结束时间。' : '请选择停车场和起止时间。';
      return;
    }
    var estimate = catalog.estimateFee(record, start, end);
    if (!estimate) {
      feeResult.textContent = '结束时间须晚于开始时间。当天午夜请选择「至 24:00」。';
      return;
    }
    var hours = Math.floor(estimate.duration / 60);
    var minutes = estimate.duration % 60;
    var duration = (hours ? hours + ' 小时' : '') + (minutes ? (hours ? ' ' : '') + minutes + ' 分钟' : '');
    var count = '停车 ' + duration + '，按 ' + estimate.hours + ' 小时计费';
    feeResult.textContent = estimate.amount === null ?
      '该时长的收费资料不完整，暂无法估算。' + count + '。' :
      '预计 ¥' + estimate.amount + ' · ' + count;
  }

  function select(id, origin) {
    selectedId = id;
    feeFields.lot.value = id;
    updateEstimate();
    highlight();
    var record = catalog.find(id);
    if (!record) return;
    if (origin === 'marker') {
      var card = list.querySelector('[data-lot="' + CSS.escape(id) + '"]');
      if (card) card.scrollIntoView({ block: 'nearest' });
    } else if (map && record.coordinate) {
      map.focus(record.coordinate, record.id);
      if (origin === 'list' && !embedded && window.matchMedia('(max-width: 650px)').matches) {
        mapContainer.scrollIntoView({ block: 'nearest' });
      }
    }
  }

  function renderMarkers() {
    if (!map) return;
    map.setRecords(results.map(function (item) { return item.record; }));
    map.highlight(selectedId);
    mapDensity.textContent = destination ?
      '显示' + destination.name + '附近已收录的商场、小区和其他停车场。' :
      '全上海商场总览。搜索目的地后可查附近的小区和其他停车场。';
  }

  function render() {
    filterNote.textContent = '直线距离参考点为' + referenceLabel + '。';
    results = filterResults();
    if (!results.some(function (item) { return item.record.id === selectedId; })) selectedId = null;
    feeFields.lot.replaceChildren(new Option('选择停车场', ''), ...results.map(function (item) {
      return new Option(item.record.name, item.record.id);
    }));
    feeFields.lot.value = selectedId || '';
    updateEstimate();
    var located = results.filter(function (item) { return item.record.coordinate; }).length;
    document.getElementById('results-heading').textContent = destination ? destination.name + '附近的停车场' : '上海商场停车场';
    count.textContent = results.length + ' 条记录 · ' + located + ' 条有坐标' +
      (results.length === located ? '' : ' · ' + (results.length - located) + ' 条坐标未知');
    list.innerHTML = results.length ? results.map(recordCard).join('') :
      '<p class="empty-results">' + (destination ? '这个范围内暂无符合条件的收录场库。可以扩大范围。' :
        '没有符合条件的场库。可以放宽距离或价格。') + '</p>';
    renderMarkers();
    highlight();
  }

  function focusDestination() {
    if (!map || !destination) return;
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
    fields.query.value = '';
    fields.radius.options[0].disabled = true;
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

  form.addEventListener('input', render);
  form.addEventListener('submit', function (event) { event.preventDefault(); render(); });
  feeForm.addEventListener('input', function (event) {
    if (event.target === feeFields.lot) {
      select(feeFields.lot.value, 'estimator');
    } else {
      window.SSTimeFields.synchronize(event.target);
      updateEstimate();
    }
  });
  feeForm.addEventListener('submit', function (event) { event.preventDefault(); updateEstimate(); });
  list.addEventListener('click', function (event) {
    var button = event.target.closest('[data-select]');
    if (button) select(button.dataset.select, 'list');
  });
  document.getElementById('show-shanghai').addEventListener('click', function () {
    destination = null;
    destinationInput.value = '';
    destinationMatches.replaceChildren();
    destinationMatches.hidden = true;
    destinationStatus.textContent = '可输入上海的公共场馆、商场或街道。';
    reference = providers.shanghai;
    referenceLabel = '上海地图中心';
    selectedId = null;
    fields.query.value = '';
    fields.radius.options[0].disabled = false;
    fields.radius.value = '';
    if (map) map.clearDestination();
    render();
    if (map) map.showCity();
  });
  referenceButton.addEventListener('click', function () {
    if (!map || !map.referencePoint) return;
    var center = map.referencePoint();
    chooseDestination({ name: '所选地图区域', coordinate: center, source: '以当前地图中心搜索附近停车场' });
  });
  retryBasemapButton.addEventListener('click', function () {
    if (map) map.retryBasemap();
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
  providers.open(mapContainer, function (id) { select(id, 'marker'); }, function (text, canRetry) {
    mapStatus.textContent = text;
    retryBasemapButton.hidden = !canRetry;
  }).then(function (provider) {
    map = provider;
    map.onZoom(renderMarkers);
    referenceButton.disabled = false;
    render();
    focusDestination();
  }).catch(function () {
    mapContainer.hidden = true;
    mapStatus.textContent = '地图组件暂不可用，仍可查看场库清单和模拟预约。';
  });
})();

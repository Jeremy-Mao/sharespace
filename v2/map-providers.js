(function (global) {
  'use strict';
  var xuhui = { lat: 31.1746, lng: 121.4309 };
  var shanghai = { lat: 31.224, lng: 121.53 };

  function priceLabel(record) {
    if (Number.isFinite(record.firstHourCny)) return '首小时 ¥' + record.firstHourCny;
    return Number.isFinite(record.hourlyCny) ? '¥' + record.hourlyCny + '/h' : '价格未知';
  }

  function leaflet(container, selectRecord, status) {
    var L = global.L;
    function districtZoom() { return container.clientWidth < 560 ? 12 : 13; }
    var map = L.map(container, { minZoom: 8, maxZoom: 19, scrollWheelZoom: false })
      .setView(xuhui, districtZoom());
    L.control.scale({ imperial: false }).addTo(map);
    var tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
    });
    var receivedTiles = false;
    tiles.on('tileload', function () {
      if (receivedTiles) return;
      receivedTiles = true;
      status('OpenStreetMap 底图 · 地图仅标注已核对位置的记录。');
    });
    tiles.on('tileerror', function () {
      if (!receivedTiles) status('底图暂时无法加载，停车场列表仍可使用。');
    }).addTo(map);
    var markers = new Map();
    var layer = L.layerGroup().addTo(map);
    var destinationMarker;
    return {
      setRecords: function (records) {
        layer.clearLayers();
        markers.clear();
        records.forEach(function (record) {
          if (!record.coordinate) return;
          var marker = L.marker(record.coordinate, {
            title: record.name + ' ' + priceLabel(record),
            icon: L.divIcon({ className: 'parking-marker', html: priceLabel(record), iconSize: [76, 27], iconAnchor: [38, 13] })
          }).on('click', function () { selectRecord(record.id); }).addTo(layer);
          markers.set(record.id, marker);
        });
      },
      highlight: function (id) {
        markers.forEach(function (marker, key) {
          if (marker.getElement()) marker.getElement().classList.toggle('is-selected', key === id);
          marker.setZIndexOffset(key === id ? 1000 : 0);
        });
      },
      focus: function (coordinate) { map.setView(coordinate, Math.max(map.getZoom(), 15), { animate: false }); },
      showDestination: function (place) {
        if (destinationMarker) destinationMarker.remove();
        destinationMarker = L.circleMarker(place.coordinate, { radius: 8, weight: 3, color: '#fff',
          fillColor: '#ad3e1a', fillOpacity: 1, interactive: false }).addTo(map);
        map.setView(place.coordinate, 14, { animate: false });
      },
      showDistrict: function () { map.setView(xuhui, districtZoom(), { animate: false }); },
      showCity: function () { map.setView(shanghai, 9, { animate: false }); },
      referencePoint: function () { return map.getCenter(); }
    };
  }

  function loadAmap(config) {
    var proxy = new URL(config.serviceHost, global.location.href);
    if (!config.webKey || proxy.protocol !== 'https:' || !proxy.pathname.endsWith('/_AMapService')) {
      throw new Error('AMap configuration requires a Web JS API key and an HTTPS /_AMapService endpoint');
    }
    global._AMapSecurityConfig = { serviceHost: proxy.href };
    var url = new URL('https://webapi.amap.com/maps');
    url.searchParams.set('v', '2.0');
    url.searchParams.set('key', config.webKey);
    return new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      var timer = setTimeout(function () { script.remove(); reject(new Error('AMap timeout')); }, 8000);
      function finish(error) {
        clearTimeout(timer);
        if (error) reject(error);
        else resolve(global.AMap);
      }
      script.onload = function () { finish(global.AMap ? null : new Error('AMap SDK unavailable')); };
      script.onerror = function () { finish(new Error('AMap script could not be loaded')); };
      script.src = url.href;
      document.head.append(script);
    });
  }

  function toGcj02(AMap, points) {
    if (!points.length) return Promise.resolve([]);
    return new Promise(function (resolve, reject) {
      var timer = setTimeout(function () { reject(new Error('AMap WGS84 conversion timeout')); }, 6000);
      AMap.convertFrom(points.map(function (point) { return [point.lng, point.lat]; }), 'gps', function (status, result) {
        clearTimeout(timer);
        if (status !== 'complete' || !result.locations || result.locations.length !== points.length) {
          reject(new Error('AMap WGS84 conversion unavailable'));
        } else resolve(result.locations);
      });
    });
  }

  async function amap(container, selectRecord, status, records, config) {
    var AMap = await loadAmap(config);
    var located = records.filter(function (record) { return record.coordinate; });
    var points = located.map(function (record) { return record.coordinate; });
    var coordinates = [xuhui, shanghai, ...points];
    var positions = [];
    for (var offset = 0; offset < coordinates.length; offset += 40) {
      positions.push(...await toGcj02(AMap, coordinates.slice(offset, offset + 40)));
    }
    var positionsById = new Map(located.map(function (record, index) { return [record.id, positions[index + 2]]; }));
    var map = new AMap.Map(container, { zoom: 13, center: positions[0], viewMode: '2D', scrollWheel: false });
    var markers = new Map();
    var destinationMarker, destinationRevision = 0;
    status('高德地图 · 图钉坐标已转换为高德坐标系。');
    return {
      setRecords: function (entries) {
        map.remove(Array.from(markers.values(), function (entry) { return entry.marker; }));
        markers.clear();
        entries.forEach(function (record) {
          var position = positionsById.get(record.id);
          if (!position) return;
          var element = document.createElement('button');
          element.type = 'button';
          element.className = 'parking-marker';
          element.textContent = priceLabel(record);
          element.setAttribute('aria-label', record.name + ' ' + priceLabel(record));
          element.addEventListener('click', function () { selectRecord(record.id); });
          var marker = new AMap.Marker({ position: position, content: element, anchor: 'center', title: record.name });
          markers.set(record.id, { marker: marker, element: element });
          map.add(marker);
        });
      },
      highlight: function (id) {
        markers.forEach(function (entry, key) {
          entry.element.classList.toggle('is-selected', key === id);
          entry.marker.setzIndex(key === id ? 200 : 100);
        });
      },
      focus: function (_, id) {
        var position = positionsById.get(id);
        if (position) map.setZoomAndCenter(Math.max(map.getZoom(), 15), position);
      },
      showDestination: async function (place) {
        var revision = ++destinationRevision;
        var converted = await toGcj02(AMap, [place.coordinate]);
        if (revision !== destinationRevision) return;
        if (destinationMarker) map.remove(destinationMarker);
        destinationMarker = new AMap.Marker({ position: converted[0], title: place.name, zIndex: 250 });
        map.add(destinationMarker);
        map.setZoomAndCenter(14, converted[0]);
      },
      showDistrict: function () { map.setZoomAndCenter(13, positions[0]); },
      showCity: function () { map.setZoomAndCenter(9, positions[1]); }
    };
  }

  async function open(container, selectRecord, status, records) {
    if (new URLSearchParams(global.location.search).get('map') === 'amap') {
      try {
        var response = await fetch('./map-config.local.json');
        if (!response.ok) throw new Error('AMap configuration missing');
        return await amap(container, selectRecord, status, records, await response.json());
      } catch (error) {
        status('高德尚未配置或加载失败，正在切换到开放底图。');
      }
    }
    if (global.L) return leaflet(container, selectRecord, status);
    status('地图组件未加载，停车场列表仍可使用。');
    return null;
  }

  global.SSMapProviders = { open: open, xuhui: xuhui };
})(window);

(function (global) {
  'use strict';
  var xuhui = { lat: 31.1746, lng: 121.4309 };
  var shanghai = { lat: 31.224, lng: 121.53 };
  var streetZoom = 14;

  function districtZoom(container) {
    if (new URLSearchParams(global.location.search).get('embed') === '1') return streetZoom;
    return container.clientWidth < 560 ? 12 : 13;
  }

  function markerGroups(records, zoom) {
    var located = records.filter(function (record) { return record.coordinate; });
    if (zoom >= streetZoom) return located.map(function (record) { return [record]; });
    var cells = new Map();
    var world = 256 * Math.pow(2, zoom);
    located.forEach(function (record) {
      if (record.category !== 'mall') return;
      var coordinate = record.coordinate;
      var sin = Math.sin(coordinate.lat * Math.PI / 180);
      var x = world * (coordinate.lng / 360 + 0.5);
      var y = world * (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI));
      var key = Math.floor(x / 80) + '/' + Math.floor(y / 36);
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(record);
    });
    return Array.from(cells.values());
  }

  function markerLabel(group) {
    var record = group[0];
    if (group.length === 1) return { text: priceLabel(record), title: record.name + ' ' + priceLabel(record), cluster: false };
    return { text: group.length + ' 家商场', title: group.length + ' 家商场，点击放大', cluster: true };
  }

  function markerClass(record, label) {
    return 'parking-marker ' + (label.cluster ? 'mall-cluster' : record.category === 'mall' ? 'mall-marker' : 'local-marker');
  }

  function priceLabel(record) {
    if (Number.isFinite(record.firstHourCny)) return '首小时 ¥' + record.firstHourCny;
    return Number.isFinite(record.hourlyCny) ? '¥' + record.hourlyCny + '/h' : '价格未知';
  }

  function leaflet(container, selectRecord, status) {
    var L = global.L;
    var map = L.map(container, { minZoom: 8, maxZoom: 19, scrollWheelZoom: false })
      .setView(xuhui, districtZoom(container));
    L.control.scale({ imperial: false }).addTo(map);
    map.attributionControl.addAttribution('&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>');
    var tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19
    });
    var timeout, fallbackLayer, fallbackPromise;
    var mode = 'online';

    function getFallback() {
      if (!fallbackPromise) {
        fallbackPromise = fetch('./catalog/shanghai-basemap.json').then(function (response) {
          if (!response.ok) throw new Error('Backup basemap not available');
          return response.json();
        }).then(function (data) {
          map.createPane('backup-map').style.zIndex = 250;
          var renderer = L.canvas({ pane: 'backup-map', padding: 0.2 });
          var styles = { water: { color: '#81bde9', weight: 4 },
            primary: { color: '#b38b52', weight: 2 }, secondary: { color: '#9aadc3', weight: 1.2 } };
          var layer = L.layerGroup();
          Object.keys(styles).forEach(function (group) {
            L.polyline(data.lines[group], Object.assign({
              renderer: renderer, interactive: false, pane: 'backup-map'
            }, styles[group])).addTo(layer);
          });
          data.labels.forEach(function (entry) {
            var label = document.createElement('span');
            label.textContent = entry[2];
            L.marker(entry.slice(0, 2), { interactive: false, keyboard: false, pane: 'backup-map',
              icon: L.divIcon({ className: 'base-map-label', html: label, iconSize: [85, 18], iconAnchor: [42, 9] })
            }).addTo(layer);
          });
          return layer;
        });
      }
      return fallbackPromise;
    }

    function showFallback(reason) {
      if (mode === 'local') return;
      mode = 'local';
      clearTimeout(timeout);
      tiles.remove();
      status(reason + '，正在加载站内简版底图。');
      getFallback().then(function (layer) {
        if (mode !== 'local') return;
        fallbackLayer = layer.addTo(map);
        status('站内简版底图 · 仍可缩放、查看停车点和筛选列表。');
      }).catch(function () {
        fallbackPromise = null;
        if (mode === 'local') status('简版底图暂不可用，停车点与列表仍可查看。');
      });
    }

    tiles.on('loading', function () {
      clearTimeout(timeout);
      timeout = setTimeout(function () { showFallback('外部底图加载超时'); }, 4500);
    });
    tiles.on('load', function () {
      if (mode !== 'online') return;
      clearTimeout(timeout);
      status('OpenStreetMap 详细底图 · 仅标注已核对位置的记录。');
    });
    tiles.on('tileerror', function () {
      showFallback('外部底图图片加载失败');
    }).addTo(map);
    var markers = new Map();
    var layer = L.layerGroup().addTo(map);
    var destinationMarker;
    return {
      setRecords: function (records) {
        layer.clearLayers();
        markers.clear();
        var zoom = map.getZoom();
        markerGroups(records, zoom).forEach(function (group) {
          var record = group[0], label = markerLabel(group);
          var marker = L.marker(record.coordinate, {
            title: label.title,
            icon: L.divIcon({ className: markerClass(record, label),
              html: label.text, iconSize: [76, 27], iconAnchor: [38, 13] })
          }).on('click', function () {
            if (label.cluster) map.setView(record.coordinate, Math.min(streetZoom, zoom + 2), { animate: false });
            else selectRecord(record.id);
          }).addTo(layer);
          if (!label.cluster) markers.set(record.id, marker);
        });
      },
      zoom: function () { return map.getZoom(); },
      onZoom: function (handler) { map.on('zoomend', handler); },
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
      clearDestination: function () { if (destinationMarker) destinationMarker.remove(); },
      showDistrict: function () { map.setView(xuhui, districtZoom(container), { animate: false }); },
      showCity: function () { map.setView(shanghai, 9, { animate: false }); },
      toggleBasemap: function () {
        if (mode === 'online') {
          showFallback('手动切换');
        } else {
          mode = 'online';
          if (fallbackLayer) fallbackLayer.remove();
          status('正在加载外部详细底图。');
          tiles.addTo(map);
        }
      },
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
    var map = new AMap.Map(container, { zoom: districtZoom(container), center: positions[0], viewMode: '2D', scrollWheel: false });
    var markers = [], individualMarkers = new Map();
    var destinationMarker, destinationRevision = 0;
    status('高德地图 · 图钉坐标已转换为高德坐标系。');
    return {
      setRecords: function (entries) {
        if (markers.length) map.remove(markers);
        markers = [];
        individualMarkers.clear();
        var zoom = map.getZoom();
        markerGroups(entries, zoom).forEach(function (group) {
          var record = group[0], label = markerLabel(group);
          var position = positionsById.get(record.id);
          if (!position) return;
          var element = document.createElement('button');
          element.type = 'button';
          element.className = markerClass(record, label);
          element.textContent = label.text;
          element.setAttribute('aria-label', label.title);
          element.addEventListener('click', function () {
            if (label.cluster) map.setZoomAndCenter(Math.min(streetZoom, zoom + 2), position);
            else selectRecord(record.id);
          });
          var marker = new AMap.Marker({ position: position, content: element, anchor: 'center', title: label.title });
          markers.push(marker);
          if (!label.cluster) individualMarkers.set(record.id, { marker: marker, element: element });
          map.add(marker);
        });
      },
      zoom: function () { return map.getZoom(); },
      onZoom: function (handler) { map.on('zoomend', handler); },
      highlight: function (id) {
        individualMarkers.forEach(function (entry, key) {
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
        map.setZoomAndCenter(streetZoom, converted[0]);
      },
      clearDestination: function () {
        destinationRevision++;
        if (destinationMarker) map.remove(destinationMarker);
        destinationMarker = null;
      },
      showDistrict: function () { map.setZoomAndCenter(districtZoom(container), positions[0]); },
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

  global.SSMapProviders = { open: open, xuhui: xuhui, shanghai: shanghai, streetZoom: streetZoom };
})(window);

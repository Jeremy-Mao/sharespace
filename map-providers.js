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
    var located = records.filter(function (record) { return record.coordinate && record.coordinate.crs === 'WGS84'; });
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

  function addBasemap(L, map, status) {
    // A blocked request can contain a valid PNG. Check its HTTP status before rendering it.
    var pending = new WeakMap();
    var VerifiedTileLayer = L.TileLayer.extend({
      createTile: function (coords, done) {
        var tile = document.createElement('img');
        tile.alt = '';
        tile.setAttribute('role', 'presentation');
        var request = new AbortController();
        pending.set(tile, request);
        fetch(this.getTileUrl(coords), { signal: request.signal, referrerPolicy: 'strict-origin-when-cross-origin' })
          .then(function (response) {
            if (!response.ok) throw new Error('Tile returned HTTP ' + response.status);
            return response.blob();
          }).then(function (blob) {
            if (request.signal.aborted) return;
            var url = URL.createObjectURL(blob);
            function finish(error) {
              URL.revokeObjectURL(url);
              pending.delete(tile);
              if (!request.signal.aborted) done(error, tile);
            }
            request.signal.addEventListener('abort', function () { URL.revokeObjectURL(url); }, { once: true });
            tile.onload = function () { finish(null); };
            tile.onerror = function () { finish(new Error('Tile image unreadable')); };
            tile.src = url;
          }).catch(function (error) {
            pending.delete(tile);
            if (!request.signal.aborted) done(error, tile);
          });
        return tile;
      }
    });
    var tiles = new VerifiedTileLayer('https://a.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', {
      minZoom: 8, maxZoom: 19, keepBuffer: 1,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' +
        ' · <a href="https://github.com/hotosm/HDM-CartoCSS">HOT 样式</a>' +
        ' · <a href="https://www.openstreetmap.fr/usage/">瓦片 OpenStreetMap France</a>'
    });
    var loaded = false, failed = false;
    var timeout;
    tiles.on('tileunload tileabort', function (event) {
      var request = pending.get(event.tile);
      if (request) request.abort();
    });
    tiles.on('loading', function () {
      loaded = failed = false;
      clearTimeout(timeout);
      timeout = setTimeout(function () {
        status('街道底图加载较慢，停车点和列表仍可使用。', true);
      }, 8000);
    });
    tiles.on('tileload', function () { loaded = true; });
    tiles.on('tileerror', function () { failed = true; });
    tiles.on('load', function () {
      clearTimeout(timeout);
      if (failed && !loaded && !tiles.getContainer().querySelector('.leaflet-tile-loaded')) {
        status('街道底图暂未加载，停车点和列表仍可使用。', true);
      } else if (failed) {
        status('部分街道瓦片暂未加载，停车点和列表仍可使用。', true);
      } else {
        status('OpenStreetMap 街道地图 · 停车价格来自公开资料。', false);
      }
    });
    tiles.addTo(map);
    return function () {
      status('正在重试街道底图。', false);
      tiles.redraw();
    };
  }

  async function open(container, selectRecord, status) {
    var L = global.L;
    if (!L) throw new Error('Leaflet did not load');
    var map = L.map(container, { crs: L.CRS.EPSG3857, minZoom: 8, maxZoom: 19, scrollWheelZoom: false })
      .setView(xuhui, districtZoom(container));
    L.control.scale({ imperial: false }).addTo(map);
    var retryBasemap = addBasemap(L, map, status);
    var layer = L.layerGroup().addTo(map);
    var markers = new Map();
    var destinationMarker = L.circleMarker(xuhui, {
      radius: 8, weight: 3, color: '#fff', fillColor: '#ad3e1a', fillOpacity: 1, interactive: false
    });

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
              html: label.text, iconSize: [88, 27], iconAnchor: [44, 13] })
          }).on('click', function () {
            if (label.cluster) {
              map.setView(record.coordinate, Math.min(streetZoom, zoom + 2), { animate: false });
            } else {
              selectRecord(record.id);
            }
          }).addTo(layer);
          if (!label.cluster) markers.set(record.id, marker);
        });
      },
      zoom: function () { return map.getZoom(); },
      onZoom: function (handler) { map.on('zoomend', handler); },
      highlight: function (id) {
        markers.forEach(function (marker, key) {
          marker.getElement().classList.toggle('is-selected', key === id);
          marker.setZIndexOffset(key === id ? 1000 : 0);
        });
      },
      focus: function (coordinate) { map.setView(coordinate, Math.max(map.getZoom(), 15), { animate: false }); },
      showDestination: function (place) {
        destinationMarker.setLatLng(place.coordinate).addTo(map);
        map.setView(place.coordinate, streetZoom, { animate: false });
      },
      clearDestination: function () { destinationMarker.remove(); },
      showDistrict: function () { map.setView(xuhui, districtZoom(container), { animate: false }); },
      showCity: function () { map.setView(shanghai, 9, { animate: false }); },
      referencePoint: function () { return map.getCenter(); },
      retryBasemap: retryBasemap
    };
  }

  global.SSMapProviders = { open: open, xuhui: xuhui, shanghai: shanghai, streetZoom: streetZoom };
})(window);

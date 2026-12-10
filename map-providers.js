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

  async function loadConfig() {
    var response = await fetch('./google-maps-config.json');
    if (!response.ok) throw new Error('Google Maps browser configuration missing');
    var config = await response.json();
    if (!config.browserKey || !config.mapId) throw new Error('Google Maps browser configuration incomplete');
    return config;
  }

  function loadGoogle(config, onAuthFailure) {
    return new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      var url = new URL('https://maps.googleapis.com/maps/api/js');
      url.search = new URLSearchParams({ key: config.browserKey, callback: 'ssGoogleMapsReady',
        loading: 'async', v: 'weekly', language: 'zh-CN', region: 'CN', auth_referrer_policy: 'origin' });
      var timer = setTimeout(function () { finish(new Error('Google Maps loading timeout')); }, 10000);
      var settled = false;
      function finish(error) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        delete global.ssGoogleMapsReady;
        if (error) {
          script.remove();
          reject(error);
        } else {
          resolve(global.google.maps);
        }
      }
      global.ssGoogleMapsReady = function () { finish(); };
      global.gm_authFailure = function () {
        var error = new Error('Google Maps authorization failed');
        finish(error);
        onAuthFailure();
      };
      script.addEventListener('error', function () { finish(new Error('Google Maps network error')); });
      script.async = true;
      script.src = url.href;
      document.head.append(script);
    });
  }

  async function open(container, selectRecord, status) {
    var config = await loadConfig();
    var unavailable = '谷歌地图暂不可用，仍可查看停车场列表和模拟预约。';
    var failed = false;
    function showFailure() {
      failed = true;
      container.hidden = true;
      status(unavailable, true);
    }
    var maps = await loadGoogle(config, showFailure);
    var libraries = await Promise.all([maps.importLibrary('maps'), maps.importLibrary('marker')]);
    if (failed) throw new Error('Google Maps authorization failed');

    var map = new libraries[0].Map(container, {
      center: xuhui, zoom: districtZoom(container), mapId: config.mapId,
      minZoom: 8, maxZoom: 19, isFractionalZoomEnabled: false,
      gestureHandling: 'cooperative', streetViewControl: false, mapTypeControl: false
    });
    var AdvancedMarkerElement = libraries[1].AdvancedMarkerElement;
    var markers = [];
    var individualMarkers = new Map();
    var destinationMarker;

    function clearDestination() {
      if (destinationMarker) destinationMarker.map = null;
    }

    status('正在加载谷歌地图。');
    var renderTimeout = setTimeout(showFailure, 18000);
    maps.event.addListenerOnce(map, 'tilesloaded', function () {
      clearTimeout(renderTimeout);
      if (!failed) status('谷歌地图 · 价格与共享时段来自 ShareSpace 收录资料。');
    });

    return {
      setRecords: function (records) {
        markers.forEach(function (marker) { marker.map = null; });
        markers = [];
        individualMarkers.clear();
        var zoom = map.getZoom();
        markerGroups(records, zoom).forEach(function (group) {
          var record = group[0], label = markerLabel(group);
          var element = document.createElement('span');
          element.className = markerClass(record, label);
          element.textContent = label.text;
          var marker = new AdvancedMarkerElement({
            map: map,
            position: record.coordinate,
            title: label.title,
            gmpClickable: true,
            anchorTop: '-50%'
          });
          marker.append(element);
          marker.addEventListener('gmp-click', function () {
            if (label.cluster) map.moveCamera({ center: record.coordinate, zoom: Math.min(streetZoom, zoom + 2) });
            else selectRecord(record.id);
          });
          markers.push(marker);
          if (!label.cluster) individualMarkers.set(record.id, { marker: marker, element: element });
        });
      },
      zoom: function () { return map.getZoom(); },
      onZoom: function (handler) { map.addListener('zoom_changed', handler); },
      highlight: function (id) {
        individualMarkers.forEach(function (entry, key) {
          entry.element.classList.toggle('is-selected', key === id);
          entry.marker.zIndex = key === id ? 1000 : 0;
        });
      },
      focus: function (coordinate) { map.moveCamera({ center: coordinate, zoom: Math.max(map.getZoom(), 15) }); },
      showDestination: function (place) {
        clearDestination();
        destinationMarker = new AdvancedMarkerElement({ map: map, position: place.coordinate, title: place.name, zIndex: 2000 });
        map.moveCamera({ center: place.coordinate, zoom: streetZoom });
      },
      clearDestination: clearDestination,
      showDistrict: function () { map.moveCamera({ center: xuhui, zoom: districtZoom(container) }); },
      showCity: function () { map.moveCamera({ center: shanghai, zoom: 9 }); },
      referencePoint: function () { return map.getCenter().toJSON(); }
    };
  }

  global.SSMapProviders = { open: open, xuhui: xuhui, shanghai: shanghai, streetZoom: streetZoom };
})(window);

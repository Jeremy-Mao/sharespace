(function (global) {
  'use strict';

  var landmark = {
    name: '源深体育中心',
    aliases: ['源深体育发展中心', '源深体育馆', '张杨路1458号'],
    address: '浦东新区张杨路1458号',
    coordinate: { lat: 31.233612, lng: 121.5325897 },
    source: 'OpenStreetMap 场馆参考点'
  };
  var points = [landmark].concat(global.SSParking.records.filter(function (record) {
    return record.coordinate && record.id !== '310115-public-yuanshen';
  }).map(function (record) {
    return { name: record.name, address: record.district.name + record.address,
      aliases: record.aliases || [], coordinate: record.coordinate, source: record.coordinate.precision };
  }));

  // Free-text requests occur only after an explicit submit and are cached in memory.
  var cache = new Map();
  var lastRequest = 0;
  var bounds = [120.80, 30.68, 122.20, 31.88];

  function normalized(value) {
    return String(value || '').normalize('NFKC').toLowerCase().replace(/[s·]/g, '');
  }

  function localMatches(query) {
    var value = normalized(query).replace(/^(中国)?上海市?/, '');
    if (!value) return [];
    var exact = points.filter(function (p) {
      return [p.name, ...p.aliases].some(function (label) { return normalized(label) === value; });
    });
    if (exact.length) return exact;
    return points.filter(function (p) {
      return [p.name, p.address, ...p.aliases].some(function (label) { return normalized(label).includes(value); });
    }).slice(0, 6);
  }

  function photonMatch(feature) {
    var coordinates = feature.geometry && feature.geometry.coordinates;
    var props = feature.properties || {};
    if (!Array.isArray(coordinates) || !coordinates.every(Number.isFinite)) return null;
    var lng = coordinates[0], lat = coordinates[1];
    if (lng < bounds[0] || lat < bounds[1] || lng > bounds[2] || lat > bounds[3]) return null;
    if (![props.state, props.city, props.county].some(function (value) {
      return /上海|shanghai/i.test(value || '');
    })) return null;
    var name = props.name || [props.street, props.housenumber].filter(Boolean).join(' ');
    if (!name) return null;
    return { name: name, address: [props.city, props.district || props.county, props.street, props.housenumber]
      .filter(Boolean).join(' '), coordinate: { lat: lat, lng: lng }, source: 'Photon / OpenStreetMap 参考点' };
  }

  async function search(query) {
    var matched = localMatches(query);
    if (matched.length) return matched;
    if (cache.has(query)) return cache.get(query);
    if (Date.now() - lastRequest < 1500) throw new Error('Please wait before retrying the search');
    lastRequest = Date.now();
    var url = new URL('https://photon.komoot.io/api/');
    url.search = new URLSearchParams({ q: query, bbox: bounds.join(','), limit: '5',
      lat: '31.23', lon: '121.47', zoom: '11' });
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 6500);
    try {
      var response = await fetch(url, { signal: controller.signal, referrerPolicy: 'strict-origin-when-cross-origin' });
      if (!response.ok) throw new Error('Destination search is unavailable');
      var result = await response.json();
      var found = (result.features || []).map(photonMatch).filter(Boolean);
      if (cache.size >= 32) cache.delete(cache.keys().next().value);
      cache.set(query, found);
      return found;
    } finally {
      clearTimeout(timer);
    }
  }

  global.SSDestinationSearch = { search: search };
})(window);

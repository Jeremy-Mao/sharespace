/* 公开场库、点位坐标与本地模拟订单各自独立。 */
(function (global) {
  'use strict';

  var districts = global.SSParkingDistricts || [];
  var coordinates = global.SSParkingCoordinates || {};
  var records = districts.flatMap(function (dataset) {
    return dataset.records.map(function (record) {
      return Object.assign({}, record, {
        city: dataset.city,
        district: dataset.district,
        source: record.source || dataset.source,
        coordinate: coordinates[record.id] || null
      });
    });
  });
  var recordsById = new Map(records.map(function (record) { return [record.id, record]; }));

  // 国务院办公厅放假通知。普通周末的场库口径未确认。
  var calendar = {
    2026: {
      rest: ['01-01/01-03', '02-15/02-23', '04-04/04-06', '05-01/05-05',
        '06-19/06-21', '09-25/09-27', '10-01/10-07'],
      work: ['01-04', '02-14', '02-28', '05-09', '09-20', '10-10']
    },
    2027: {
      rest: ['01-01/01-03', '02-05/02-13', '04-03/04-05', '05-01/05-05',
        '06-09/06-09', '09-15/09-15', '10-01/10-07'],
      work: ['01-31', '02-14', '05-08', '09-26', '10-09']
    }
  };

  function find(id) { return recordsById.get(id); }

  function minutes(time) {
    if (time === '24:00') return 1440;
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return NaN;
    return Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  }

  function previousDay(date) {
    return new Date(Date.parse(date + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10);
  }

  function dateKind(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    var day = new Date(date + 'T00:00:00Z');
    var rules = calendar[date.slice(0, 4)];
    if (!rules || !Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== date) return null;
    var shortDate = date.slice(5);
    if (rules.work.includes(shortDate)) return 'workday';
    if (rules.rest.some(function (range) {
      var parts = range.split('/');
      return parts[0] <= shortDate && shortDate <= parts[1];
    })) return 'holiday';
    return [0, 6].includes(day.getUTCDay()) ? null : 'workday';
  }

  function dailyWindows(record, date) {
    var kind = dateKind(date);
    if (!kind) return { ranges: [], uncertain: true };
    var yesterday = dateKind(previousDay(date));
    var ranges = (record.hours[kind] || []).map(function (window) {
      var start = minutes(window[0]), end = minutes(window[1]);
      return [start, end < start ? 1440 : end];
    });
    (record.hours[yesterday] || []).forEach(function (window) {
      var start = minutes(window[0]), end = minutes(window[1]);
      if (end < start && end > 0) ranges.push([0, end]);
    });
    var merged = [];
    ranges.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (range) {
      var last = merged.at(-1);
      if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
      else merged.push(range);
    });
    return { ranges: merged, uncertain: !yesterday };
  }

  function sharingStatus(record, slot) {
    var start = minutes(slot.start), end = minutes(slot.end);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end) return 'invalid';
    var window = dailyWindows(record, slot.date);
    if (window.ranges.some(function (range) { return start >= range[0] && end <= range[1]; })) return 'match';
    return window.uncertain ? 'unknown' : 'outside';
  }

  function distanceMeters(a, b) {
    if (!a || !b) return null;
    var rad = Math.PI / 180;
    var value = Math.sin((a.lat - b.lat) * rad / 2) ** 2 +
      Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((a.lng - b.lng) * rad / 2) ** 2;
    return Math.round(12742000 * Math.asin(Math.sqrt(Math.min(1, value))));
  }

  function estimateFee(record, start, end) {
    var duration = minutes(end) - minutes(start);
    if (!Number.isFinite(duration) || duration <= 0) return null;
    var hours = Math.ceil(duration / 60);
    var firstRate = record.firstHourCny ?? record.hourlyCny;
    var followingRate = record.firstHourCny == null ? record.hourlyCny : record.followingHourCny;
    var amount = Number.isFinite(firstRate) && (hours === 1 || Number.isFinite(followingRate)) ?
      Math.round((firstRate + (hours === 1 ? 0 : (hours - 1) * followingRate)) * 100) / 100 : null;
    return { duration: duration, hours: hours, amount: amount };
  }

  function bookingSpot(id) {
    var record = find(id);
    if (!record || record.kind === 'publicParking') return null;
    return {
      id: id, name: record.name, area: record.district.name, type: '公开停车场',
      address: record.city + record.district.name + record.address, spotNo: '演示编号 ' + id,
      price: record.hourlyCny, status: 'active', publicParking: record,
      entry: '预约仅用于 ShareSpace 演示。实际使用请以场库及「上海停车」公示为准。'
    };
  }

  global.SSParking = { districts: districts, records: records, find: find, dateKind: dateKind,
    dailyWindows: dailyWindows, sharingStatus: sharingStatus, distanceMeters: distanceMeters,
    bookingSpot: bookingSpot, estimateFee: estimateFee,
    comparisonPrice: function (record) { return record.firstHourCny ?? record.hourlyCny; } };
})(window);

/* 预约与推荐共用的业务规则。日期及时间均以北京时间解释。 */
(function (global) {
  'use strict';

  var D = global.SSData;
  var UPCOMING = ['已预约', '待支付'];

  function minutes(time) {
    if (time === '24:00') return 1440;
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return NaN;
    return Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  }

  function timeAt(value) {
    return D.pad(Math.floor(value / 60)) + ':' + D.pad(value % 60);
  }

  function timestamp(date, time) {
    return Date.parse(date + 'T00:00:00+08:00') + minutes(time) * 60000;
  }

  function status(order, now) {
    if (UPCOMING.includes(order.status) && timestamp(order.date, order.end) <= now) return '已过期';
    return order.status;
  }

  function holdsSlot(order, now) {
    return UPCOMING.includes(status(order, now)) || order.status === '使用中';
  }

  function quote(spot, start, end) {
    var hours = Math.max(0, (minutes(end) - minutes(start)) / 60) || 0;
    var total = Math.round(hours * spot.price * 100);
    var owner = Math.round(total * 0.7);
    var property = Math.round(total * 0.1);
    return {
      hours: hours,
      amount: total / 100,
      sp: { owner: owner / 100, property: property / 100, platform: (total - owner - property) / 100 }
    };
  }

  function check(spot, slot, orders, now) {
    if (!spot || spot.status !== 'active') return '请选择已上线的车位';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(slot.date) || slot.date < D.dateStr(0) || slot.date > D.dateStr(6)) {
      return '请选择未来 7 天内的日期';
    }
    var start = minutes(slot.start), end = minutes(slot.end);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return '结束时间需要晚于开始时间';
    if (timestamp(slot.date, slot.start) <= now) return '开始时间已过，请重新选择';
    if (spot.publicParking) {
      if (!Number.isFinite(spot.price)) return '临停价格未知，暂无法模拟计价';
      var availability = global.SSParking.sharingStatus(spot.publicParking, slot);
      if (availability === 'unknown') return '该日期的共享时段未确认';
      if (availability !== 'match') return '这段时间不在资料公布的共享时段内';
    } else {
      var day = new Date(slot.date + 'T00:00:00Z').getUTCDay();
      var schedule = spot.schedule;
      if (!schedule.days.includes(day) || start < minutes(schedule.start) || end > minutes(schedule.end)) {
        return '这段时间不在车位的共享时段内';
      }
    }
    var conflict = orders.some(function (order) {
      return order.spotId === spot.id && order.date === slot.date && holdsSlot(order, now) &&
        start < minutes(order.end) && minutes(order.start) < end;
    });
    return conflict ? '该车位在此时段已有预约，请另选时间' : '';
  }

  function firstSlot(spot, orders, now) {
    if (!spot || spot.status !== 'active') return null;
    for (var offset = 0; offset < 7; offset++) {
      var date = D.dateStr(offset);
      var ranges = spot.publicParking ? global.SSParking.dailyWindows(spot.publicParking, date).ranges :
        [[minutes(spot.schedule.start), minutes(spot.schedule.end)]];
      for (var range of ranges) {
        for (var start = range[0]; start + 60 <= range[1]; start += spot.publicParking ? 15 : 30) {
          var slot = { date: date, start: timeAt(start), end: timeAt(start + 60) };
          if (!check(spot, slot, orders, now)) return slot;
        }
      }
    }
    return null;
  }

  function transition(order, action, now) {
    var current = status(order, now);
    if (action === 'cancel' && UPCOMING.includes(current) && now < timestamp(order.date, order.start)) return '已取消';
    if (action === 'finish' && current === '使用中') return '已完成';
    if (action === 'start' && current === '已预约' && now >= timestamp(order.date, order.start) - 15 * 60000) return '使用中';
    return '';
  }

  function recommendations(spots, orders, criteria, now) {
    return spots.filter(function (spot) {
      return spot.price <= criteria.budget && spot.distance <= criteria.distance && !check(spot, criteria, orders, now);
    }).sort(function (a, b) {
      return a.distance - b.distance || a.price - b.price || b.rating - a.rating;
    }).slice(0, 3);
  }

  global.SSBooking = {
    minutes: minutes, timeAt: timeAt, status: status, holdsSlot: holdsSlot, quote: quote,
    check: check, firstSlot: firstSlot, transition: transition, recommendations: recommendations
  };
})(window);

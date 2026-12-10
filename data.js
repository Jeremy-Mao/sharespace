/* ShareSpace 模拟数据层 —— 全部数据存在浏览器本地，不依赖后端 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'sharespace_course_demo_v1';

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function dateStr(offset) {
    var d = new Date(Date.now() + 8 * 3600000);
    d.setUTCDate(d.getUTCDate() + (offset || 0));
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }

  var WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  function weekOf(dateString) {
    var parts = dateString.split('-');
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return WEEK[d.getDay()];
  }

  // 车位数据。owner='me' 表示当前演示账号拥有的车位
  var SPOTS = [
    {
      id: 's1', name: '阳光花园小区', area: '普通住宅区', type: '地下车库',
      address: '示例地址 · 阳光花园 2 号门', spotNo: 'B2-A012',
      price: 5, rating: 4.9, reviews: 128, distance: 320, duration: '4 分钟',
      size: '标准车位 / 2.4m×5.3m', entry: '地库入口刷车牌自动识别，B2 层 A 区',
      rules: ['仅限小型车，禁止停放货车及危险品车辆', '请勿占用相邻车位', '共享时段内请于 30 分钟内驶离', '车内请勿放置贵重物品'],
      schedule: { days: [1, 2, 3, 4, 5], start: '08:00', end: '20:00' },
      tempSlot: '周六 09:00–18:00 临时空闲',
      mapX: 38, mapY: 44, photo: 0, owner: 'me', status: 'active', occupancy: 0.72,
      tags: ['近地铁', '有监控', '24h 可进入']
    },
    {
      id: 's2', name: '星河国际大厦', area: '商业区周边', type: '地上停车场',
      address: '示例地址 · 星河国际 B1 停车场', spotNo: 'P1-076',
      price: 8, rating: 4.8, reviews: 96, distance: 480, duration: '6 分钟',
      size: '加宽车位 / 2.6m×5.5m', entry: '从建国路辅路右转进入，报车牌号给保安',
      rules: ['工作日 18:00 后开放共享', '入场请出示订单二维码', '禁止过夜停放'],
      schedule: { days: [1, 2, 3, 4, 5], start: '18:00', end: '23:00' },
      tempSlot: '周日全天临时空闲',
      mapX: 66, mapY: 30, photo: 1, owner: 'others', status: 'active', occupancy: 0.85,
      tags: ['商圈', '有充电桩', '免取卡']
    },
    {
      id: 's3', name: '翠湖新村', area: '普通住宅区', type: '地面车位',
      address: '示例地址 · 翠湖新村北区', spotNo: 'C-218',
      price: 4, rating: 4.6, reviews: 74, distance: 560, duration: '8 分钟',
      size: '标准车位 / 2.4m×5.0m', entry: '北区西门进入，右手边第二排',
      rules: ['仅限本小区共享住户车辆', '请保持车位整洁'],
      schedule: { days: [1, 2, 3, 4, 5, 6, 0], start: '07:00', end: '22:00' },
      tempSlot: '',
      mapX: 22, mapY: 68, photo: 2, owner: 'others', status: 'active', occupancy: 0.41,
      tags: ['价格最低', '树荫遮挡']
    },
    {
      id: 's4', name: '中央广场地下车库', area: '核心商圈', type: '地下车库',
      address: '示例地址 · 中央广场 B3', spotNo: 'B3-K009',
      price: 12, rating: 4.7, reviews: 213, distance: 780, duration: '11 分钟',
      size: '大型车位 / 2.7m×5.6m', entry: '王府井大街入口下地库，B3 层 K 区',
      rules: ['高峰时段建议提前预约', '超 15 分钟按半小时计费', '禁止车内留人'],
      schedule: { days: [1, 2, 3, 4, 5, 6, 0], start: '00:00', end: '23:30' },
      tempSlot: '',
      mapX: 80, mapY: 56, photo: 1, owner: 'others', status: 'active', occupancy: 0.93,
      tags: ['核心商圈', '电梯直达', '有充电']
    },
    {
      id: 's5', name: '望江公寓', area: '普通住宅区', type: '地下车库',
      address: '示例地址 · 望江公寓 1 号楼', spotNo: 'B1-055',
      price: 6, rating: 5.0, reviews: 52, distance: 410, duration: '5 分钟',
      size: '标准车位 / 2.5m×5.3m', entry: '公寓南门地库入口，B1 层 C 区',
      rules: ['请按指示灯停放', '共享时段 08:00–19:00'],
      schedule: { days: [1, 2, 3, 4, 5], start: '08:00', end: '19:00' },
      tempSlot: '',
      mapX: 52, mapY: 72, photo: 0, owner: 'me', status: 'active', occupancy: 0.63,
      tags: ['评分最高', '有监控']
    },
    {
      id: 's6', name: '创新科技园', area: '商业区周边', type: '地上停车场',
      address: '示例地址 · 科技园东侧停车场', spotNo: 'T-034',
      price: 7, rating: 4.5, reviews: 88, distance: 1120, duration: '15 分钟',
      size: '标准车位 / 2.4m×5.3m', entry: '科技园东门进入，T 区第 3 排',
      rules: [' weekends 不开放', '入场需登记车牌'],
      schedule: { days: [1, 2, 3, 4, 5], start: '09:00', end: '21:00' },
      tempSlot: '',
      mapX: 16, mapY: 26, photo: 2, owner: 'others', status: 'active', occupancy: 0.55,
      tags: ['科技园', '车位充足']
    },
    {
      id: 's7', name: '锦绣家园', area: '普通住宅区', type: '地面车位',
      address: '示例地址 · 锦绣家园西门', spotNo: 'J-103',
      price: 5, rating: 4.7, reviews: 65, distance: 890, duration: '12 分钟',
      size: '标准车位 / 2.4m×5.2m', entry: '西门进入直行 50 米',
      rules: ['请勿长时间占用', '夜间 22:00 后禁止入场'],
      schedule: { days: [1, 2, 3, 4, 5, 6, 0], start: '08:00', end: '22:00' },
      tempSlot: '',
      mapX: 34, mapY: 84, photo: 2, owner: 'others', status: 'active', occupancy: 0.48,
      tags: ['安静', '树荫遮挡']
    },
    {
      id: 's8', name: '夜莺路临时停车场', area: '夜间共享', type: '临时停车场',
      address: '示例地址 · 夜莺路临时停车场', spotNo: 'N-006',
      price: 3, rating: 4.4, reviews: 39, distance: 690, duration: '9 分钟',
      size: '标准车位 / 2.4m×5.0m', entry: '夜莺路中段，蓝色围挡入口',
      rules: ['仅夜间开放', '22:00 后入场请走侧门'],
      schedule: { days: [1, 2, 3, 4, 5, 6, 0], start: '19:00', end: '23:30' },
      tempSlot: '',
      mapX: 88, mapY: 80, photo: 1, owner: 'me', status: 'active', occupancy: 0.35,
      tags: ['夜间特惠', '价格最低']
    }
  ];

  var ORDERS = [
    { id: 'SS' + dateStr(-1) + '0031', spotId: 's3', date: dateStr(-1), start: '09:00', end: '12:00', hours: 3, amount: 12, status: '已完成', method: '微信支付', plate: '演示·A0001', createdAt: dateStr(-1) },
    { id: 'SS' + dateStr(0) + '0018', spotId: 's1', date: dateStr(0), start: '10:00', end: '12:30', hours: 2.5, amount: 12.5, status: '使用中', method: '支付宝', plate: '演示·A0001', createdAt: dateStr(0) },
    { id: 'SS' + dateStr(1) + '0007', spotId: 's2', date: dateStr(1), start: '18:30', end: '21:00', hours: 2.5, amount: 20, status: '已预约', method: '微信支付', plate: '演示·A0001', createdAt: dateStr(0) },
    { id: 'SS' + dateStr(-3) + '0042', spotId: 's5', date: dateStr(-3), start: '13:00', end: '16:00', hours: 3, amount: 18, status: '已完成', method: '微信支付', plate: '演示·A0001', createdAt: dateStr(-4) },
    { id: 'SS' + dateStr(-6) + '0015', spotId: 's4', date: dateStr(-6), start: '14:00', end: '17:00', hours: 3, amount: 36, status: '已取消', method: '支付宝', plate: '演示·A0001', createdAt: dateStr(-7) }
  ];

  var COMPLAINTS = [
    { id: 'C001', user: '演示用户 1', spot: '星河国际大厦', type: '车位被占用', detail: '预约的 P1-076 被其他车辆停放，请求处理。', time: dateStr(0) + ' 09:12', status: '待处理', level: '高' },
    { id: 'C002', user: '演示用户 2', spot: '翠湖新村', type: '入场困难', detail: '西门道闸无法识别车牌，导致迟到。', time: dateStr(-1) + ' 18:40', status: '待处理', level: '中' },
    { id: 'C003', user: '演示用户 3', spot: '中央广场地下车库', type: '计费争议', detail: '实际停放 2 小时，订单按 3 小时计费。', time: dateStr(-2) + ' 16:05', status: '已处理', level: '中' },
    { id: 'C004', user: '演示用户 4', spot: '锦绣家园', type: '环境卫生', detail: '车位周边有杂物，希望物业清理。', time: dateStr(-3) + ' 11:22', status: '已处理', level: '低' }
  ];

  function seed() {
    return {
      version: 1,
      role: 'driver',
      spots: JSON.parse(JSON.stringify(SPOTS)),
      orders: JSON.parse(JSON.stringify(ORDERS)),
      complaints: JSON.parse(JSON.stringify(COMPLAINTS)),
      messages: [],
      favorites: ['s5'],
      vehicles: [{ plate: '演示·A0001', model: '特斯拉 Model 3', primary: true }],
      withdraws: [],
      searchText: '',
      filter: { key: 'recommend', view: 'map' },
      toast: null
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var s = JSON.parse(raw);
        if (s && s.version === 1 && s.spots && s.orders) return s;
      }
    } catch (e) { /* 本地存储不可用时用默认数据 */ }
    return seed();
  }

  function save(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  global.SSData = {
    STORAGE_KEY: STORAGE_KEY,
    seed: seed,
    load: load,
    save: save,
    dateStr: dateStr,
    weekOf: weekOf,
    WEEK: WEEK,
    pad: pad
  };
})(window);

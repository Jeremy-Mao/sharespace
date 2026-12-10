# ShareSpace 课堂试用版

ShareSpace 是 Agent AI 课程的社区共享停车演示项目，包含停车用户、车位业主和物业管理三个视图。

## GitHub Pages

发布源为仓库的 `main` 分支根目录。站点直接加载 HTML、CSS 和 JavaScript，资源路径相对于 `index.html`，适用于 GitHub Pages 的项目子路径。课堂版本使用样例数据和浏览器本地存储。

[源代码仓库](https://github.com/Jeremy-Mao/sharespace)

## 本地启动

在项目目录启动本地服务，再打开浏览器访问 [ShareSpace](http://127.0.0.1:8765/)。

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

## 试用流程

1. 在停车用户首页打开车位详情，或者用「停车助手」按日期、时段、每小时预算和步行距离查找车位。
2. 选择可用时段并确认模拟支付。同一浏览器内可开两个同地址标签页，试着提交同一车位的重叠时段。
3. 回到首页，切换车位业主与物业管理角色，分别查看订单提醒。物业可在车位审核页通过业主新录入的车位。
4. 切回停车用户，在「我的」中可恢复初始演示数据。

## 数据录入

首版使用合成样例。车位业主可通过「发布」录入名称、地址、编号、照片、价格、步行距离、共享星期及时间。新增车位经演示物业审核后出现在用户首页。「客户提交订单」保留了联系人、手机号、车牌、预约时段和备注字段。

样例集中在 `data.js`。预约校验、计价和推荐使用 `booking.js`。本地记录保存在当前浏览器和站点地址下，刷新后保留。Chrome 和 Edge 支持用 Web Locks 串行处理同源标签页写入。

角色切换用于展示流程。支付、提现、首页样例地图和需求预测使用模拟数据。停车助手使用规则筛选和排序。多人独立账户、跨设备同步和模型接入待后续接入。试用时请使用合成联系方式和车牌。

## 第二阶段 · 上海停车地图

启动上面的本地服务后，打开 [上海停车地图](http://127.0.0.1:8765/shanghai.html)。底图默认定位徐汇区，可以切换到全上海。全城总览只显示商场，相邻图钉会聚合。放大到街区后可以看到小区和其他收录场库，首页的小地图从街区视图开始。错峰共享记录覆盖徐汇区，商场点位覆盖多个行政区。列表支持名称、行政区、临停价、参考点直线距离和指定时段筛选，并可按临停价、月租、距离及最早可模拟预约时间排序。

谷歌地图承载停车图钉。停车场、收费规则和资料来源读取 ShareSpace 目录，列表筛选和模拟预约沿用同一套数据。

### 数据出处与边界

- 场库地址、收费、错峰共享泊位和时段来自 2026-12-09 的上海本地宝清单。38 条原始记录中发布了 14 条可匹配门牌、楼宇或场馆参考点的记录。该清单的签约指引指向「上海停车」。徐汇区政府的早期报道可以验证官方签约入口，报道的历史总数与此快照不同。尚未查到该清单的逐项官方原表或明确开放许可。本项目整理事实字段并保留出处。 [清单](https://sh.bendibao.com/traffic/2026129/310813.shtm) · [徐汇区政府公告](https://www.shanghai.gov.cn/nw17239/20250825/eb3602385d8b4019b037941c1ae7b07a.html)
- 点位坐标按 OpenStreetMap 上海区域公共数据离线匹配，采用 WGS84。坐标是商场、楼宇或停车入口的参考点，精度见各条记录。 [坐标许可](https://www.openstreetmap.org/copyright) · [上海区域数据](https://download.openstreetmap.fr/extracts/asia/china/)
- 时段按北京时间处理，跨午夜时段可匹配到次日凌晨。普通周末的适用规则未从清单确认，筛选保留未知。模拟预约一次选同一个日历日，可选择 24:00 作为结束时间。调休规则覆盖 2026 和 2027 年。 [2026 年放假通知](https://www.gov.cn/gongbao/2025/issue_12406/material/gwygb202532.pdf#page=18) · [2027 年放假通知](https://chinajob.mohrss.gov.cn/h5/c/2026-11-09/635850.shtml)
- 每个场库有一个独立的课堂模拟名额，公开共享泊位数仅为资料当时的配额。模拟预约沿用原有浏览器存储、时段冲突检查和三方消息，不发送订单给真实场库。临停价仅用于模拟计价，页面不提供实时库存、真实支付或月租签约。

### 按目的地搜索与商场参考价

停车用户首页直接嵌入地图。输入「源深体育中心」等目的地后，地图定位并以该点为起点计算直线距离，默认显示 3 公里内的已收录场库。常见地标和已收录场库优先离线匹配，其余地点在点击搜索时交由 Photon 查找，选择结果后再定位。在线服务不可用时仍可搜索本地地标。 [Photon 公开服务说明](https://github.com/komoot/photon#demo-server)

新增的商场及公共停车点位保存在 `catalog/shanghai-malls.js`。逐条显示收费来源与日期，首小时与后续分段价格单独标注，查不到的价格留空。旧报道或报告记录只作历史参考。商场点位用于公开停车查价，没有收录共享预约规则的场库没有模拟预约入口。 [商圈停车收费报告](https://file.smejs.cn/file/group1/M00/00/72/rBIAAWe74HCAM7eHAnI9WBlNGzo496.pdf#page=24)

### 谷歌地图配置

1. 在已启用结算的 Google Cloud 项目中启用 Maps JavaScript API。
2. 创建网站专用的浏览器 Key，API 限制只允许 Maps JavaScript API，网站限制包含 `https://jeremy-mao.github.io/*` 和本地测试地址 `http://127.0.0.1:8765/*`。部署页面与浏览器都可读取此 Key，服务账号和服务器密钥不能用于此处。
3. 创建 JavaScript 地图 ID。将 `map-config.example.json` 复制为已被 Git 忽略的 `google-maps-config.json`，填写 `browserKey` 和 `mapId`。本地开发也可使用 `DEMO_MAP_ID`。
4. GitHub Pages 需要由部署流程生成并发布 `v2/google-maps-config.json`。配置缺失时仅显示停车场列表及预约入口。

[Google Maps JavaScript API 配置说明](https://developers.google.com/maps/documentation/javascript/get-api-key) · [地图 ID 配置](https://developers.google.com/maps/documentation/javascript/advanced-markers/start)

### 导入其他行政区

为新区新增与 `catalog/xuhui.js` 同结构的数据文件，并在两个入口页中于 `parking-catalog.js` 之前加载。每条记录使用含行政区划代码的稳定 ID，保留发布日期和来源链接。价格和泊位数未知时用 `null`，时段分工作日和节假日。坐标独立记录来源、坐标系和位置精度。地图点位使用 WGS84，已有高德 GCJ-02 数据不能直接混入该坐标表。

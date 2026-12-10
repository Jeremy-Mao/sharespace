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

「谷歌街道地图」嵌入徐汇区街道参考，打开时才连接 Google。点击停车场或按目的地搜索后会返回停车价格地图。可以通过 `shanghai.html?view=street` 直接打开街道参考。 [Google 地图嵌入说明](https://support.google.com/maps/answer/7101463?hl=zh-Hans)

### 数据出处与边界

- 场库地址、收费、错峰共享泊位和时段来自 2026-12-09 的上海本地宝清单。38 条原始记录中发布了 14 条可匹配门牌、楼宇或场馆参考点的记录。该清单的签约指引指向「上海停车」。徐汇区政府的早期报道可以验证官方签约入口，报道的历史总数与此快照不同。尚未查到该清单的逐项官方原表或明确开放许可。本项目整理事实字段并保留出处。 [清单](https://sh.bendibao.com/traffic/2026129/310813.shtm) · [徐汇区政府公告](https://www.shanghai.gov.cn/nw17239/20250825/eb3602385d8b4019b037941c1ae7b07a.html)
- 点位坐标按 OpenStreetMap 上海区域公共数据离线匹配，采用 WGS84。GitHub Pages 直接托管上海底图，从同源公开 PBF 提取主要道路、河流及地名，可以用 `tools/build-shanghai-basemap.py` 重新生成。 [坐标及底图许可](https://www.openstreetmap.org/copyright) · [上海区域数据](https://download.openstreetmap.fr/extracts/asia/china/)
- 时段按北京时间处理，跨午夜时段可匹配到次日凌晨。普通周末的适用规则未从清单确认，筛选保留未知。模拟预约一次选同一个日历日，可选择 24:00 作为结束时间。调休规则覆盖 2026 和 2027 年。 [2026 年放假通知](https://www.gov.cn/gongbao/2025/issue_12406/material/gwygb202532.pdf#page=18) · [2027 年放假通知](https://chinajob.mohrss.gov.cn/h5/c/2026-11-09/635850.shtml)
- 每个场库有一个独立的课堂模拟名额，公开共享泊位数仅为资料当时的配额。模拟预约沿用原有浏览器存储、时段冲突检查和三方消息，不发送订单给真实场库。临停价仅用于模拟计价，页面不提供实时库存、真实支付或月租签约。

### 按目的地搜索与商场参考价

停车用户首页直接嵌入地图。输入「源深体育中心」等目的地后，地图定位并以该点为起点计算直线距离，默认显示 3 公里内的已收录场库。常见地标和已收录场库优先离线匹配，其余地点在点击搜索时交由 Photon 查找，选择结果后再定位。在线服务不可用时仍可搜索本地地标。 [Photon 公开服务说明](https://github.com/komoot/photon#demo-server)

新增的商场及公共停车点位保存在 `catalog/shanghai-malls.js`。逐条显示收费来源与日期，首小时与后续分段价格单独标注，查不到的价格留空。旧报道或报告记录只作历史参考。商场点位用于公开停车查价，没有收录共享预约规则的场库没有模拟预约入口。 [商圈停车收费报告](https://file.smejs.cn/file/group1/M00/00/72/rBIAAWe74HCAM7eHAnI9WBlNGzo496.pdf#page=24)

### 高德接入清单

1. 注册并按高德要求认证开放平台开发者，创建 Web 端（JS API）Key。按控制台的白名单规则配置本地开发与部署域名，包括实际使用的 `jeremy-mao.github.io`。
2. 部署符合高德说明的 HTTPS 代理，在服务端配置 JS API 安全密钥；代理地址以 `/_AMapService` 结尾。安全密钥不应进入 HTML、Git 或 Pages。GitHub Pages 本身只托管静态文件。
3. 把 `map-config.example.json` 复制成 Git 已忽略的 `map-config.local.json`，只填写浏览器可用的域名受限 Web Key 和代理地址。用 `shanghai.html?map=amap` 在本地验证。该模式用高德转换 WGS84 坐标。配置缺失时会使用开放底图。
4. 若要补齐未匹配坐标，可另申请高德 Web 服务 API Key，由服务端或本地受控脚本做地理编码。核对返回的城区、门牌和匹配级别后再导入，并核对高德条款是否允许储存和再发布相应结果。

[高德 JS API 准备文档](https://lbs.gaode.com/api/javascript-api-v2/prerequisites) · [安全密钥配置](https://lbs.gaode.com/api/javascript-api-v2/guide/abc/jscode) · [地理编码](https://developer.amap.com/api/javascript-api-v2/guide/services/geocoder)

### 导入其他行政区

为新区新增与 `catalog/xuhui.js` 同结构的数据文件，并在两个入口页中于 `parking-catalog.js` 之前加载。每条记录使用含行政区划代码的稳定 ID，保留发布日期和来源链接。价格和泊位数未知时用 `null`，时段分工作日和节假日。坐标独立记录来源、坐标系和位置精度。OpenStreetMap 底图使用 WGS84，已有高德 GCJ-02 数据不能直接混入该坐标表。

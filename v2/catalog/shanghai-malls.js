/* 公开停车场费用资料，含明确标注的历史参考价和未知价格。 */
(window.SSParkingDistricts ??= []).push(...[
  {
    "schemaVersion": 1,
    "city": "上海市",
    "district": {
      "code": "310115",
      "name": "浦东新区"
    },
    "records": [
      {
        "id": "310115-public-yuanshen",
        "kind": "publicParking",
        "category": "public",
        "name": "源深体育中心停车场",
        "address": "张杨路1458号",
        "hourlyCny": null,
        "rateNote": "临停收费暂未核实。较早的共享车位资料未作为现行价格使用。",
        "source": {
          "name": "上海都市圈 · 站点周边设施",
          "url": "https://jt.dushiquan.net/shanghai/station_546/zb/16.html"
        }
      },
      {
        "id": "310115-public-centurylink",
        "kind": "publicParking",
        "category": "mall",
        "name": "世纪汇广场停车场",
        "address": "世纪大道1192号",
        "hourlyCny": 15,
        "rateNote": "商场报道所载历史参考价，当前收费待核实。",
        "source": {
          "name": "Shanghai WOW! · 商场停车报道",
          "url": "https://www.sohu.com/a/640607992_391486",
          "published": "2023 年报道"
        },
        "aliases": [
          "世纪汇",
          "世纪汇广场"
        ]
      },
      {
        "id": "310115-public-yaohan",
        "kind": "publicParking",
        "category": "mall",
        "name": "上海第一八佰伴停车场",
        "address": "张杨路501号",
        "hourlyCny": 10,
        "rateNote": "报告所载历史参考价，实际收费以现场为准。",
        "source": {
          "name": "《江苏省重点区域停车综合治理工作指南》",
          "url": "https://file.smejs.cn/file/group1/M00/00/72/rBIAAWe74HCAM7eHAnI9WBlNGzo496.pdf#page=24",
          "published": "报告未注明采价日"
        },
        "aliases": [
          "第一八佰伴",
          "八佰伴"
        ]
      },
      {
        "id": "310115-public-lmall",
        "kind": "publicParking",
        "category": "mall",
        "name": "陆家嘴中心 L+Mall 停车场",
        "address": "浦东南路899号",
        "hourlyCny": null,
        "rateNote": "已收录商场位置，临停收费待现场核实。",
        "source": {
          "name": "OpenStreetMap · 商场位置",
          "url": "https://www.openstreetmap.org/way/957455555"
        },
        "aliases": [
          "陆家嘴中心",
          "L+Mall"
        ]
      },
      {
        "id": "310115-public-lcm",
        "kind": "publicParking",
        "category": "mall",
        "name": "LCM置汇旭辉广场停车场",
        "address": "张杨路2389弄",
        "hourlyCny": 10,
        "rateNote": "商场内百丽宫影城公开页面标注的临停参考价，现价以现场公示为准。",
        "source": {
          "name": "百丽宫影城 · LCM 店停车说明",
          "url": "https://h5.imanm.com/openmovie/cinamermoviedetails/25970/178812"
        },
        "aliases": [
          "置汇旭辉广场",
          "LCM"
        ]
      },
      {
        "id": "310115-public-lujiazui-plaza",
        "kind": "publicParking",
        "category": "public",
        "name": "陆家嘴商务广场地下停车场",
        "address": "世纪大道1600号",
        "hourlyCny": null,
        "rateNote": "已核对地下停车场入口点，临停收费待核实。",
        "source": {
          "name": "OpenStreetMap · 停车入口",
          "url": "https://www.openstreetmap.org/node/5984254385"
        }
      },
      {
        "id": "310115-public-ifc",
        "kind": "publicParking",
        "category": "mall",
        "name": "上海国金中心商场停车场",
        "address": "世纪大道8号",
        "hourlyCny": null,
        "firstHourCny": 16,
        "rateNote": "首小时 16 元，之后每半小时 8 元。超过 8 小时且不超过 24 小时按 8 小时计。为 2025 年公开参考，现价以现场公示为准。",
        "source": {
          "name": "必屋客 · 国金中心停车缴费说明",
          "url": "https://www.biwuke.com/35/zixuninfo/74.html",
          "published": "2025-09-02"
        },
        "aliases": [
          "上海国金中心",
          "国金中心",
          "IFC"
        ]
      },
      {
        "id": "310115-public-superbrand",
        "kind": "publicParking",
        "category": "mall",
        "name": "正大广场停车场",
        "address": "陆家嘴西路168号",
        "hourlyCny": 10,
        "rateNote": "报告所载历史参考价，实际收费以现场为准。",
        "source": {
          "name": "《江苏省重点区域停车综合治理工作指南》",
          "url": "https://file.smejs.cn/file/group1/M00/00/72/rBIAAWe74HCAM7eHAnI9WBlNGzo496.pdf#page=24",
          "published": "报告未注明采价日"
        },
        "aliases": [
          "正大广场"
        ]
      },
      {
        "id": "310115-public-qiantan",
        "kind": "publicParking",
        "category": "mall",
        "name": "前滩太古里停车场",
        "address": "东育路500号",
        "hourlyCny": 12,
        "rateNote": "2023 年报道的临停参考价，现价以现场公示为准。",
        "source": {
          "name": "City News Service · 上海商场停车指南",
          "url": "https://www.citynewsservice.cn/articles/cns/shanghai-living/where-to-find-free-and-discounted-parking-in-shanghai-gno58gom",
          "published": "2023-03-09"
        },
        "aliases": [
          "前滩太古里"
        ]
      },
      {
        "id": "310115-public-fuhui",
        "kind": "publicParking",
        "category": "mall",
        "name": "富荟广场停车场",
        "address": "樱花路80弄",
        "hourlyCny": 6,
        "rateNote": "商场内影院公开页面标注的临停参考价，现价以现场公示为准。",
        "source": {
          "name": "东方福利网 · 明星时代影城上海富荟店",
          "url": "https://m.dongfangfuli.com/cinema/detail/9289?city=145"
        },
        "aliases": [
          "富荟",
          "富荟广场"
        ]
      }
    ]
  },
  {
    "schemaVersion": 1,
    "city": "上海市",
    "district": {
      "code": "310106",
      "name": "静安区"
    },
    "records": [
      {
        "id": "310106-public-plaza66",
        "kind": "publicParking",
        "category": "mall",
        "name": "上海恒隆广场停车场",
        "address": "南京西路1266号",
        "hourlyCny": 20,
        "rateNote": "报告所载历史参考价，实际收费以现场为准。",
        "source": {
          "name": "《江苏省重点区域停车综合治理工作指南》",
          "url": "https://file.smejs.cn/file/group1/M00/00/72/rBIAAWe74HCAM7eHAnI9WBlNGzo496.pdf#page=24",
          "published": "报告未注明采价日"
        },
        "aliases": [
          "上海恒隆广场",
          "恒隆广场",
          "Plaza 66"
        ]
      },
      {
        "id": "310106-public-hkri-taikoo-hui",
        "kind": "publicParking",
        "category": "mall",
        "name": "兴业太古汇停车场",
        "address": "南京西路789号",
        "hourlyCny": 16,
        "rateNote": "2023 年报道的临停参考价，报道所载每日最多按 8 小时计费。现价以现场公示为准。",
        "source": {
          "name": "City News Service · 上海商场停车指南",
          "url": "https://www.citynewsservice.cn/articles/cns/shanghai-living/where-to-find-free-and-discounted-parking-in-shanghai-gno58gom",
          "published": "2023-03-09"
        },
        "aliases": [
          "兴业太古汇",
          "HKRI Taikoo Hui"
        ]
      },
      {
        "id": "310106-public-kerry-centre",
        "kind": "publicParking",
        "category": "mall",
        "name": "静安嘉里中心停车场",
        "address": "南京西路1515号",
        "hourlyCny": 15,
        "rateNote": "公开停车资料所列参考价，其他资料曾列不同价格，现价以现场公示为准。",
        "source": {
          "name": "太平洋汽车 · 静安停车参考",
          "url": "https://www.pcauto.com.cn/ask/3528951.html"
        },
        "aliases": [
          "静安嘉里中心",
          "嘉里中心"
        ]
      }
    ]
  },
  {
    "schemaVersion": 1,
    "city": "上海市",
    "district": {
      "code": "310104",
      "name": "徐汇区"
    },
    "records": [
      {
        "id": "310104-public-gateway",
        "kind": "publicParking",
        "category": "mall",
        "name": "港汇恒隆广场停车场",
        "address": "虹桥路1号",
        "hourlyCny": 20,
        "rateNote": "报告所载历史参考价，实际收费以现场为准。",
        "source": {
          "name": "《江苏省重点区域停车综合治理工作指南》",
          "url": "https://file.smejs.cn/file/group1/M00/00/72/rBIAAWe74HCAM7eHAnI9WBlNGzo496.pdf#page=24",
          "published": "报告未注明采价日"
        },
        "aliases": [
          "港汇恒隆广场",
          "港汇恒隆"
        ]
      },
      {
        "id": "310104-public-metrocity",
        "kind": "publicParking",
        "category": "mall",
        "name": "美罗城停车场",
        "address": "肇嘉浜路1111号",
        "hourlyCny": null,
        "firstHourCny": 15,
        "rateNote": "报告所载首小时 15 元，后续 7 元/小时为历史记录。其他公开报道的后续费率不同，请现场确认。",
        "source": {
          "name": "《江苏省重点区域停车综合治理工作指南》",
          "url": "https://file.smejs.cn/file/group1/M00/00/72/rBIAAWe74HCAM7eHAnI9WBlNGzo496.pdf#page=24",
          "published": "报告未注明采价日"
        },
        "aliases": [
          "美罗城"
        ]
      },
      {
        "id": "310104-public-one-itc",
        "kind": "publicParking",
        "category": "mall",
        "name": "One ITC 停车场",
        "address": "华山路1901号",
        "hourlyCny": null,
        "firstHourCny": 15,
        "rateNote": "报告所载首小时 15 元，之后每半小时 7 元。现价以现场为准。",
        "source": {
          "name": "《江苏省重点区域停车综合治理工作指南》",
          "url": "https://file.smejs.cn/file/group1/M00/00/72/rBIAAWe74HCAM7eHAnI9WBlNGzo496.pdf#page=24",
          "published": "报告未注明采价日"
        },
        "aliases": [
          "One ITC"
        ]
      },
      {
        "id": "310104-public-caohejing-incity",
        "kind": "publicParking",
        "category": "mall",
        "name": "漕河泾印象城停车场",
        "address": "古美路1520号",
        "hourlyCny": 7,
        "rateNote": "2023 年报道的临停参考价，报道所载每日最多按 8 小时计费。现价以现场公示为准。",
        "source": {
          "name": "City News Service · 上海商场停车指南",
          "url": "https://www.citynewsservice.cn/articles/cns/shanghai-living/where-to-find-free-and-discounted-parking-in-shanghai-gno58gom",
          "published": "2023-03-09"
        },
        "aliases": [
          "漕河泾印象城"
        ]
      }
    ]
  },
  {
    "schemaVersion": 1,
    "city": "上海市",
    "district": {
      "code": "310105",
      "name": "长宁区"
    },
    "records": [
      {
        "id": "310105-public-cloudnine",
        "kind": "publicParking",
        "category": "mall",
        "name": "中山公园龙之梦购物中心停车场",
        "address": "长宁路1018号",
        "hourlyCny": null,
        "rateNote": "已核对商场位置，临停收费暂未核实。",
        "source": {
          "name": "OpenStreetMap · 商场位置",
          "url": "https://www.openstreetmap.org/way/45711546"
        },
        "aliases": [
          "龙之梦",
          "中山公园龙之梦"
        ]
      }
    ]
  },
  {
    "schemaVersion": 1,
    "city": "上海市",
    "district": {
      "code": "310107",
      "name": "普陀区"
    },
    "records": [
      {
        "id": "310107-public-global-harbor",
        "kind": "publicParking",
        "category": "mall",
        "name": "上海环球港停车场",
        "address": "中山北路3300号",
        "hourlyCny": 15,
        "rateNote": "2023 年行业媒体所载历史参考价，现价以现场为准。",
        "source": {
          "name": "赢商网 · 上海商场停车收费报道",
          "url": "https://m.winshang.com/news714259.html",
          "published": "2023 年报道"
        },
        "aliases": [
          "环球港",
          "上海环球港"
        ]
      },
      {
        "id": "310107-public-changfeng-joy-city",
        "kind": "publicParking",
        "category": "mall",
        "name": "长风大悦城停车场",
        "address": "大渡河路196号",
        "hourlyCny": 10,
        "rateNote": "2023 年报道的临停参考价，现价以现场公示为准。",
        "source": {
          "name": "City News Service · 上海商场停车指南",
          "url": "https://www.citynewsservice.cn/articles/cns/shanghai-living/where-to-find-free-and-discounted-parking-in-shanghai-gno58gom",
          "published": "2023-03-09"
        },
        "aliases": [
          "长风大悦城"
        ]
      }
    ]
  },
  {
    "schemaVersion": 1,
    "city": "上海市",
    "district": {
      "code": "310109",
      "name": "虹口区"
    },
    "records": [
      {
        "id": "310109-public-north-bund-raffles",
        "kind": "publicParking",
        "category": "mall",
        "name": "北外滩来福士停车场",
        "address": "东大名路999号",
        "hourlyCny": 15,
        "rateNote": "2023 年报道的临停参考价，现价以现场公示为准。",
        "source": {
          "name": "赢商网 · 上海商场停车费调查",
          "url": "https://m.winshang.com/news714259.html",
          "published": "2023-06-28"
        },
        "aliases": [
          "北外滩来福士",
          "北外滩来福士广场"
        ]
      }
    ]
  },
  {
    "schemaVersion": 1,
    "city": "上海市",
    "district": {
      "code": "310110",
      "name": "杨浦区"
    },
    "records": [
      {
        "id": "310110-public-hopson-one",
        "kind": "publicParking",
        "category": "mall",
        "name": "五角场合生汇停车场",
        "address": "黄兴路2218号",
        "hourlyCny": 12,
        "rateNote": "2024 年公开资料记录 12 元/小时，不满 30 分钟 6 元。现价以现场公示为准。",
        "source": {
          "name": "必屋客 · 五角场合生汇停车收费标准",
          "url": "https://www.biwuke.com/jwdyh/kefu.html",
          "published": "2024-03-22"
        },
        "aliases": [
          "上海合生汇",
          "合生汇",
          "五角场合生汇"
        ]
      }
    ]
  },
  {
    "schemaVersion": 1,
    "city": "上海市",
    "district": {
      "code": "310101",
      "name": "黄浦区"
    },
    "records": [
      {
        "id": "310101-public-bfc",
        "kind": "publicParking",
        "category": "mall",
        "name": "BFC外滩金融中心停车场",
        "address": "中山东二路600号",
        "hourlyCny": 15,
        "rateNote": "2023 年报道的临停参考价，现价以现场公示为准。",
        "source": {
          "name": "City News Service · 上海商场停车指南",
          "url": "https://www.citynewsservice.cn/articles/cns/shanghai-living/where-to-find-free-and-discounted-parking-in-shanghai-gno58gom",
          "published": "2023-03-09"
        },
        "aliases": [
          "BFC",
          "外滩金融中心"
        ]
      }
    ]
  }
]);

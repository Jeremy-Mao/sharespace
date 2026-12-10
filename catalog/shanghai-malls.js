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
        "followingHourCny": 16,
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
      },
      {
        "id": "310115-public-changtai-plaza",
        "kind": "publicParking",
        "category": "mall",
        "name": "长泰广场停车场",
        "address": "金科路2889弄",
        "hourlyCny": 5,
        "rateNote": "到访记录所列商业停车参考价，实收以现场公示为准。",
        "source": {
          "name": "去哪儿 · 长泰广场到访记录",
          "url": "https://travelnews.qunar.com/ugc/shanghai-changtai-plaza-1hour-parking",
          "published": "2026-02-08"
        },
        "aliases": [
          "长泰广场",
          "张江长泰广场"
        ]
      },
      {
        "id": "310115-public-jinqiao-international",
        "kind": "publicParking",
        "category": "mall",
        "name": "金桥国际商业广场停车场",
        "address": "张杨路3611号",
        "hourlyCny": null,
        "rateNote": "公开资料可核实B1至B2停车库，临停收费口径未能核实。",
        "source": {
          "name": "上海本地宝 · 金桥国际停车库",
          "url": "https://sh.bendibao.com/wangdian/dian/4883838.shtm"
        },
        "aliases": [
          "金桥国际商业广场",
          "金桥国际"
        ]
      },
      {
        "id": "310115-public-zhoupu-wanda",
        "kind": "publicParking",
        "category": "mall",
        "name": "周浦万达广场停车场",
        "address": "年家浜路437号",
        "hourlyCny": null,
        "rateNote": "已核对商场与停车信息，当前临停收费未核实。",
        "source": {
          "name": "去哪儿 · 周浦万达商场资料",
          "url": "https://touch.travel.qunar.com/poi/3538038"
        },
        "aliases": [
          "周浦万达广场",
          "周浦万达"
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
      },
      {
        "id": "310106-public-crystal-galleria",
        "kind": "publicParking",
        "category": "mall",
        "name": "晶品购物中心停车场",
        "address": "愚园路68号",
        "hourlyCny": 15,
        "rateNote": "2023 年参考价，每日最高120元，实际收费以现场为准。",
        "source": {
          "name": "City News Service · 上海商场停车指南",
          "url": "https://www.citynewsservice.cn/articles/cns/shanghai-living/where-to-find-free-and-discounted-parking-in-shanghai-gno58gom",
          "published": "2023-03-09"
        },
        "aliases": [
          "晶品购物中心",
          "晶品"
        ]
      },
      {
        "id": "310106-public-daning-plaza",
        "kind": "publicParking",
        "category": "mall",
        "name": "大宁国际商业广场停车场",
        "address": "共和新路1878–2008号",
        "hourlyCny": 15,
        "rateNote": "招募说明书记录截至2025年第四季度的公开参考价，实收以现场公示为准。",
        "source": {
          "name": "光大安石商业不动产基金 · 招募说明书表62",
          "url": "https://pdf.dfcfw.com/pdf/H2_AN202602061819799778_1.pdf#page=159",
          "published": "2026-02 披露"
        },
        "aliases": [
          "大宁国际商业广场",
          "大宁国际"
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
        "followingHourCny": 14,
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
      },
      {
        "id": "310104-public-iapm",
        "kind": "publicParking",
        "category": "mall",
        "name": "环贸iapm商场停车场",
        "address": "淮海中路999号",
        "hourlyCny": null,
        "firstHourCny": 15,
        "followingHourCny": 20,
        "rateNote": "2023 年参考计费为首小时15元，之后每半小时10元，8至24小时按155元计。实际收费以现场为准。",
        "source": {
          "name": "City News Service · 上海商场停车指南",
          "url": "https://www.citynewsservice.cn/articles/cns/shanghai-living/where-to-find-free-and-discounted-parking-in-shanghai-gno58gom",
          "published": "2023-03-09"
        },
        "aliases": [
          "环贸iapm商场",
          "环贸",
          "iapm"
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
      },
      {
        "id": "310105-public-archwalk",
        "kind": "publicParking",
        "category": "mall",
        "name": "金虹桥商场停车场",
        "address": "茅台路179号",
        "hourlyCny": 10,
        "rateNote": "历史参考价，实收以现场公示为准。",
        "source": {
          "name": "City News Service · 上海商场停车指南",
          "url": "https://www.citynewsservice.cn/articles/cns/shanghai-living/where-to-find-free-and-discounted-parking-in-shanghai-gno58gom",
          "published": "2023-03-09"
        },
        "aliases": [
          "金虹桥商场",
          "金虹桥",
          "Archwalk"
        ]
      },
      {
        "id": "310105-public-parkson-newcore",
        "kind": "publicParking",
        "category": "mall",
        "name": "百盛优客城市广场停车场",
        "address": "天山路789–889号",
        "hourlyCny": 7,
        "rateNote": "2023 年参考价，每日最高56元，实际收费以现场为准。",
        "source": {
          "name": "City News Service · 上海商场停车指南",
          "url": "https://www.citynewsservice.cn/articles/cns/shanghai-living/where-to-find-free-and-discounted-parking-in-shanghai-gno58gom",
          "published": "2023-03-09"
        },
        "aliases": [
          "百盛优客城市广场",
          "百盛优客"
        ]
      },
      {
        "id": "310105-public-changning-raffles",
        "kind": "publicParking",
        "category": "mall",
        "name": "长宁来福士广场停车场",
        "address": "长宁路1139号",
        "hourlyCny": 12,
        "rateNote": "2025 年停车资料列出的普通车位时租参考，优惠期限及现价以现场为准。",
        "source": {
          "name": "必屋客 · 长宁来福士停车资料",
          "url": "https://www.biwuke.com/042/kefu.html",
          "published": "2025-08-22"
        },
        "aliases": [
          "长宁来福士广场",
          "长宁来福士"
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
      },
      {
        "id": "310101-public-k11",
        "kind": "publicParking",
        "category": "mall",
        "name": "上海K11购物艺术中心停车场",
        "address": "淮海中路300号",
        "hourlyCny": 15,
        "rateNote": "历史参考价，实收以现场公示为准。",
        "source": {
          "name": "赢商网 · 上海商场停车费调查",
          "url": "https://m.winshang.com/news714259.html",
          "published": "2023-06-28"
        },
        "aliases": [
          "上海K11购物艺术中心",
          "上海K11",
          "K11"
        ]
      },
      {
        "id": "310101-public-peoples-square-raffles",
        "kind": "publicParking",
        "category": "mall",
        "name": "人民广场来福士停车场",
        "address": "西藏中路268号",
        "hourlyCny": 20,
        "rateNote": "报道所载历史价，单日最多按8小时计费。现价以现场公示为准。",
        "source": {
          "name": "City News Service · 上海商场停车指南",
          "url": "https://www.citynewsservice.cn/articles/cns/shanghai-living/where-to-find-free-and-discounted-parking-in-shanghai-gno58gom",
          "published": "2023-03-09"
        },
        "aliases": [
          "人民广场来福士",
          "人民广场来福士广场",
          "来福士人民广场店"
        ]
      },
      {
        "id": "310101-public-sml-center",
        "kind": "publicParking",
        "category": "mall",
        "name": "打浦桥日月光中心停车场",
        "address": "徐家汇路618号",
        "hourlyCny": 15,
        "rateNote": "历史参考价，实收以现场公示为准。",
        "source": {
          "name": "City News Service · 上海商场停车指南",
          "url": "https://www.citynewsservice.cn/articles/cns/shanghai-living/where-to-find-free-and-discounted-parking-in-shanghai-gno58gom",
          "published": "2023-03-09"
        },
        "aliases": [
          "打浦桥日月光中心",
          "日月光中心",
          "打浦桥日月光"
        ]
      },
      {
        "id": "310101-public-xintiandi-style",
        "kind": "publicParking",
        "category": "mall",
        "name": "新天地时尚停车场",
        "address": "马当路245号",
        "hourlyCny": 20,
        "rateNote": "2023 年指南列出新天地商圈停车参考价并包含新天地时尚。当前细则以对应车库为准。",
        "source": {
          "name": "City News Service · 上海商场停车指南",
          "url": "https://www.citynewsservice.cn/articles/cns/shanghai-living/where-to-find-free-and-discounted-parking-in-shanghai-gno58gom",
          "published": "2023-03-09"
        },
        "aliases": [
          "新天地时尚",
          "新天地时尚购物中心"
        ]
      }
    ]
  },
  {
    "schemaVersion": 1,
    "city": "上海市",
    "district": {
      "code": "310112",
      "name": "闵行区"
    },
    "records": [
      {
        "id": "310112-public-bailian-nanfang",
        "kind": "publicParking",
        "category": "mall",
        "name": "百联南方购物中心停车场",
        "address": "沪闵路7388号",
        "hourlyCny": 8,
        "rateNote": "清单记录15分钟内离场免费，日封顶64元。实收以现场公示为准。",
        "source": {
          "name": "上海本地宝 · 闵行商场停车收费清单",
          "url": "https://sh.bendibao.com/youhui/2026825/308692.shtm",
          "published": "2026-08-25"
        },
        "aliases": [
          "百联南方购物中心",
          "百联南方"
        ]
      },
      {
        "id": "310112-public-qibao-link",
        "kind": "publicParking",
        "category": "mall",
        "name": "七宝领展广场停车场",
        "address": "漕宝路3366号",
        "hourlyCny": 8,
        "rateNote": "清单记录15分钟内离场免费，日封顶64元。实收以现场公示为准。",
        "source": {
          "name": "上海本地宝 · 闵行商场停车收费清单",
          "url": "https://sh.bendibao.com/youhui/2026825/308692.shtm",
          "published": "2026-08-25"
        },
        "aliases": [
          "七宝领展广场",
          "七宝领展"
        ]
      },
      {
        "id": "310112-public-shanghai-mixc",
        "kind": "publicParking",
        "category": "mall",
        "name": "上海万象城停车场",
        "address": "吴中路1599号",
        "hourlyCny": 8,
        "rateNote": "清单记录15分钟内离场免费，首小时后每半小时4元，24小时内最高64元。实收以现场公示为准。",
        "source": {
          "name": "上海本地宝 · 闵行商场停车收费清单",
          "url": "https://sh.bendibao.com/youhui/2026825/308692.shtm",
          "published": "2026-08-25"
        },
        "aliases": [
          "上海万象城",
          "万象城",
          "MixC"
        ]
      },
      {
        "id": "310112-public-maqiao-wanda",
        "kind": "publicParking",
        "category": "mall",
        "name": "上海马桥万达广场停车场",
        "address": "富岩路121号",
        "hourlyCny": 6,
        "rateNote": "清单记录30分钟内离场免费，之后按半小时阶梯计费，单日最高48元。实收以现场公示为准。",
        "source": {
          "name": "上海本地宝 · 闵行商场停车收费清单",
          "url": "https://sh.bendibao.com/youhui/2026825/308692.shtm",
          "published": "2026-08-25"
        },
        "aliases": [
          "上海马桥万达广场",
          "马桥万达"
        ]
      }
    ]
  },
  {
    "schemaVersion": 1,
    "city": "上海市",
    "district": {
      "code": "310114",
      "name": "嘉定区"
    },
    "records": [
      {
        "id": "310114-public-nanxiang-incity",
        "kind": "publicParking",
        "category": "mall",
        "name": "南翔印象城MEGA停车场",
        "address": "陈翔公路2299号",
        "hourlyCny": null,
        "rateNote": "运营方资料可核实停车设施。公开收费说法不一致，实收以现场为准。",
        "source": {
          "name": "印力 · 可持续发展白皮书",
          "url": "https://www.scpgroup.com.cn/uploads/2023-04-22/vckdlbWurNnh06zwc5CODwYivwJZGxPq3.pdf#page=47",
          "published": "2023"
        },
        "aliases": [
          "南翔印象城MEGA",
          "南翔印象城"
        ]
      }
    ]
  },
  {
    "schemaVersion": 1,
    "city": "上海市",
    "district": {
      "code": "310118",
      "name": "青浦区"
    },
    "records": [
      {
        "id": "310118-public-sky-vanke",
        "kind": "publicParking",
        "category": "mall",
        "name": "天空万科广场停车场",
        "address": "崧泽大道2229弄66号",
        "hourlyCny": 7,
        "rateNote": "历史参考价，实收以现场公示为准。",
        "source": {
          "name": "赢商网 · 上海商场停车费调查",
          "url": "https://m.winshang.com/news714259.html",
          "published": "2023-06-28"
        },
        "aliases": [
          "天空万科广场",
          "上海天空万科广场",
          "天空万科"
        ]
      },
      {
        "id": "310118-public-panlong-tiandi",
        "kind": "publicParking",
        "category": "mall",
        "name": "蟠龙天地停车场",
        "address": "蟠鼎路123弄8号",
        "hourlyCny": 8,
        "rateNote": "青浦区停车指南列有P1、P2、P3和P5，24小时内最高64元。实收以现场公示为准。",
        "source": {
          "name": "青浦区建管委 · 青浦停车指南",
          "url": "https://www.shqp.gov.cn/cons/ywdt/20260430/1370504.html",
          "published": "2026-04-24"
        },
        "aliases": [
          "蟠龙天地",
          "蟠龙新天地"
        ]
      }
    ]
  }
]);

/*
 * Ideology profiles: short analysis + associated people/groups and their deeds.
 * Added for this project; facts are kept brief and neutral. This is a reference
 * aid, not an exhaustive or authoritative classification.
 */
(function () {
  'use strict';

  const F = {
    kropotkin: {
      name: '彼得·克鲁泡特金',
      role: '俄国地理学家、无政府主义理论家',
      desc: '代表作《互助论》，主张以自愿合作与公社联合取代国家与私有制；曾因革命活动多次入狱，晚年流亡英国。'
    },
    goldman: {
      name: '埃玛·戈尔德曼',
      role: '俄裔美国无政府主义者、女权活动家',
      desc: '主张无政府共产主义、言论自由与生育自主；曾因反战和激进活动被美国驱逐出境，后参与西班牙革命。'
    },
    trotsky: {
      name: '列夫·托洛茨基',
      role: '俄国革命家、红军缔造者之一',
      desc: '十月革命领导人之一，后与斯大林决裂并流亡海外，创立第四国际；1940 年在墨西哥遇刺。'
    },
    marx: {
      name: '卡尔·马克思',
      role: '德国哲学家、政治经济学家',
      desc: '与恩格斯合著《共产党宣言》，撰写《资本论》，创立历史唯物主义与政治经济学批判。'
    },
    deleon: {
      name: '丹尼尔·德莱昂',
      role: '美国社会主义理论家',
      desc: '社会主义工党领袖，主张产业工会夺取生产资料，其思想被称为“德莱昂主义”。'
    },
    lenin: {
      name: '弗拉基米尔·列宁',
      role: '俄国布尔什维克党创始人',
      desc: '领导 1917 年十月革命，建立苏维埃政权，推行新经济政策；1924 年逝世。'
    },
    stalin: {
      name: '约瑟夫·斯大林',
      role: '苏联领导人（1924–1953）',
      desc: '苏联领导人（1924–1953）。提出“一国建成社会主义”，主导重工业优先的五年计划、农业集体化和高度集中的计划经济；领导苏联进行卫国战争，战后使苏联成为超级大国。执政期间也进行了大清洗、强制集体化和政治镇压。'
    },
    mao: {
      name: '毛泽东',
      role: '中国共产党和中华人民共和国主要缔造者',
      desc: '中国共产党和中华人民共和国主要缔造者。提出新民主主义革命、农村包围城市、人民战争和“继续革命”等理论，领导中国革命取得胜利并建立中华人民共和国；执政期间发动大跃进、人民公社化与文化大革命等运动，1976 年逝世。'
    },
    muntzer: {
      name: '托马斯·闵采尔',
      role: '16 世纪德国宗教改革激进教士',
      desc: '领导农民起义，主张财产公有与信徒平等；1525 年起义失败后被处死。'
    },
    louisBlanc: {
      name: '路易·勃朗',
      role: '法国社会主义者、1848 年革命政府成员',
      desc: '主张由国家组织“社会工场”保障劳动权，是早期国家社会主义的代表人物。'
    },
    gaddafi: {
      name: '穆阿迈尔·卡扎菲',
      role: '利比亚长期领导人（1969–2011）',
      desc: '提出“第三国际理论”，融合伊斯兰教、民族主义与社会主义；2011 年内战中被杀。'
    },
    gutierrez: {
      name: '古斯塔沃·古铁雷斯',
      role: '秘鲁神学家、“解放神学”之父',
      desc: '主张基督教信仰应与穷人解放和社会正义结合，影响拉丁美洲的教会与社会运动。'
    },
    sanders: {
      name: '伯尼·桑德斯',
      role: '美国联邦参议员、民主社会主义者',
      desc: '主张全民医保、免费公立大学、提高最低工资与富人税，两次竞选美国总统。'
    },
    luxemburg: {
      name: '罗莎·卢森堡',
      role: '波兰裔德国革命社会主义者',
      desc: '德国共产党创始人之一，主张群众革命与民主社会主义；1919 年被杀害。'
    },
    chomsky: {
      name: '诺姆·乔姆斯基',
      role: '美国语言学家、政治评论家',
      desc: '自称自由意志社会主义者、无政府工团主义者，长期批评美国外交与媒体权力。'
    },
    cntfai: {
      name: '西班牙全国劳工联盟（CNT-FAI）',
      role: '西班牙无政府工团主义工会与联合会',
      desc: '1936 年西班牙内战期间组织工人自治、农业集体化与工厂管理，是无政府工团主义最重要的实践之一。'
    },
    chavez: {
      name: '乌戈·查韦斯',
      role: '委内瑞拉总统（1999–2013）',
      desc: '推行“玻利瓦尔革命”，扩大社会福利与石油国有化，以反精英、反美姿态著称。'
    },
    chestertonBelloc: {
      name: 'G.K. 切斯特顿与希拉里·贝洛克',
      role: '英国作家、思想家',
      desc: '共同倡导分产主义，主张财产广泛分散于家庭和小业主，反对大资本与国家集权。'
    },
    belloc: {
      name: '希拉里·贝洛克',
      role: '英国作家、历史学家',
      desc: '分产主义的主要倡导者之一，与切斯特顿一起主张以小财产和合作社为基础的社会秩序，并带有天主教社会思想色彩。'
    },
    fdr: {
      name: '富兰克林·罗斯福',
      role: '美国第 32 任总统（1933–1945）',
      desc: '推行新政，建立社会保障与劳工权利，领导美国参加二战。'
    },
    adenauer: {
      name: '康拉德·阿登纳',
      role: '西德首任总理（1949–1963）',
      desc: '基督教民主联盟创始人之一，推动社会市场经济、西德重建与欧洲一体化。'
    },
    swedenSap: {
      name: '瑞典社会民主党（SAP）',
      role: '瑞典主要中左政党',
      desc: '20 世纪长期执政，建设高福利、高税收与劳资协商的“北欧模式”。'
    },
    teddy: {
      name: '西奥多·罗斯福',
      role: '美国第 26 任总统（1901–1909）',
      desc: '进步时代改革者，推动反垄断、食品药品监管与自然资源保护。'
    },
    proudhon: {
      name: '皮埃尔-约瑟夫·蒲鲁东',
      role: '法国哲学家、无政府主义先驱',
      desc: '著《什么是所有权》，主张互助银行、自由契约与无国家联邦。'
    },
    hitler: {
      name: '阿道夫·希特勒',
      role: '纳粹德国元首（1933–1945）',
      desc: '德国法西斯主义领袖，发动第二次世界大战，主导对犹太人的大屠杀。'
    },
    naziGermany: {
      name: '纳粹德国（1933–1945）',
      role: '法西斯政权',
      desc: '一党独裁、种族主义与国家统制经济相结合的政权，发动侵略战争并实施种族灭绝。'
    },
    oceania: {
      name: '大洋国（《一九八四》虚构国家）',
      role: '乔治·奥威尔小说中的极权世界',
      desc: '由“党”和“老大哥”统治，对社会实行全面监控、思想审查与永久战争，是虚构的全球极权主义形象。'
    },
    scott: {
      name: '霍华德·斯科特',
      role: '美国工程师、技术统治运动发起人',
      desc: '1930 年代领导“技术统治运动”，主张由工程师和技术专家按能源与效率管理经济。'
    },
    macron: {
      name: '埃马纽埃尔·马克龙',
      role: '法国总统（2017–）',
      desc: '创立“共和国前进”运动，以中间派、亲欧洲和市场改革姿态著称，推动劳动法与养老金改革。'
    },
    mill: {
      name: '约翰·斯图亚特·密尔',
      role: '英国哲学家、经济学家',
      desc: '著《论自由》《论代议制政府》，系统阐述个人自由、功利主义与代议民主。'
    },
    tolstoy: {
      name: '列夫·托尔斯泰',
      role: '俄国作家',
      desc: '《战争与和平》《安娜·卡列尼娜》作者；晚年发展基督教无政府主义思想，反对国家暴力与私有财产。'
    },
    trump: {
      name: '唐纳德·特朗普',
      role: '美国第 45、47 任总统',
      desc: '以“美国优先”为口号，主张关税、移民限制与民粹动员，2016 年当选。'
    },
    cameron: {
      name: '戴维·卡梅伦',
      role: '英国首相（2010–2016）',
      desc: '保守党领袖，推行紧缩与福利改革，主导 2016 年脱欧公投。'
    },
    maistre: {
      name: '约瑟夫·德·迈斯特',
      role: '法国反革命思想家',
      desc: '批判法国大革命，主张恢复王权、天主教权威与神意秩序。'
    },
    garyJohnson: {
      name: '加里·约翰逊',
      role: '美国商人、自由党总统候选人',
      desc: '2012、2016 年代表自由党竞选总统，主张自由意志主义、减税、非干预外交，并支持大麻合法化与同性婚姻。'
    },
    nozick: {
      name: '罗伯特·诺齐克',
      role: '美国哲学家',
      desc: '著《无政府、国家与乌托邦》，以权利理论论证“最小国家”，反对再分配。'
    },
    stirner: {
      name: '马克斯·施蒂纳',
      role: '德国哲学家',
      desc: '著《唯一者及其所有物》，主张个人利己主义，反对国家、宗教与一切普遍权威。'
    },
    mussolini: {
      name: '贝尼托·墨索里尼',
      role: '意大利法西斯党领袖、首相（1922–1943）',
      desc: '建立法西斯独裁，推行统合主义与侵略扩张；1945 年被处决。'
    },
    pinochet: {
      name: '奥古斯托·皮诺切特',
      role: '智利军事独裁者（1973–1990）',
      desc: '1973 年政变上台，推行芝加哥学派自由市场改革，同时镇压反对派。'
    },
    burke: {
      name: '埃德蒙·伯克',
      role: '英国政治家、哲学家',
      desc: '著《法国革命论》，强调传统、渐进改革与秩序，被视为现代保守主义之父。'
    },
    friedman: {
      name: '米尔顿·弗里德曼',
      role: '美国经济学家、货币主义代表',
      desc: '主张自由市场、私有化、放松管制与教育券，1976 年获诺贝尔经济学奖。'
    },
    smith: {
      name: '亚当·斯密',
      role: '苏格兰经济学家、哲学家',
      desc: '著《国富论》，提出分工与“看不见的手”，被视为古典自由主义与经济学奠基人。'
    },
    leeKuanYew: {
      name: '李光耀',
      role: '新加坡首任总理（1959–1990）',
      desc: '以威权治理、法治、英语教育和开放的市场经济推动新加坡发展。'
    },
    putin: {
      name: '弗拉基米尔·普京',
      role: '俄罗斯总统（2000–2008、2012–）',
      desc: '强化中央权力与国家控制能源等战略行业，推行大国主义外交。'
    },
    bush: {
      name: '乔治·W·布什',
      role: '美国第 43 任总统（2001–2009）',
      desc: '以新保守主义外交发动阿富汗与伊拉克战争，推行减税。'
    },
    taliban: {
      name: '塔利班',
      role: '阿富汗伊斯兰原教旨主义组织',
      desc: '1996–2001 年及 2021 年后实际执政，实施严格的伊斯兰教法统治。'
    },
    rothbard: {
      name: '穆雷·罗斯巴德',
      role: '美国经济学家、无政府资本主义理论家',
      desc: '将奥地利学派经济学与自然权利理论结合，主张废除国家。'
    },
    davidFriedman: {
      name: '大卫·弗里德曼',
      role: '美国经济学家、无政府资本主义者',
      desc: '著《自由的机器》，主张由市场与自愿契约提供法律和安全服务。'
    },
    rand: {
      name: '安·兰德',
      role: '俄裔美国作家、哲学家',
      desc: '著《阿特拉斯耸耸肩》《源泉》，创立“客观主义”，强调理性、个人主义与自由放任资本主义。'
    },
    franco: {
      name: '弗朗西斯科·佛朗哥',
      role: '西班牙独裁者（1939–1975）',
      desc: '西班牙内战后建立法西斯式统治，实行国家统制与保守天主教政策。'
    },
    milei: {
      name: '哈维尔·米莱',
      role: '阿根廷总统（2023–）',
      desc: '自由意志主义经济学家，主张废除央行、大幅缩减政府支出与去监管。'
    },
    hoppe: {
      name: '汉斯-赫尔曼·霍普',
      role: '德国经济学家、无政府资本主义思想家',
      desc: '主张私有产权与自愿契约，反对民主国家与征税。'
    },
    rocker: {
      name: '鲁道夫·罗克尔',
      role: '德国无政府工团主义者',
      desc: '著《国家社会主义与自由社会主义》，参与伦敦犹太工人运动，后流亡美国。'
    },
    ronPaul: {
      name: '罗恩·保罗',
      role: '美国众议员、自由意志主义者',
      desc: '长期主张减税、审计美联储、非干预外交与保护公民自由，多次竞选美国总统。'
    },
    augustus: {
      name: '奥古斯都（屋大维）',
      role: '罗马帝国首位皇帝',
      desc: '结束罗马共和国，建立元首制，开启罗马帝国时代。'
    }
  };

  window.IDEOLOGY_INFO = {
    eight: {
      'Anarcho-Communism': {
        desc: '主张废除国家、资本主义与私有财产，通过公社自治与直接民主实现生产资料公有。',
        figures: [F.kropotkin]
      },
      'Libertarian Communism': {
        desc: '在共产主义经济目标之上强调反权威、反国家主义，主张由工人和社区自下而上组织生产与生活。',
        figures: [F.goldman]
      },
      'Trotskyism': {
        desc: '主张不断革命与无产阶级国际主义，由先锋党领导工人阶级自我解放。',
        figures: [F.trotsky]
      },
      'Marxism': {
        desc: '以历史唯物主义与阶级分析理解社会变革的理论体系；此处坐标只是理论参考，具体政体取决于流派与历史实践。',
        figures: [F.marx]
      },
      'De Leonism': {
        desc: '主张由产业工会接管生产，以工团为基础走向社会主义。',
        figures: [F.deleon]
      },
      'Leninism': {
        desc: '主张由先锋队政党领导革命、建立无产阶级专政，并以共产国际推动世界革命与民族解放。',
        figures: [F.lenin]
      },
      'Stalinism': {
        desc: '斯大林主义是围绕“一国建成社会主义”形成的苏联模式：高度集中的党和国家机构、重工业优先的五年计划、农业集体化和计划经济；领导卫国战争并推动快速工业化，同时伴随大清洗、个人崇拜、强制集体化与政治镇压的沉重代价。',
        figures: [F.stalin]
      },
      'Maoism': {
        desc: '毛主义（毛泽东思想）强调马克思主义与中国实际相结合：以农村包围城市、人民战争和新民主主义革命夺取政权；社会主义建设阶段强调群众路线、“继续革命”、反对官僚主义和修正主义；经济上以公有制和计划为基础，追求独立自主、自力更生和工农业并举；外交上反帝反霸权、提出“三个世界”并支持民族解放运动；社会文化上主张激进的社会改造，推动妇女解放与大众文化，其历史实践也伴随争议与代价。',
        figures: [F.mao]
      },
      'Religious Communism': {
        desc: '以宗教教义论证财产公有与共同体生活，认为信仰要求分享资源、照顾弱者。',
        figures: [F.muntzer]
      },
      'State Socialism': {
        desc: '由国家掌握生产资料，作为向社会主义过渡或终极形态。',
        figures: [F.louisBlanc]
      },
      'Theocratic Socialism': {
        desc: '以神权政体推行社会主义经济，由国家与宗教权威共同管理资源分配。',
        figures: [F.gaddafi]
      },
      'Religious Socialism': {
        desc: '以宗教伦理为基础主张社会所有制与再分配，强调关爱穷人与社会正义。',
        figures: [F.gutierrez]
      },
      'Democratic Socialism': {
        desc: '以议会民主实现经济公有与经济民主的政治哲学。',
        figures: [F.sanders]
      },
      'Revolutionary Socialism': {
        desc: '认为必须通过社会革命实现生产资料公有；其中既有国际主义版本，也有强调本国道路的版本。',
        figures: [F.luxemburg]
      },
      'Libertarian Socialism': {
        desc: '反对国家与权威的社会主义传统，主张自下而上的自治组织。',
        figures: [F.chomsky]
      },
      'Anarcho-Syndicalism': {
        desc: '以革命工会为载体，通过工人自治废除雇佣制度。',
        figures: [F.cntfai]
      },
      'Left-Wing Populism': {
        desc: '以「人民对抗精英」的话语推动再分配与反建制政治。',
        figures: [F.chavez]
      },
      'Theocratic Distributism': {
        desc: '在宗教权威或神权框架下主张财产广泛分散，反对国家集中与资本垄断。',
        figures: [F.belloc]
      },
      'Distributism': {
        desc: '主张生产资料广泛分散给家庭与小业主，反对垄断与大政府。',
        figures: [F.chestertonBelloc]
      },
      'Social Liberalism': {
        desc: '支持受监管的市场经济与公民政治权利的扩展。',
        figures: [F.fdr]
      },
      'Christian Democracy': {
        desc: '以基督教社会伦理为基础的社会市场经济与中道政治。',
        figures: [F.adenauer]
      },
      'Social Democracy': {
        desc: '在民主与混合经济框架内推进社会公正与福利国家。',
        figures: [F.swedenSap]
      },
      'Progressivism': {
        desc: '主张以社会改革推进平等与权利扩展，支持福利、监管与多元文化，并在身份政治议题上立场鲜明。',
        figures: [F.teddy]
      },
      'Anarcho-Mutualism': {
        desc: '主张以互助合作与自由契约组织社会主义社会。',
        figures: [F.proudhon]
      },
      'National Totalitarianism': {
        desc: '以民族共同体为核心，国家全面控制政治、经济与社会生活。',
        figures: [F.naziGermany]
      },
      'Global Totalitarianism': {
        desc: '主张以极权方式建立全球统一政府或世界秩序。',
        figures: [F.oceania]
      },
      'Technocracy': {
        desc: '主张由专业与技术专家依据能力治理国家。',
        figures: [F.scott]
      },
      'Centrist': {
        desc: '在平等与等级、变革与现状之间取平衡的立场。',
        figures: [F.macron]
      },
      'Liberalism': {
        desc: '以自由、平等与被治理者同意为基础的政治哲学。',
        figures: [F.mill]
      },
      'Religious Anarchism': {
        desc: '基于信仰反对国家权威，强调个人良知与自愿共同体。',
        figures: [F.tolstoy]
      },
      'Right-Wing Populism': {
        desc: '以「人民对抗精英」的话语推动民族本位与保守议程。',
        figures: [F.trump]
      },
      'Moderate Conservatism': {
        desc: '支持自由市场与有限政府，同时保留部分传统立场。',
        figures: [F.cameron]
      },
      'Reactionary': {
        desc: '主张回退到被认为更美好的先前社会秩序。',
        figures: [F.maistre]
      },
      'Social Libertarianism': {
        desc: '兼顾个人自由与社会平等的左翼自由意志立场。',
        figures: [F.garyJohnson]
      },
      'Libertarianism': {
        desc: '主张最小国家、强私有产权与自由市场，个人对自己和他人的生活负责。',
        figures: [F.ronPaul]
      },
      'Anarcho-Egoism': {
        desc: '以自我为中心的哲学，拒绝一切外部权威与神圣义务。',
        figures: [F.stirner]
      },
      'Nazism': {
        desc: '以种族等级、极端民族主义与国家统制经济为核心的法西斯意识形态。',
        figures: [F.hitler]
      },
      'Autocracy': {
        desc: '将政治权力集中于单一统治者或少数人，问责机制有限。',
        figures: [F.augustus]
      },
      'Fascism': {
        desc: '以极端民族主义、领袖独裁与一党专政为核心，主张军国扩张和种族主义，实行统制经济并镇压反对派；其历史实践包括侵略战争与排外政策。',
        figures: [F.mussolini]
      },
      'Capitalist Fascism': {
        desc: '将法西斯式威权政治与资本主义市场经济结合，以国家机器服务资本与民族目标。',
        figures: [F.pinochet]
      },
      'Conservatism': {
        desc: '维护传统制度与既有秩序的政治哲学。',
        figures: [F.burke]
      },
      'Neo-Liberalism': {
        desc: '主张私有化、去监管、自由贸易与缩减政府支出。',
        figures: [F.friedman]
      },
      'Classical Liberalism': {
        desc: '强调法治下的公民自由与经济自由。',
        figures: [F.smith]
      },
      'Authoritarian Capitalism': {
        desc: '市场经济与威权统治并存的体制。',
        figures: [F.leeKuanYew]
      },
      'State Capitalism': {
        desc: '国家以企业主身份主导资本与商业活动。',
        figures: [F.putin]
      },
      'Neo-Conservatism': {
        desc: '支持以实力推行民主与对外干预的保守路线。',
        figures: [F.bush]
      },
      'Fundamentalism': {
        desc: '主张严格回归宗教经典与传统规范，并以此作为公共生活的基础。',
        figures: [F.taliban]
      },
      'Libertarian Capitalism': {
        desc: '主张最小国家、强私有产权和自由市场，国家只负责保护产权与安全。',
        figures: [F.nozick]
      },
      'Market Anarchism': {
        desc: '主张完全废除国家，由自由市场、私有产权与自愿契约提供法律、安全等全部服务。',
        figures: [F.davidFriedman]
      },
      'Objectivism': {
        desc: '以理性自利与客观现实为核心，主张自由放任资本主义。',
        figures: [F.rand]
      },
      'Totalitarian Capitalism': {
        desc: '将极权政治结构与资本主义经济结合，国家全面控制社会但保留私有资本。',
        figures: [F.franco]
      },
      'Ultra-Capitalism': {
        desc: '主张把市场原则扩展到几乎所有社会领域，反对任何再分配与监管。',
        figures: [F.milei]
      },
      'Anarcho-Capitalism': {
        desc: '废除国家，由私有产权与自由市场提供一切服务。',
        figures: [F.rothbard]
      }
    },
    axes12: {
      'Anarcho-Communism': { figures: [F.kropotkin] },
      'Libertarian Socialism': { figures: [F.rocker] },
      'Trotskyism': { figures: [F.trotsky] },
      'Marxism': { figures: [F.marx] },
      'De Leonism': { figures: [F.deleon] },
      'Leninism': { figures: [F.lenin] },
      'Stalinism': { figures: [F.stalin] },
      'Maoism': { figures: [F.mao] },
      'State Socialism': { figures: [F.louisBlanc] },
      'Democratic Socialism': { figures: [F.sanders] },
      'Revolutionary Socialism': { figures: [F.luxemburg] },
      'Anarcho-Syndicalism': { figures: [F.cntfai] },
      'Left-Wing Populism': { figures: [F.chavez] },
      'Distributism': { figures: [F.chestertonBelloc] },
      'Social Liberalism': { figures: [F.fdr] },
      'Christian Democracy': { figures: [F.adenauer] },
      'Social Democracy': { figures: [F.swedenSap] },
      'Progressivism': { figures: [F.teddy] },
      'Anarcho-Mutualism': { figures: [F.proudhon] },
      'Technocracy': { figures: [F.scott] },
      'Centrism': { figures: [F.macron] },
      'Liberalism': { figures: [F.mill] },
      'Religious Anarchism': { figures: [F.tolstoy] },
      'Right-Wing Populism': { figures: [F.trump] },
      'Moderate Conservatism': { figures: [F.cameron] },
      'Reactionary': { figures: [F.maistre] },
      'Social Libertarianism': { figures: [F.garyJohnson] },
      'Right-Libertarianism': { figures: [F.nozick] },
      'Anarcho-Egoism': { figures: [F.stirner] },
      'Fascism': { figures: [F.mussolini] },
      'Conservatism': { figures: [F.burke] },
      'Neoliberalism': { figures: [F.friedman] },
      'Classical Liberalism': { figures: [F.smith] },
      'Authoritarian Capitalism': { figures: [F.leeKuanYew] },
      'State Capitalism': { figures: [F.putin] },
      'Neoconservatism': { figures: [F.bush] },
      'Objectivism': { figures: [F.rand] },
      'Voluntaryism': { figures: [F.hoppe] },
      'Anarcho-Capitalism': { figures: [F.rothbard] },
      'Productivist State Socialism': { figures: [F.louisBlanc] },
      'Left-Wing Nationalism': { figures: [F.gaddafi] },
      'Developmental Statism': { figures: [F.leeKuanYew] }
    }
  };
})();

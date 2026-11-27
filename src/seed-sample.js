import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { CATEGORY_MAP } from './categories.js';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const DATA_PATH = path.join(PUBLIC_DIR, 'data', 'issues.json');
const IMAGES_DIR = path.join(PUBLIC_DIR, 'images');

/**
 * XML 文本转义，防止 & / < / > 等字符导致 SVG 解析报错
 */
function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * 生成杂志风格的高质感矢量封面图（用于在未调用生图 API 前提供零破图演示）
 */
function createEditorialSvg({ accent, bg1, bg2, kicker, region, motif }) {
  const safeAccent = escapeXml(accent || '#B3261E');
  const safeBg1 = escapeXml(bg1);
  const safeBg2 = escapeXml(bg2);
  const safeKicker = escapeXml(kicker);
  const safeRegion = escapeXml(region);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" width="1200" height="675">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${safeBg1}"/>
      <stop offset="100%" stop-color="${safeBg2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="72%" cy="32%" r="48%">
      <stop offset="0%" stop-color="${safeAccent}" stop-opacity="0.38"/>
      <stop offset="100%" stop-color="${safeAccent}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="675" fill="url(#sky)"/>
  <rect width="1200" height="675" fill="url(#glow)"/>
  <g opacity="0.14" stroke="#ffffff" stroke-width="1">
    <line x1="80" y1="0" x2="80" y2="675"/>
    <line x1="600" y1="0" x2="600" y2="675"/>
    <line x1="1120" y1="0" x2="1120" y2="675"/>
    <line x1="0" y1="140" x2="1200" y2="140"/>
    <line x1="0" y1="535" x2="1200" y2="535"/>
    <rect x="40" y="36" width="1120" height="603" fill="none" stroke-opacity="0.45"/>
  </g>
  ${motif}
  <rect x="76" y="72" width="12" height="54" fill="${safeAccent}"/>
  <text x="104" y="96" fill="#F8F5EE" font-family="Georgia, serif" font-size="22" letter-spacing="4" opacity="0.94">${safeKicker}</text>
  <text x="104" y="124" fill="#D4CFC4" font-family="sans-serif" font-size="16" letter-spacing="2" opacity="0.8">${safeRegion}</text>
  <text x="1120" y="616" text-anchor="end" fill="#F8F5EE" font-family="Georgia, serif" font-size="16" letter-spacing="3" opacity="0.64">WORLD DISPATCH · EDITORIAL ARCHIVE</text>
</svg>`;
}

const SAMPLE_ARTICLES = [
  {
    id: 'world-sample-1',
    categoryId: 'world',
    subCategory: '国际地缘',
    kicker: '欧洲能源转型现场',
    title: '北海风车之外：德国工业小镇如何在高电价时代重塑生存法则',
    deck: '当廉价管道天然气时代落幕，鲁尔区与巴伐利亚的中型制造企业正经历一场静默但剧烈的重构。',
    region: '德国 · 鲁尔区',
    readingMinutes: 6,
    coverPalette: {
      bg1: '#1A222D',
      bg2: '#2C3A47',
      motif: '<path d="M0 540 L220 430 L420 490 L690 360 L960 440 L1200 350 L1200 675 L0 675 Z" fill="#11161D" opacity="0.78"/><circle cx="880" cy="240" r="88" fill="none" stroke="#F8F5EE" stroke-width="2" opacity="0.22"/><line x1="880" y1="240" x2="880" y2="480" stroke="#F8F5EE" stroke-width="3" opacity="0.35"/>',
    },
    inlinePalette: {
      bg1: '#232B32',
      bg2: '#3B4856',
      motif: '<rect x="180" y="250" width="220" height="290" fill="#14191F" opacity="0.7"/><rect x="440" y="190" width="280" height="350" fill="#1A2028" opacity="0.82"/><rect x="760" y="290" width="240" height="250" fill="#101419" opacity="0.72"/>',
    },
    coverImageCaption: '黄昏下的欧洲工业走廊与风电并网基础设施示意图（示例刊号配图，运行 npm run generate 可生成 Gemini 实景配图）',
    inlineImageCaption: '传统重工业车间正逐步转向模块化储能与高附加值精密制造',
    sections: [
      {
        heading: '告别“便宜能源红利”的第三年',
        paragraphs: [
          '在多特蒙德周边的一座中型特种钢材厂里，厂长克劳斯把每条产线的排班表贴在了办公室最显眼的位置。过去三年，决定工厂利润的不再只是订单饱满度，还有欧洲电力现货市场的实时曲线——当风力强劲、午间光伏过剩时，电价甚至短时归零；而当无风阴天遇上晚高峰，能耗成本会瞬间吞噬一周的毛利。',
          '这并不是孤例。德国作为欧洲制造业的心脏，长期以来建立在稳定且低廉的进口能源之上。当旧的供给格局被打破后，真正的考验落在了那些既不像跨国巨头那样轻易把工厂迁往海外、又必须维持百年工艺声誉的“隐形冠军”身上。',
        ],
      },
      {
        heading: '从拼规模到拼“灵活度”的痛苦转向',
        paragraphs: [
          '在实地走访与政策讨论中可以看到，活下来的企业普遍做了两件看似反直觉的事：第一，放弃低毛利的连续大批量订单，将生产改造为“可随时启停”的柔性单元；第二，把屋顶光伏、园区微电网和余热回收变成工厂标配，甚至反向参与电网调峰来赚取补贴。',
          '与此同时，供应链正在发生区域化重组。部分高耗能化工环节向西班牙、北欧等绿电充沛地区转移，而德国本土则集中保留研发设计、精密装配和工业软件控制。这种“梯度分工”虽然保住了核心竞争力，但也让传统工业城镇面临就业结构转换的阵痛。',
        ],
      },
      {
        heading: '小镇议会里的账本：电价如何改写地方政治',
        paragraphs: [
          '在鲁尔区北部的几座传统制造重镇，过去地方选举讨论最多的是市政道路修缮与职业学校拨款，而如今几乎每场市民听证会都会回到同一个问题：如何留住缴纳本地商业税的中型工厂。一旦一家雇佣四百名技术工人的家族企业决定把新产线放到波兰或美国得克萨斯州，连带受影响的将是整个镇上的面包房、学徒工培训中心和足球俱乐部赞助。',
          '因此，德国联邦政府与州一级政府近年来不得不重新谈判“工业过渡电价”和电网扩建分摊机制。从北海风电场拉向南部巴伐利亚的高压直流输电线，每一公里都牵动着环保组织、农场主与工业协会的漫长博弈。能源转型从来不只是技术工程，更是一场关于成本由谁承担的政治与社会再平衡。',
        ],
      },
    ],
    perspectives: [
      {
        viewpoint: '欧洲制造业工会',
        summary: '担心高能源成本加速产业外流，呼吁政府延长工业电价补贴并加强职业再培训，避免技术工人流失。',
      },
      {
        viewpoint: '能源转型研究机构',
        summary: '认为短期补贴只能止痛，真正的出路在于跨国电网互联、储能降本以及碳边境调节机制带来的绿色溢价。',
      },
    ],
    lifeInsights: [
      {
        principle: '警惕把“阶段性外部红利”当成“自身永恒能力”',
        reflection: '一个国家或一家企业如此，个人职业生涯也是如此。当顺风环境改变时，越早承认旧前提已经失效、开始重构成本与能力结构的人，越能掌握主动权。',
      },
    ],
    reflectionQuestions: [
      '在你的行业或工作里，有哪些习以为常的“低成本前提”未来可能消失？',
      '如果外部条件收紧，你最核心、不可轻易被替代的优势是什么？',
    ],
    sources: [
      { title: 'Reuters Europe Business & Energy Coverage', url: 'https://www.reuters.com/business/energy/', publisher: 'Reuters' },
      { title: 'Financial Times European Economy', url: 'https://www.ft.com/european-economy', publisher: 'Financial Times' },
    ],
  },
  {
    id: 'tech-sample-1',
    categoryId: 'tech',
    subCategory: '人工智能',
    kicker: '算力与基础架构',
    title: '当 AI 竞争走出屏幕：数据中心背后的水、电与地方社区博弈',
    deck: '大模型热潮在云端发生，但它的物理重量正在实打实地落在全球各地的小镇电网与水资源上。',
    region: '全球 · 产业前沿',
    readingMinutes: 6,
    coverPalette: {
      bg1: '#0F1B33',
      bg2: '#1E3A5F',
      motif: '<rect x="160" y="210" width="880" height="310" rx="6" fill="none" stroke="#93C5FD" stroke-width="2" opacity="0.28"/><line x1="220" y1="280" x2="980" y2="280" stroke="#93C5FD" stroke-width="1.5" opacity="0.25"/><line x1="220" y1="360" x2="980" y2="360" stroke="#93C5FD" stroke-width="1.5" opacity="0.25"/><line x1="220" y1="440" x2="980" y2="440" stroke="#93C5FD" stroke-width="1.5" opacity="0.25"/>',
    },
    inlinePalette: {
      bg1: '#142238',
      bg2: '#233B5E',
      motif: '<circle cx="600" cy="340" r="150" fill="none" stroke="#60A5FA" stroke-width="2" opacity="0.3"/><circle cx="600" cy="340" r="95" fill="none" stroke="#BFDBFE" stroke-width="2" opacity="0.24"/>',
    },
    coverImageCaption: '超大规模计算基础设施正在重塑多国电力调度与冷却资源配置',
    inlineImageCaption: '从闭环液冷到核电直供，科技公司正在补课“物理世界的基础设施”',
    sections: [
      {
        heading: '软件的终点是能源工程',
        paragraphs: [
          '在过去十年里，互联网产业给人留下的印象是“轻资产、零边际成本”。然而到了智算中心时代，哪怕只是在手机上问一个看似简单的推理问题，背后都对应着兆瓦级的机柜供电、精密温控与跨洋光缆调度。',
          '从美国弗吉尼亚、爱尔兰都柏林到东南亚柔佛州，各地政府对超大规模数据中心的态度，正在从早期的“无条件欢迎投资”，变成越来越严格的“算清电力冗余、淡水消耗与本地就业账”。',
        ],
      },
      {
        heading: '科技巨头开始直接买下电厂与水权管理',
        paragraphs: [
          '为了绕开长达数年的公共电网排队，越来越多的科技公司选择与核电站、地热项目甚至小型模块化能源站签订长期购电协议，同时加速推广几乎不蒸发消耗水资源的闭环液冷架构。',
          '这场竞赛悄然改写了科技公司的核心壁垒：除了算法和人才，谁能拿到稳定、清洁、低成本的物理能源和合规土地，谁就握住了下一代计算周期的入场券。',
        ],
      },
      {
        heading: '一条输电线背后的“邻避效应”与社区谈判',
        paragraphs: [
          '在爱尔兰都柏林郊外与美国中西部的一些农业郡，当地居民对大型数据中心的态度正在发生微妙变化。早年地方官员用“数字硅谷”的愿景吸引投资，但居民很快发现：一个占地数十公顷的智算园区在建设期过后，真正留在本地的长期运维岗位往往只有几十人，却要消耗掉相当于整座中小城市的峰值电力。',
          '作为回应，几家头部云厂商开始改变谈判方式——不仅出资升级地方变电站和市政供水管网，还将服务器机房排出的余热接入周边社区的冬季供暖管网。技术史一再证明，任何真正改变世界的基础设施，最终都必须学会和脚下的土地以及普通邻居达成新契约。',
        ],
      },
    ],
    perspectives: [
      {
        viewpoint: '云与 AI 基建方',
        summary: '认为算力是新一代公共基础设施，正通过长期绿电采购反哺新能源投资。',
      },
      {
        viewpoint: '地方市政与居民',
        summary: '担忧大型园区挤占居民用电指标和夏季用水，要求更高的透明度与基础设施分摊。',
      },
    ],
    lifeInsights: [
      {
        principle: '任何看起来“纯虚拟”的繁荣，背后都有物理世界的账单',
        reflection: '观察一个技术浪潮是否成熟，不要只看屏幕上的演示效果，还要看它如何与能源、土地、法规和普通人的日常资源相处。',
      },
    ],
    reflectionQuestions: [
      '当新技术越来越依赖重资产与能源供给，普通从业者的机会会转移到哪些“非共识”环节？',
    ],
    sources: [
      { title: 'IEA Electricity & Data Centres Analysis', url: 'https://www.iea.org/topics/energy-and-ai', publisher: 'IEA' },
    ],
  },
  {
    id: 'society-sample-1',
    categoryId: 'society',
    subCategory: '城市观察',
    kicker: '全球城市与生活',
    title: '日本“地方移住”的十年复盘：逃离大都市的人，后来都怎么样了？',
    deck: '远程办公与生活成本上升推动了全球跨城市迁徙潮，但浪漫的田园想象背后，真正的留存率取决于另一套规则。',
    region: '日本 · 长野与德岛',
    readingMinutes: 6,
    coverPalette: {
      bg1: '#231936',
      bg2: '#3B2C59',
      motif: '<path d="M0 510 Q300 420 600 470 T1200 430 L1200 675 L0 675 Z" fill="#160F24" opacity="0.82"/><rect x="470" y="340" width="260" height="140" fill="#2A1E42" stroke="#DDD6FE" stroke-opacity="0.25"/>',
    },
    inlinePalette: {
      bg1: '#281F3D',
      bg2: '#433366',
      motif: '<line x1="160" y1="500" x2="1040" y2="500" stroke="#DDD6FE" stroke-opacity="0.3" stroke-width="2"/><circle cx="380" cy="370" r="55" fill="none" stroke="#DDD6FE" stroke-opacity="0.28" stroke-width="2"/><circle cx="760" cy="330" r="85" fill="none" stroke="#DDD6FE" stroke-opacity="0.22" stroke-width="2"/>',
    },
    coverImageCaption: '越来越多大都市青年尝试把工作带回地方小城，重新平衡居住空间与生活节奏',
    inlineImageCaption: '共享办公空间与老街咖啡馆正在成为地方城镇连接外部世界的新节点',
    sections: [
      {
        heading: '第一年的新鲜感，与第三年的现实',
        paragraphs: [
          '在东京工作八年后搬到长野县小镇的设计师真由美，把自己的移居生活分成了截然不同的两段。第一年几乎像是一场漫长的度假：推开窗就是山脉，房租不到东京的一半，每天傍晚五点就能和邻居在车站旁的小店喝一杯。',
          '但到了第三年，真正的考验才开始浮现：便利店夜里十点关门、没有车寸步难行、本地邻里关系极度重视“人情边界与共同劳动”，以及孩子长大后有限的升学选择。许多抱着“逃离内卷”心态出发的都市人，最终在第三到第五年悄悄搬回了大城市圈的近郊。',
        ],
      },
      {
        heading: '留下来的人，靠的不是浪漫，而是“连接能力”',
        paragraphs: [
          '那些在地方真正扎下根的移住者，往往具备一种共同特质：他们没有把自己封闭在“世外桃源”的幻想里，而是把大城市的数字协作能力带到地方，同时谦逊地学习本地的社交节奏与资源逻辑。',
          '例如德岛县神山町等地之所以能持续吸引年轻创业者，不只是风景优美，而是当地很早就铺好了高速光纤，并由本土社区主动充当“新老居民的翻译官”，把旧民居改造成跨地域团队的工作室。',
        ],
      },
    ],
    perspectives: [
      {
        viewpoint: '新移住青年',
        summary: '最看重住房性价比、自然环境与工作自主权，但容易低估交通与医疗便利度的隐性价值。',
      },
      {
        viewpoint: '地方社区原住民',
        summary: '欢迎带来活力的外来者，但更期待新邻居能长期参与社区日常运转，而不是“短期打卡”。',
      },
    ],
    lifeInsights: [
      {
        principle: '不要只因为“讨厌现在的地方”而做人生大迁徙',
        reflection: '“逃离”只能提供三个月的动力；真正能让你在陌生环境安顿下来的，是你对新生活“麻烦之处”的真实接纳程度。',
      },
    ],
    reflectionQuestions: [
      '如果明天你可以把工作带到任何一座城市，你真正需要的城市条件有哪些，哪些只是惯性？',
    ],
    sources: [
      { title: 'Nikkei Asia Society & Demographics', url: 'https://asia.nikkei.com/Spotlight/Society', publisher: 'Nikkei Asia' },
    ],
  },
  {
    id: 'science-sample-1',
    categoryId: 'tech',
    subCategory: '基础科学',
    kicker: '地球与生命前沿',
    title: '从深海微生物到实验室蛋白设计：人类如何向极端环境“借工具”',
    deck: '在零下极地与高压热泉中生存了亿万年的微生物，正在成为新一代绿色化工与精准医疗的灵感库。',
    region: '全球 · 科研前沿',
    readingMinutes: 5,
    coverPalette: {
      bg1: '#0C2422',
      bg2: '#144540',
      motif: '<circle cx="600" cy="338" r="190" fill="none" stroke="#5EEAD4" stroke-width="1.5" opacity="0.28"/><circle cx="600" cy="338" r="120" fill="none" stroke="#99F6E4" stroke-width="2" opacity="0.35"/><path d="M180 480 Q440 240 600 338 T1020 210" fill="none" stroke="#5EEAD4" stroke-width="2.5" opacity="0.4"/>',
    },
    inlinePalette: {
      bg1: '#0F2B28',
      bg2: '#1A4E48',
      motif: '<circle cx="420" cy="340" r="80" fill="#2DD4BF" opacity="0.16"/><circle cx="660" cy="300" r="110" fill="#14B8A6" opacity="0.18"/><circle cx="820" cy="400" r="65" fill="#99F6E4" opacity="0.14"/>',
    },
    coverImageCaption: '极端环境生物酶与计算结构生物学结合，正在改写现代药物与材料研发速度',
    inlineImageCaption: '科学家通过计算模型筛选耐高温、耐酸碱的天然蛋白骨架',
    sections: [
      {
        heading: '大自然早就做完了十亿年的“试错实验”',
        paragraphs: [
          '现代分子生物学史上许多关键工具，最初都不是人类凭空发明的，而是从极端环境里“借”来的——比如让现代核酸检测成为可能的耐高温酶，最早就发现于黄石公园的滚烫热泉中。',
          '随着海洋科考采样与宏基因组测序成本骤降，科学家发现人类过去认识的微生物不到地球总量的百分之一。深海热液口、高盐碱湖、南极冰下湖泊里，隐藏着无数能在极端温度与压强下高效工作的天然催化机器。',
        ],
      },
      {
        heading: 'AI 蛋白质设计让“发现”变成“定向定制”',
        paragraphs: [
          '过去，找到一种自然界存在的新酶，往往需要漫长的实验室定向进化才能满足工业条件。而如今，研究者先从极端环境基因库里提取结构规律，再用计算模型直接微调氨基酸序列，让塑料降解酶、工业催化剂或靶向蛋白在几周内完成几代迭代。',
          '这场“生物探索 + 计算设计”的合流，让科学界重新意识到：真正前沿的创新，往往来自于对自然复杂性的谦卑观察，而不是闭门造车。',
        ],
      },
    ],
    perspectives: [
      {
        viewpoint: '计算生物学团队',
        summary: '认为序列数据库与结构预测模型正在将生物工程推向可编程时代。',
      },
      {
        viewpoint: '生态保护学者',
        summary: '提醒各国在开发深海与极地生物资源时，必须建立公平的遗传资源惠益分享与生态红线。',
      },
    ],
    lifeInsights: [
      {
        principle: '跨界借力往往比原地死磕更有效',
        reflection: '当你在某个领域遇到瓶颈时，答案常常不在原本的圈子里，而在一个截然不同的“极端环境”或跨学科经验里。',
      },
    ],
    reflectionQuestions: [
      '你最近一次受到启发，是来自于自己本专业，还是来自完全陌生的领域？',
    ],
    sources: [
      { title: 'Nature Biotechnology & Structural Biology', url: 'https://www.nature.com/nbt/', publisher: 'Nature' },
    ],
  },
  {
    id: 'games-sample-1',
    categoryId: 'entertainment',
    subCategory: 'PC与主机游戏',
    kicker: '主机与 PC 工业观察',
    title: '当 3A 大作研发周期迈向七年：PC 与主机游戏正在告别“盲目堆料时代”',
    deck: '动辄两亿美元的开发预算与漫长等待，正迫使全球顶级工作室重新思考“中等体量精品”与玩家体验的边界。',
    region: '全球 · 游戏工业',
    readingMinutes: 7,
    pullQuote: '真正让玩家记住一款 PC 或主机作品的，从来不是多边形数量，而是按下手柄那一刻的交互诚意。',
    keyFacts: [
      { label: '开发周期', detail: '次世代大型单机项目平均开发周期已从 3-4 年拉长至 5-7 年' },
      { label: '硬件生态', detail: 'PC 掌机与高性能桌面显卡正推动“跨平台无缝存档”成为硬性标配' },
      { label: '行业转向', detail: '多家欧洲与日本工作室开始拆分小团队，重启 15-25 小时的紧凑型叙事作品' },
    ],
    coverPalette: {
      bg1: '#15162E',
      bg2: '#272959',
      motif: '<rect x="240" y="210" width="720" height="320" rx="18" fill="none" stroke="#818CF8" stroke-width="2" opacity="0.32"/><circle cx="430" cy="370" r="64" fill="none" stroke="#A5B4FC" stroke-width="2" opacity="0.35"/><circle cx="770" cy="370" r="64" fill="none" stroke="#A5B4FC" stroke-width="2" opacity="0.35"/><line x1="510" y1="370" x2="690" y2="370" stroke="#818CF8" stroke-width="2" opacity="0.3"/>',
    },
    inlinePalette: {
      bg1: '#1B1D3B',
      bg2: '#31346B',
      motif: '<polygon points="600,190 820,470 380,470" fill="none" stroke="#A5B4FC" stroke-width="2" opacity="0.28"/><circle cx="600" cy="360" r="46" fill="#6366F1" opacity="0.25"/>',
    },
    coverImageCaption: '高性能 PC 与次世代主机正在倒逼开发团队重新平衡画面精度与玩法密度',
    inlineImageCaption: '越来越多中型工作室选择用可控预算打磨风格化美术与核心战斗手感',
    sections: [
      {
        heading: '七年磨一剑的豪赌，正在变得越来越危险',
        paragraphs: [
          '在过去两个主机世代里，衡量一款顶级 PC 或主机游戏是否“够格”，往往取决于地图有多大、过场动画有多像好莱坞电影、以及贴图分辨率是否达到了 4K 原生。但这种军备竞赛带来的直接后果，是单款 3A 项目的研发成本飙升至上亿美元，哪怕销量达到三百万份，也可能仅仅勉强回本。',
          '更深层的隐忧在于创作保守化。当试错成本高到无法承受时，大型发行商天然倾向于不断翻拍安全续作，而真正让人眼前一亮的机制实验，反而越来越多地出现在 20 到 50 人的中型团队与独立工作室手中。',
        ],
      },
      {
        heading: 'PC 掌机与高刷新率生态，重塑了“好游戏”的标准',
        paragraphs: [
          '随着 Steam Deck 等便携 PC 设备普及，以及高刷显示器走入普通玩家桌面，“首日优化灾难”和“强行塞入百小时重复支线”的作品正在迅速失去口碑。玩家开始用脚投票：与其买一款前十小时精彩、后八十小时像上班的开放世界，不如选择一款二十小时节奏紧凑、每一关都充满巧思的精品。',
          '从欧洲的独立策略游戏到日本的动作角色扮演新作，行业正在形成一条更健康的中间路线——用模块化引擎工具控制成本，把省下来的精力还给关卡设计、剧情演出与稳定的帧率表现。',
        ],
      },
      {
        heading: '从“买断制单机”到“创意工坊长尾”：PC 生态的独特生命力',
        paragraphs: [
          '在华沙和斯德哥尔摩的一些中型工作室里，制作人越来越重视发售后的模组（Mod）支持与玩家社区共建。一款优秀的 PC 策略或模拟建造游戏，往往在本体通关后，还能依靠玩家自制剧本、画质增强包与联机插件保持五到十年的活跃度。',
          '与此同时，主机平台也在加快拥抱跨平台联机与独立游戏扶持计划。对真正热爱游戏的玩家而言，决定一个世代记忆的，从来不是发布会上的算力数字，而是那些在深夜打开电脑或手柄后，依然能让人沉浸数小时、甚至多年后仍想重温的独特世界。',
        ],
      },
    ],
    perspectives: [
      { viewpoint: '核心主机与 PC 玩家', summary: '厌倦了“公式化问号地图”与未完成就发售的半成品，更看重流畅帧率与独特玩法。' },
      { viewpoint: '独立与中型工作室', summary: '借助跨平台引擎与数字商店直达玩家，证明了小体量也能做出高口碑与高利润。' },
    ],
    lifeInsights: [
      { principle: '复杂度不等于价值：好作品往往赢在“克制的取舍”', reflection: '无论是做产品还是安排个人精力，无限堆叠功能往往只会稀释核心体验；把最重要的 20% 打磨到极致，反而更有生命力。' },
    ],
    reflectionQuestions: ['在你的日常工作或创作里，有没有因为“害怕显得不够大”而加入了其实没人需要的冗余？'],
    sources: [{ title: 'Eurogamer Industry & Feature Analysis', url: 'https://www.eurogamer.net/', publisher: 'Eurogamer' }],
  },
  {
    id: 'economy-sample-1',
    categoryId: 'world',
    subCategory: '宏观经济',
    kicker: '全球货币与消费周期',
    title: '高利率尾声的全球账本：为什么“现金流安全”重新压倒“估值故事”',
    deck: '当低成本资金的时代落幕，无论是跨国企业还是普通家庭，都在重新校准资产负债表上的每一分风险。',
    region: '全球 · 宏观市场',
    readingMinutes: 6,
    pullQuote: '潮水退去之后，市场奖励的不再是跑得最快的叙事，而是不用借钱也能过冬的现金流。',
    keyFacts: [
      { label: '融资转向', detail: '全球企业再融资成本显著抬升，自由现金流充沛的传统行业估值韧性凸显' },
      { label: '消费分层', detail: '欧美与东亚家庭同步呈现“日常刚需精打细算、体验型消费愿意溢价”的 K 型分化' },
    ],
    coverPalette: {
      bg1: '#0B241C',
      bg2: '#154234',
      motif: '<polyline points="140,480 340,410 520,445 720,290 920,330 1060,210" fill="none" stroke="#34D399" stroke-width="3" opacity="0.45"/><line x1="140" y1="500" x2="1060" y2="500" stroke="#6EE7B7" stroke-width="1.5" opacity="0.25"/>',
    },
    inlinePalette: {
      bg1: '#102C23',
      bg2: '#1C4D3D',
      motif: '<rect x="260" y="340" width="90" height="160" fill="#10B981" opacity="0.25"/><rect x="420" y="290" width="90" height="210" fill="#10B981" opacity="0.3"/><rect x="580" y="240" width="90" height="260" fill="#34D399" opacity="0.32"/><rect x="740" y="210" width="90" height="290" fill="#6EE7B7" opacity="0.28"/>',
    },
    coverImageCaption: '全球利率重估正在改变资本流向与实体企业的扩张节奏',
    inlineImageCaption: '从重增长到重分红与自由现金流，全球资本市场进入务实周期',
    sections: [
      {
        heading: '告别“零利率幻觉”后的资产重定价',
        paragraphs: [
          '在长达十余年的低利率周期里，钱的成本几乎可以忽略不计，只要一个商业故事足够性感，亏损十年也能不断拿到下一轮融资。然而随着全球主要经济体经历本轮通胀与高利率洗礼，资金重新有了明确的价格。',
          '这带来了一个立竿见影的变化：资本不再愿意为遥远的“十年后市占率”买单，而是开始严苛地审视企业当下的毛利率、应收账款周转与自由现金流。那些账上趴着充沛现金、负债率极低、产品不可替代的制造业与公用事业公司，反而迎来了久违的估值修复。',
        ],
      },
      {
        heading: '普通人的财务坐标系也需要同步更新',
        paragraphs: [
          '宏观周期的变化最终会传导到每个人的工资条和账单上。在高波动、低容错的经济环境里，保持家庭负债可控、避免把流动性锁死在单一高杠杆资产里，比追逐某个短期风口更加重要。',
          '观察伦敦、纽约与东京的零售数据也能发现有趣的分层：消费者对日常平价必需品越来越挑剔，宁愿对比折扣与自有品牌；但同时，他们又愿意为真正能提升长期生活质量的体验、健康服务与耐用器物支付溢价。这种从“面子消费”向“实用与体验”的迁徙，正在重新定义未来十年的好生意。',
        ],
      },
    ],
    perspectives: [
      { viewpoint: '机构投资者', summary: '更加重视分红率、回购能力与抗周期护城河，对纯概念成长股保持谨慎。' },
      { viewpoint: '实体中小企业主', summary: '普遍放缓盲目扩产，优先压缩高息债务并提升核心客户的回款确定性。' },
    ],
    lifeInsights: [
      { principle: '把“抗脆弱的现金流”置于“纸面浮盈”之上', reflection: '无论是公司还是个人，能让你睡得着觉的从来不是账面最高估值，而是随时可调动的健康现金流。' },
    ],
    reflectionQuestions: ['如果你的收入在未来一年出现 20% 波动，你现有的财务结构能否从容应对？'],
    sources: [{ title: 'Financial Times Global Markets', url: 'https://www.ft.com/markets', publisher: 'Financial Times' }],
  },
  {
    id: 'cinema-arts-sample-1',
    categoryId: 'entertainment',
    subCategory: '建筑与设计',
    kicker: '建筑与公共美学',
    title: '废旧工厂与老电影院的重生：为什么全球城市都在流行“低干预改造”',
    deck: '不再推倒重来，欧洲与亚洲的年轻建筑师正用克制的设计，把工业遗迹变成普通人每天愿意停留的社区客厅。',
    region: '欧洲与东亚 · 设计现场',
    readingMinutes: 6,
    pullQuote: '真正高级的城市更新，不是抹掉过去的痕迹，而是让旧时光和新生活在同一屋檐下自然对话。',
    keyFacts: [
      { label: '设计趋势', detail: '低碳与文化记忆保存正推动“适应性再利用”成为国际建筑奖主流方向' },
      { label: '空间运营', detail: '独立书店、社区放映厅与手工作坊正在替代单一的商业零售柜台' },
    ],
    coverPalette: {
      bg1: '#2D1020',
      bg2: '#521D3A',
      motif: '<rect x="260" y="210" width="680" height="310" fill="none" stroke="#F9A8D4" stroke-width="2" opacity="0.28"/><path d="M420 520 L420 320 A180 180 0 0 1 780 320 L780 520" fill="none" stroke="#FBCFE8" stroke-width="2.5" opacity="0.35"/>',
    },
    inlinePalette: {
      bg1: '#361426',
      bg2: '#612244',
      motif: '<circle cx="600" cy="340" r="140" fill="none" stroke="#F472B6" stroke-width="2" opacity="0.3"/><rect x="490" y="230" width="220" height="220" fill="none" stroke="#FBCFE8" stroke-width="1.5" opacity="0.25"/>',
    },
    coverImageCaption: '保留原有红砖与钢架结构的老厂房，正在被改造为面向市民开放的美术与放映空间',
    inlineImageCaption: '自然采光与克制的材料介入，让老建筑延续了新的日常生命力',
    sections: [
      {
        heading: '从“大拆大建”转向“留白式修复”',
        paragraphs: [
          '在鹿特丹、米兰和东京的一些老城区，近年来最受市民欢迎的新地标，往往不是造型奇特的摩天玻璃塔，而是由废弃发电厂、旧印刷厂或停业老影院改造而成的复合文化空间。',
          '建筑师们不再追求把老墙粉刷得像新的一样，而是刻意保留斑驳的混凝土柱、旧钢梁与磨损的台阶，只在动线、采光与声学上做精准的微创手术。这种“看得见时间厚度”的空间，反而比千篇一律的购物中心更有温度。',
        ],
      },
      {
        heading: '好设计最终服务的是“人的停留”',
        paragraphs: [
          '当一座公共空间允许人们不花钱也能坐下来晒太阳、看一场小型独立电影放映、或翻几页画册，它就完成了从“打卡景点”到“社区日常”的跃迁。',
        ],
      },
    ],
    perspectives: [
      { viewpoint: '当代建筑师', summary: '认为“不拆”本身就是最大的碳减排，保留历史肌理能让城市保留独特性。' },
      { viewpoint: '社区居民', summary: '更看重空间是否真正开放、好到达，能否承载日常社交与文化活动。' },
    ],
    lifeInsights: [
      { principle: '不要轻易否定过去的积累，学会对既有结构做“升级再利用”', reflection: '个人成长也像老建筑改造：你过去的弯路和旧经验不是废料，只要重新梳理动线，它们都能成为新阶段的支撑结构。' },
    ],
    reflectionQuestions: ['你所在的城市里，有没有一处让你愿意反复去坐坐的公共角落？它打动你的是什么？'],
    sources: [{ title: 'Monocle Design & Architecture', url: 'https://monocle.com/magazine/', publisher: 'Monocle' }],
  },
  {
    id: 'deep-reading-sample-1',
    categoryId: 'deep-reading',
    subCategory: '长篇非虚构',
    kicker: '镇刊思辨长文',
    title: '从“全球航运绕行好望角”看个人决策：为什么最昂贵的成本叫“确定性的消失”',
    deck: '当一艘巨轮宁愿多走十天、多烧几十万美元燃油也要避开风险海峡，它其实揭示了普通人做人生选择时最常忽略的一条铁律。',
    region: '全球视野 · 思想专栏',
    readingMinutes: 14,
    pullQuote: '真正拉开人与人十年差距的，往往不是谁在顺境里冲得最猛，而是谁在风浪来临时没有翻船。',
    keyFacts: [
      { label: '物理代价', detail: '绕行非洲好望角使单趟欧亚航程增加约 3500 海里、耗时多出 10-14 天' },
      { label: '商业共识', detail: '跨国货主与船公司一致选择“更慢但准点”，而非“更快但可能随时中断”' },
      { label: '人生隐喻', detail: '脆弱的高效在顺风时最耀眼，韧性系统则在跨周期时胜出' },
    ],
    coverPalette: {
      bg1: '#261C14',
      bg2: '#463323',
      motif: '<path d="M0 490 Q320 440 620 485 T1200 460 L1200 675 L0 675 Z" fill="#17110C" opacity="0.86"/><path d="M220 430 L520 430 L490 470 L250 470 Z" fill="#FDE68A" opacity="0.24"/><circle cx="920" cy="210" r="68" fill="#F59E0B" opacity="0.18"/>',
    },
    inlinePalette: {
      bg1: '#2E2218',
      bg2: '#4D3928',
      motif: '<circle cx="600" cy="340" r="165" fill="none" stroke="#FDE68A" stroke-opacity="0.28" stroke-width="2"/><line x1="600" y1="150" x2="600" y2="530" stroke="#FDE68A" stroke-opacity="0.22" stroke-width="1.5"/><line x1="410" y1="340" x2="790" y2="340" stroke="#FDE68A" stroke-opacity="0.22" stroke-width="1.5"/>',
    },
    coverImageCaption: '远洋货轮在暮色中绕行风浪航线——为了避开不可控风险，商业世界永远把“时间可预期”排在“路程最短”之前',
    inlineImageCaption: '航线图上的漫长弧线，映射着现实世界中安全冗余与效率之间的永恒权衡',
    sections: [
      {
        heading: '一、新闻切面：为什么商船宁愿多走 3500 海里？',
        paragraphs: [
          '近两年全球贸易史上一个非常耐人寻味的现象，是大量欧亚航线的集装箱巨轮放弃了捷径苏伊士运河，选择绕行非洲南端的好望角。从纸面账来看，这极其“不划算”——单趟航程多出十到十四天，燃料费、船员成本与集装箱周转损失动辄数百万美元。',
          '更令人意外的是，做出这个决定的并不只是保守的船东，也包括最精于算账的跨国零售商与汽车制造商。原因只有一个：现代工业不怕慢，怕的是“不知道什么时候会断”。一条稳定晚到十天的航线，工厂可以提前调整排产；但一条随时可能中断的航线，会让整条流水线在毫无防备的情况下停摆。',
        ],
      },
      {
        heading: '二、历史纵深：从“极限准时制”到“冗余安全感”的钟摆回摆',
        paragraphs: [
          '过去三十年，全球商业教科书里最受推崇的词叫“零库存”与“极限效率”。企业把每一份多余的备料视为浪费，把每一小时的运输压缩到极限。这套逻辑在风平浪静的年代创造了惊人的利润率，但也悄悄抽干了整个系统的缓冲垫。',
          '当供应链遭遇突发地缘摩擦、极端天气或运河拥堵时，人们才突然发现：没有冗余的系统并不是“高效”，而是“脆弱”。全球航运绕行好望角，本质上是人类商业文明在吃过亏之后，重新给“不确定性”标上了真实的价格。',
        ],
      },
      {
        heading: '三、深层思辨：人为什么总在“走捷径”时付出最惨痛的代价？',
        paragraphs: [
          '把镜头从广阔的海面拉回到日常生活，你会发现一个惊人的同构：大多数人之所以在职业、投资或关系里栽大跟头，往往不是因为懒惰，而是因为迷恋“纸面上的最短路径”。',
          '我们很容易精确算出走远路的显性成本——比如多学一门扎实技能需要两年，多做一次背景调研要花三天，保持现金储备会少赚一点利息；却极其擅长低估一条“高收益捷径”里隐藏的尾部风险——一旦发生黑天鹅，它抹掉的不是几天的进度，而是把你过去五年的积累一起清零。',
          '成熟的系统和成熟的人，到了某个阶段都会主动区分两种效率：一种是“风平浪静时的极限效率”，另一种是“穿越大周期的生存效率”。',
        ],
      },
      {
        heading: '四、反直觉的盲区：把“还没出事”误以为“绝对安全”',
        paragraphs: [
          '心理学里有一个顽固的偏差：如果一个人连续十次违规超车都没有出事，大脑不会得出“我运气真好”的结论，而会悄悄把“超车”归类为“安全操作”。许多人在高杠杆决策、透支健康或孤注一掷的职业赌博里，也是这样一步步丧失敬畏心的。',
          '航运保险精算师看问题的方式恰好相反：他们从不因为上个月风平浪静就降低风险准备金，因为小概率事件只要发生一次，就足以否定前面九十九次的侥幸。',
        ],
      },
      {
        heading: '五、可带走的人生经验：为自己保留一条“好望角航线”',
        paragraphs: [
          '读懂世界局势，最终是为了看清自己脚下的路。下次当你在人生路口面对两个选项——一个看起来快、回报高但一旦出事你兜不住底；另一个看起来笨、慢、甚至有点绕远，但每一步都踏实可控、就算遇到风浪也能继续航行——请记住远洋船长们的选择。',
          '给自己留出时间冗余、财务冗余和技能退路，表面上看是“慢了一点”，实际上是在为自己购买最昂贵也最稀缺的资产：长期留在牌桌上的资格。',
        ],
      },
    ],
    perspectives: [
      {
        viewpoint: '短期效率视角',
        summary: '只计算里程、耗时与显性支出，容易把“还没出事”误认为“绝对安全”。',
      },
      {
        viewpoint: '长期韧性视角',
        summary: '愿意支付合理的冗余溢价，把最坏情况锁死在可承受范围内，保证系统持续运转。',
      },
    ],
    lifeInsights: [
      {
        principle: '1. 区分“慢”与“脆弱”：慢路往往比脆路更省时间',
        reflection: '一次毁灭性的返工或判断失误，耗费的时间远超从一开始就走稳健路线所需的额外投入。',
      },
      {
        principle: '2. 永远不要把所有规划建立在“一切顺利”的前提上',
        reflection: '无论职业选择还是家庭财务，都问自己一句：如果外部环境突然打七折，我现在的结构还能正常运转吗？',
      },
      {
        principle: '3. 可预期的推进，胜过不可控的暴走',
        reflection: '每天稳步积累 1% 且能坚持五年的人，几乎必然跑赢靠运气博弈、却随时可能中断的人。',
      },
    ],
    reflectionQuestions: [
      '回想过去三年你走过最弯的一段路，当时是不是源于一个“看似最省事的捷径”？',
      '在目前的工作与生活安排中，你为意外和变化留出了多少“安全航道”？',
      '有哪些虽然见效慢、但确定性极高的事情，值得你从本周开始长期投入？',
    ],
    sources: [
      { title: 'UNCTAD Maritime Transport & Red Sea Rerouting Insights', url: 'https://unctad.org/topic/transport-and-trade-logistics/review-of-maritime-transport', publisher: 'UNCTAD' },
    ],
  },
];

export function seedSampleIssue(publicDir = PUBLIC_DIR) {
  const dataPath = path.join(publicDir, 'data', 'issues.json');
  const imagesDir = path.join(publicDir, 'images');
  fs.mkdirSync(path.dirname(dataPath), { recursive: true });
  fs.mkdirSync(imagesDir, { recursive: true });

  const today = new Date().toISOString().slice(0, 10);
  const articles = SAMPLE_ARTICLES.map((item) => {
    const cat = CATEGORY_MAP[item.categoryId];
    const realCoverFile = `${item.id}-cover.jpg`;
    const realCoverSource = path.join(PUBLIC_DIR, 'images', realCoverFile);
    const realCoverTarget = path.join(imagesDir, realCoverFile);
    let coverFile = `${item.id}-cover.svg`;
    const realInlineFile = `${item.id}-inline.jpg`;
    const realInlineSource = path.join(PUBLIC_DIR, 'images', realInlineFile);
    const realInlineTarget = path.join(imagesDir, realInlineFile);
    let inlineFile = `${item.id}-inline.svg`;

    if (fs.existsSync(realCoverTarget)) {
      coverFile = realCoverFile;
    } else if (fs.existsSync(realCoverSource)) {
      fs.copyFileSync(realCoverSource, realCoverTarget);
      coverFile = realCoverFile;
    } else {
      fs.writeFileSync(
        path.join(imagesDir, coverFile),
        createEditorialSvg({
          accent: cat.badgeColor,
          bg1: item.coverPalette.bg1,
          bg2: item.coverPalette.bg2,
          kicker: cat.englishName,
          region: item.region,
          motif: item.coverPalette.motif,
        }),
        'utf8'
      );
    }

    if (fs.existsSync(realInlineTarget)) {
      inlineFile = realInlineFile;
    } else if (fs.existsSync(realInlineSource)) {
      fs.copyFileSync(realInlineSource, realInlineTarget);
      inlineFile = realInlineFile;
    } else {
      fs.writeFileSync(
        path.join(imagesDir, inlineFile),
        createEditorialSvg({
          accent: cat.badgeColor,
          bg1: item.inlinePalette.bg1,
          bg2: item.inlinePalette.bg2,
          kicker: `${cat.name} · EDITORIAL SCENE`,
          region: item.kicker,
          motif: item.inlinePalette.motif,
        }),
        'utf8'
      );
    }

    const { coverPalette, inlinePalette, ...clean } = item;
    return {
      ...clean,
      categoryName: cat.name,
      categoryEnglish: cat.englishName,
      badgeColor: cat.badgeColor,
      isDeepReading: cat.isDeepReading,
      publishedAt: new Date().toISOString(),
      coverImage: `images/${coverFile}`,
      inlineImage: `images/${inlineFile}`,
      interactionId: null,
    };
  });

  const issue = {
    id: `issue-${today}-1`,
    issueNumber: 1,
    date: today,
    title: '视界周刊 · 创刊示例期',
    subtitle: '五大板块全覆盖：国际现场、科技商业、社会人文、科学探索与「深度阅读」人生思辨',
    createdAt: new Date().toISOString(),
    isSample: true,
    articles,
  };

  fs.writeFileSync(dataPath, JSON.stringify({ issues: [issue] }, null, 2), 'utf8');
  console.log(`[✓] 已生成包含 ${articles.length} 篇图文深度长文的示例期刊: ${dataPath}`);
  return issue;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  seedSampleIssue();
}

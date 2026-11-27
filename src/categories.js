/**
 * 杂志大板块与细分频道配置（先大类、再细分）
 */

export const MAGAZINE_CATEGORIES = [
  {
    id: 'world',
    name: '时政与财经',
    englishName: 'WORLD & MARKETS',
    badgeColor: '#B3261E',
    subcategories: ['国际地缘', '宏观经济', '全球市场', '产业政策'],
    description: '涵盖国际局势、地缘政治、全球央行周期、供应链与宏观财经脉动',
    defaultTopics: '全球近期具有深远影响的地缘政治、国际经贸协定、利率周期或产业链重塑事件',
    photoStyle:
      'Editorial documentary photojournalism in the style of The Economist and Financial Times, natural dramatic lighting, architectural or port realism, rich atmospheric depth, 35mm lens, no text or watermarks',
    isDeepReading: false,
  },
  {
    id: 'tech',
    name: '科技与科学',
    englishName: 'TECH & SCIENCE',
    badgeColor: '#1D4ED8',
    subcategories: ['人工智能', '前沿商业', '基础科学', '气候生态'],
    description: '涵盖 AI 与算力基建、半导体、能源转型、生命科学与基础研究前沿',
    defaultTopics: '近期全球科技产业、人工智能基础设施、能源转型、生命科学或基础研究的真实进展',
    photoStyle:
      'Modern editorial magazine photography in the style of Bloomberg Businessweek and National Geographic, sleek laboratory or industrial lighting, crisp detail, realistic documentary tone, no text or logos',
    isDeepReading: false,
  },
  {
    id: 'entertainment',
    name: '娱乐与文化',
    englishName: 'ENTERTAINMENT & CULTURE',
    badgeColor: '#4F46E5',
    subcategories: ['PC与主机游戏', '电影与剧集', '建筑与设计', '音乐演出'],
    description: '涵盖 PC 与主机游戏工业、独立游戏、全球电影佳作、建筑空间与当代设计',
    defaultTopics: '近期全球 PC 与主机游戏大作或独立游戏、国际电影节佳作、建筑改造或文化设计现象',
    photoStyle:
      'Atmospheric cultural magazine photography in the style of Edge Magazine, Sight & Sound and Monocle, moody studio or cinema lighting, authentic hardware or architectural detail, 35mm film grain, no text or logos',
    isDeepReading: false,
  },
  {
    id: 'society',
    name: '社会与生活',
    englishName: 'SOCIETY & LIVING',
    badgeColor: '#7C3AED',
    subcategories: ['城市观察', '工作与教育', '代际观念', '生活方式'],
    description: '涵盖世界各地的城市切片、工作方式变革、教育转型与日常人文观察',
    defaultTopics: '近期世界各地正在发生的社会结构变化、城市生活实验、教育或劳动观念转型',
    photoStyle:
      'Intimate human-interest photojournalism in the style of New York Times Magazine and Monocle, warm natural window or street light, candid authentic atmosphere, 50mm documentary photography, no text',
    isDeepReading: false,
  },
  {
    id: 'deep-reading',
    name: '深度阅读',
    englishName: 'DEEP REFLECTION',
    badgeColor: '#92400E',
    subcategories: ['长篇非虚构', '时代思辨', '人生经验'],
    description: '每期一篇扎实长文：穿透具体事件，还原现场与底层逻辑，提炼可带走的人生经验',
    defaultTopics: '挑选一件近期全球范围内值得深思的真实事件、行业转折或社会现象，进行长篇叙事剖析与人生经验提炼',
    photoStyle:
      'Contemplative fine-art editorial photography in the style of Aeon Magazine and The New Yorker photo essays, quiet poetic light and shadow, symbolic everyday object or landscape, timeless film grain, no text',
    isDeepReading: true,
  },
];

export const CATEGORY_MAP = Object.fromEntries(
  MAGAZINE_CATEGORIES.map((cat) => [cat.id, cat])
);

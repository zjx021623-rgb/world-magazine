import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import { loadEnvFile } from './env.js';

export const ARTICLE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    subCategory: {
      type: 'string',
      description: '所属大板块下的具体细分频道（例如：PC与主机游戏 / 国际地缘 / 宏观经济 / 人工智能 / 电影与剧集 / 城市观察）',
    },
    kicker: {
      type: 'string',
      description: '简短的杂志栏目眉题（例如：欧洲能源现场 / 游戏工业观察 / 长篇非虚构），4-10字',
    },
    title: {
      type: 'string',
      description: '具有新闻杂志质感的中文主标题，凝练有张力，12-28字',
    },
    deck: {
      type: 'string',
      description: '副标题/导语摘要，交代核心冲突、看点或思考切入点，35-80字',
    },
    region: {
      type: 'string',
      description: '涉及的主要国家或地区（如：德国·柏林 / 日本·东京 / 全球）',
    },
    readingMinutes: {
      type: 'integer',
      description: '预计深度阅读所需分钟数（普通板块 6-9 分钟，深度阅读长文 12-18 分钟）',
    },
    pullQuote: {
      type: 'string',
      description: '一句最具杂志质感与思想锋芒的核心摘录金句（20-55字）',
    },
    keyFacts: {
      type: 'array',
      description: '关键事实、数据坐标或背景脉络速览（3 条简洁干练的要点）',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string', description: '短标签（例如：关键节点 / 核心数据 / 行业转折）' },
          detail: { type: 'string', description: '具体事实与语境说明' },
        },
        required: ['label', 'detail'],
      },
    },
    sections: {
      type: 'array',
      description: '正文分节：普通板块 3 到 4 个小节（每节 350-550 字）；深度阅读板块必须写足 5 到 6 个有文学性与思辨纵深的长章节（每节 500-750 字）',
      items: {
        type: 'object',
        properties: {
          heading: { type: 'string', description: '章节小标题' },
          paragraphs: {
            type: 'array',
            items: { type: 'string' },
            description: '本节的 2-4 个自然段，有事实、有细节、有分析',
          },
        },
        required: ['heading', 'paragraphs'],
      },
    },
    perspectives: {
      type: 'array',
      description: '多方视角或不同地区的立场对照（2-3 条）',
      items: {
        type: 'object',
        properties: {
          viewpoint: { type: 'string', description: '视角主体（如：当地产业界 / 国际监管者 / 普通劳动者）' },
          summary: { type: 'string', description: '该视角下的核心判断与关切' },
        },
        required: ['viewpoint', 'summary'],
      },
    },
    lifeInsights: {
      type: 'array',
      description: '人生经验与心智启示（深度阅读板块必含 3 条高质量经验；其他板块可给出 1-2 条可迁移认知收获）',
      items: {
        type: 'object',
        properties: {
          principle: { type: 'string', description: '提炼出的原则/心智模型标题' },
          reflection: { type: 'string', description: '结合该事件的具体思考与对个人生活/工作的启发' },
        },
        required: ['principle', 'reflection'],
      },
    },
    reflectionQuestions: {
      type: 'array',
      items: { type: 'string' },
      description: '留给读者的 2-3 个深度自省或延展思考问题',
    },
    coverImageCaption: {
      type: 'string',
      description: '杂志封面配图的中文图注（新闻图说口吻，15-35字）',
    },
    coverImagePrompt: {
      type: 'string',
      description: 'English prompt for generating the 16:9 magazine cover photojournalism image (scene, lighting, composition, mood; no text/words in image)',
    },
    inlineImageCaption: {
      type: 'string',
      description: '正文插图的中文图注（15-35字）',
    },
    inlineImagePrompt: {
      type: 'string',
      description: 'English prompt for generating a second 16:9 inline editorial photograph showing another angle, human detail, or conceptual scene of the story (no text/words)',
    },
    sources: {
      type: 'array',
      description: '参考的一手报道或背景资料列表',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          url: { type: 'string' },
          publisher: { type: 'string' },
        },
        required: ['title', 'url'],
      },
    },
  },
  required: [
    'kicker',
    'title',
    'deck',
    'region',
    'readingMinutes',
    'sections',
    'perspectives',
    'lifeInsights',
    'reflectionQuestions',
    'coverImageCaption',
    'coverImagePrompt',
    'inlineImageCaption',
    'inlineImagePrompt',
    'sources',
  ],
};

export function createGeminiClient() {
  loadEnvFile();
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error('缺少有效的 GEMINI_API_KEY 环境变量，请先在 .env 或系统环境中配置。');
  }
  return new GoogleGenAI({ apiKey });
}

/**
 * 容错提取模型返回的 JSON 对象
 */
export function parseEditorialJson(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('模型未返回有效文本内容。');
  }
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fencedMatch) {
      return JSON.parse(fencedMatch[1].trim());
    }
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('无法将模型输出解析为 JSON。');
  }
}

/**
 * 从 Interaction steps 中提取 Google Search / URL Context 的引用注解
 */
export function extractCitationsFromInteraction(interaction) {
  const citations = [];
  const seenUrls = new Set();
  for (const step of interaction?.steps || []) {
    if (step.type !== 'model_output') continue;
    for (const block of step.content || []) {
      if (block.type !== 'text') continue;
      for (const ann of block.annotations || []) {
        if (ann.type === 'url_citation' && ann.url && !seenUrls.has(ann.url)) {
          seenUrls.add(ann.url);
          citations.push({
            title: ann.title || ann.url,
            url: ann.url,
            publisher: safeHostname(ann.url),
          });
        }
      }
    }
  }
  return citations;
}

function safeHostname(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'Web Source';
  }
}

function buildArticlePrompt(category, options = {}) {
  const today = options.dateLabel || new Date().toISOString().slice(0, 10);
  const customTopic = options.customTopic ? `\n指定选题方向：${options.customTopic}` : '';

  if (category.isDeepReading) {
    return `今天是 ${today}。你是高端中文思想与新闻杂志《视界周刊》的主笔，正在撰写【${category.name}】镇刊长文专栏。

任务目标：
1. 先使用 Google Search 搜索近期（近几周内）全球范围内正在发生、且具有普遍人性或时代隐喻意义的真实事件、社会变化或跨国趋势（避免国内娱乐八卦与空洞鸡汤）。${customTopic}
2. 若找到优质原文报道，可结合 URL Context 深入阅读细节，确保事实准确、时间线清晰。
3. 请写一篇真正耐读的**长篇非虚构思辨特稿（5 到 6 个完整章节，总字数 3200-4500 字，readingMinutes 设为 12-16）**，重点不是播报新闻，而是穿透事件、剖析结构与提炼人生经验：
   - 第 1 节：具象现场与切面（用细节、人物或真实数据把读者带入现场）；
   - 第 2 节：历史纵深与周期对照（把这件事放进十年或更长周期里看，寻找隐秘的对照）；
   - 第 3 节：表象之下的系统结构（背后的经济学、心理学、技术演进或制度博弈）；
   - 第 4 节：反直觉的代价与盲区（拆解多数人为什么容易在此处做出错误直觉判断）；
   - 第 5 节（及第 6 节）：普通人可带走的人生经验与行动坐标系（诚实、克制、可执行的心智模型，不熬鸡汤）。
4. 务必填写 pullQuote（最具穿透力的一句杂志摘录）、keyFacts（3 条关键事实或思考锚点）、perspectives（3 个不同维度的对照视角）、lifeInsights（3-4 条最凝练的“人生经验卡片”）、reflectionQuestions（3-4 个值得夜间静思的问题）。
5. 构思两张配图提示词（英文）：风格参考 ${category.photoStyle}。不要出现任何文字、水印或字母。

请严格按 JSON Schema 输出完整内容。`;
  }

  return `今天是 ${today}。你是国际新闻杂志《视界周刊》的资深编辑，正在撰写【${category.name}】大板块下的深度特稿（可选细分频道：${(category.subcategories || []).join(' / ')}）。
栏目定位：${category.description}
选材参考：${category.defaultTopics}${customTopic}

采编要求：
1. 必须先使用 Google Search 检索近期世界各地真实发生的重要事件或深层趋势（优先关注非单一语种、能拓宽中文读者视野的真实议题）；如有具体深度报道链接，可使用 URL Context 读取原文细节。
2. **把篇幅真正花在“正文叙事与事实展开”上，不要写成干巴巴的要点总结！**
   - 写一篇扎实、有现场感、有故事线和具体人物/数据/历史脉络的杂志特稿（**4 个完整小节，每节 3-4 个自然段，正文总字数 2200-3200 字**，readingMinutes 设为 7-10）；
   - 务必在 subCategory 字段填入最匹配的细分频道名（如 ${category.subcategories?.[0] || category.name}）；
   - 用具体的场景、时间线、细节对比展开论述，让读者像在读《经济学人》《纽约客》或《Edge》特稿一样沉浸；
   - pullQuote（1 句核心金句）与 keyFacts（2-3 条背景锚点）仅作辅助速览；perspectives（2 条视角对照）和 lifeInsights（1 条简短认知收获即可，避免说教）。
3. 构思两张配图提示词（英文），分别是文章封面图（coverImagePrompt）和文内第二视角插图（inlineImagePrompt），视觉风格为：${category.photoStyle}。切勿在图片提示词中要求出现文字或招牌。

请严格按 JSON Schema 输出完整内容。`;
}

/**
 * 使用 gemini-4-hydrogen + Google Search + URL Context 生成单篇杂志深度长文
 */
export async function generateSectionArticle(ai, category, options = {}) {
  const model = options.model || 'gemini-4-hydrogen';
  const prompt = buildArticlePrompt(category, options);

  const interaction = await ai.interactions.create({
    model,
    input: prompt,
    tools: [{ type: 'google_search' }, { type: 'url_context' }],
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: ARTICLE_JSON_SCHEMA,
    },
  });

  const parsed = parseEditorialJson(interaction.output_text);
  const groundedCitations = extractCitationsFromInteraction(interaction);
  const mergedSources = mergeSources(parsed.sources || [], groundedCitations);

  return {
    ...parsed,
    categoryId: category.id,
    categoryName: category.name,
    categoryEnglish: category.englishName,
    badgeColor: category.badgeColor,
    isDeepReading: Boolean(category.isDeepReading),
    interactionId: interaction.id,
    sources: mergedSources,
  };
}

function mergeSources(modelSources, groundedCitations) {
  const result = [];
  const seen = new Set();
  for (const src of [...groundedCitations, ...modelSources]) {
    if (!src || !src.url || !/^https?:\/\//i.test(src.url)) continue;
    if (seen.has(src.url)) continue;
    seen.add(src.url);
    result.push({
      title: src.title || safeHostname(src.url),
      url: src.url,
      publisher: src.publisher || safeHostname(src.url),
    });
  }
  return result.slice(0, 6);
}

/**
 * 从 image interaction 响应中安全提取图片二进制和 MIME 类型
 */
export function extractGeneratedImage(interaction) {
  if (interaction?.output_image?.data) {
    return {
      data: interaction.output_image.data,
      mimeType: interaction.output_image.mime_type || 'image/png',
    };
  }
  for (const step of interaction?.steps || []) {
    if (step.type !== 'model_output') continue;
    for (const block of step.content || []) {
      if (block.type === 'image' && block.data) {
        return {
          data: block.data,
          mimeType: block.mime_type || 'image/png',
        };
      }
    }
  }
  return null;
}

/**
 * 从 HTML meta 标签中提取真实新闻配图 URL（og:image / twitter:image）
 */
export function extractMetaImageUrls(html, baseUrl) {
  if (!html || typeof html !== 'string') return [];
  const candidates = [];
  const patterns = [
    /<meta[^>]+(?:property|name)=["'](?:og:image|og:image:secure_url|twitter:image|twitter:image:src)["'][^>]+content=["']([^"']+)["']/gi,
    /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|og:image:secure_url|twitter:image|twitter:image:src)["']/gi,
  ];
  for (const regex of patterns) {
    let match;
    while ((match = regex.exec(html)) !== null) {
      try {
        const resolved = new URL(match[1].trim(), baseUrl).href;
        if (/^https?:\/\//i.test(resolved) && !candidates.includes(resolved)) {
          candidates.push(resolved);
        }
      } catch {
        // ignore invalid URL
      }
    }
  }
  return candidates;
}

/**
 * 优先从信息源 URL 抓取真实配图并保存到本地，抓不到时再由调用方回退到 AI 生图
 */
export async function fetchRealImagesFromSources(sources, outputPrefix, maxImages = 2) {
  const saved = [];
  const seenImgUrls = new Set();

  for (const src of sources || []) {
    if (saved.length >= maxImages) break;
    if (!src?.url || !/^https?:\/\//i.test(src.url)) continue;

    try {
      const pageRes = await fetch(src.url, {
        headers: { 'User-Agent': 'WorldDispatchBot/1.0 (+editorial-fetch)' },
        signal: AbortSignal.timeout(6000),
      });
      if (!pageRes.ok) continue;
      const html = await pageRes.text();
      const imgUrls = extractMetaImageUrls(html, src.url);

      for (const imgUrl of imgUrls) {
        if (saved.length >= maxImages) break;
        if (seenImgUrls.has(imgUrl)) continue;
        seenImgUrls.add(imgUrl);

        try {
          const imgRes = await fetch(imgUrl, {
            headers: { 'User-Agent': 'WorldDispatchBot/1.0' },
            signal: AbortSignal.timeout(8000),
          });
          if (!imgRes.ok) continue;
          const mime = (imgRes.headers.get('content-type') || '').toLowerCase();
          if (!mime.startsWith('image/') || mime.includes('svg')) continue;

          const buf = Buffer.from(await imgRes.arrayBuffer());
          if (buf.length < 10 * 1024) continue; // 过滤过小的追踪像素或图标

          const ext = mime.includes('png') ? '.png' : mime.includes('webp') ? '.webp' : '.jpg';
          const suffix = saved.length === 0 ? '-cover' : '-inline';
          const finalPath = `${outputPrefix}${suffix}${ext}`;
          fs.mkdirSync(path.dirname(finalPath), { recursive: true });
          fs.writeFileSync(finalPath, buf);
          saved.push({ filePath: finalPath, fileName: path.basename(finalPath), sourceUrl: imgUrl });
        } catch {
          // try next image candidate
        }
      }
    } catch {
      // try next source URL
    }
  }

  return saved;
}

/**
 * 使用 gemini-nano-banana-2.1 生成新闻杂志配图并写入文件
 */
export async function generateEditorialImage(ai, prompt, outputPathWithoutExt, options = {}) {
  const model = options.imageModel || 'gemini-nano-banana-2.1';
  const requestBody = {
    model,
    input: prompt,
    response_format: {
      type: 'image',
      aspect_ratio: options.aspectRatio || '16:9',
      image_size: options.imageSize || '1K',
    },
  };

  if (options.groundWithSearch) {
    requestBody.tools = [
      {
        type: 'google_search',
        search_types: ['web_search', 'image_search'],
      },
    ];
  }

  const interaction = await ai.interactions.create(requestBody);
  const image = extractGeneratedImage(interaction);
  if (!image) {
    throw new Error('图像生成模型未返回图片数据。');
  }

  const ext = image.mimeType.includes('jpeg') || image.mimeType.includes('jpg')
    ? '.jpg'
    : image.mimeType.includes('webp')
      ? '.webp'
      : '.png';

  const finalPath = `${outputPathWithoutExt}${ext}`;
  fs.mkdirSync(path.dirname(finalPath), { recursive: true });
  fs.writeFileSync(finalPath, Buffer.from(image.data, 'base64'));

  return {
    filePath: finalPath,
    fileName: path.basename(finalPath),
    mimeType: image.mimeType,
  };
}

/**
 * 在文章内基于 previous_interaction_id 进行有状态深度追问
 */
export async function askArticleFollowUp(ai, previousInteractionId, question, articleContext = {}) {
  const prompt = previousInteractionId
    ? `针对刚才这篇文章，读者继续追问：\n${question}\n\n请用中文给出深入、客观、有洞察的解答（如需核实新事实可使用 Google Search）。`
    : `以下是文章背景：\n标题：${articleContext.title || ''}\n摘要：${articleContext.deck || ''}\n\n读者提问：${question}\n请用中文给出深入、客观、有洞察的解答。`;

  const payload = {
    model: 'gemini-4-hydrogen',
    input: prompt,
    tools: [{ type: 'google_search' }],
  };
  if (previousInteractionId) {
    payload.previous_interaction_id = previousInteractionId;
  }

  const interaction = await ai.interactions.create(payload);
  return {
    answer: interaction.output_text || '',
    interactionId: interaction.id,
    citations: extractCitationsFromInteraction(interaction),
  };
}

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { MAGAZINE_CATEGORIES, CATEGORY_MAP } from './categories.js';
import {
  createGeminiClient,
  generateSectionArticle,
  generateEditorialImage,
  fetchRealImagesFromSources,
} from './gemini-editorial.js';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const DATA_PATH = path.join(PUBLIC_DIR, 'data', 'issues.json');
const IMAGES_DIR = path.join(PUBLIC_DIR, 'images');

export function loadIssuesStore(dataPath = DATA_PATH) {
  if (!fs.existsSync(dataPath)) {
    return { issues: [] };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    if (Array.isArray(parsed?.issues)) return parsed;
  } catch {
    // ignore corrupted file and start fresh
  }
  return { issues: [] };
}

export function saveIssuesStore(store, dataPath = DATA_PATH) {
  fs.mkdirSync(path.dirname(dataPath), { recursive: true });
  fs.writeFileSync(dataPath, JSON.stringify(store, null, 2), 'utf8');
}

function slugifyId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * 为指定栏目生成一篇带双配图（封面 + 文内图）的完整杂志文章
 */
export async function generateFullArticleWithImages(ai, category, options = {}) {
  const imagesDir = options.imagesDir || IMAGES_DIR;
  const article = await generateSectionArticle(ai, category, options);
  const articleId = slugifyId(category.id);

  let coverImage = '';
  let inlineImage = '';

  if (!options.skipImages) {
    // 1. 优先从信息源抓取真实新闻图片（最多 2 张：封面 + 正文插图）
    try {
      const sourceImages = await fetchRealImagesFromSources(
        article.sources,
        path.join(imagesDir, articleId),
        2
      );
      if (sourceImages[0]) coverImage = `images/${sourceImages[0].fileName}`;
      if (sourceImages[1]) inlineImage = `images/${sourceImages[1].fileName}`;
    } catch (err) {
      console.warn(`[!] 信息源抓图失败 (${category.id}): ${err.message}`);
    }

    // 2. 信息源没有足够图片时，使用 AI 生成补齐封面图与正文插图
    if (!coverImage) {
      try {
        const coverResult = await generateEditorialImage(
          ai,
          `${article.coverImagePrompt}. ${category.photoStyle}`,
          path.join(imagesDir, `${articleId}-cover`),
          {
            aspectRatio: '16:9',
            imageSize: '1K',
            groundWithSearch: !category.isDeepReading,
          }
        );
        coverImage = `images/${coverResult.fileName}`;
      } catch (err) {
        console.warn(`[!] 封面图生成失败 (${category.id}): ${err.message}`);
      }
    }

    if (!inlineImage) {
      try {
        const inlineResult = await generateEditorialImage(
          ai,
          `${article.inlineImagePrompt}. ${category.photoStyle}`,
          path.join(imagesDir, `${articleId}-inline`),
          {
            aspectRatio: '16:9',
            imageSize: '1K',
            groundWithSearch: false,
          }
        );
        inlineImage = `images/${inlineResult.fileName}`;
      } catch (err) {
        console.warn(`[!] 文内插图生成失败 (${category.id}): ${err.message}`);
      }
    }
  }

  return {
    id: articleId,
    publishedAt: new Date().toISOString(),
    ...article,
    coverImage,
    inlineImage,
  };
}

/**
 * 生成完整一期《视界周刊》并写入 public/data/issues.json
 */
export async function generateMagazineIssue(options = {}) {
  const ai = options.ai || createGeminiClient();
  const dataPath = options.dataPath || DATA_PATH;
  const imagesDir = options.imagesDir || IMAGES_DIR;
  const targetIds = Array.isArray(options.sectionIds) && options.sectionIds.length > 0
    ? options.sectionIds
    : MAGAZINE_CATEGORIES.map((c) => c.id);

  const categories = targetIds
    .map((id) => CATEGORY_MAP[id])
    .filter(Boolean);

  if (categories.length === 0) {
    throw new Error('未找到有效的杂志栏目。');
  }

  const today = options.dateLabel || new Date().toISOString().slice(0, 10);
  const store = loadIssuesStore(dataPath);
  const nextIssueNumber = store.issues.length > 0
    ? Math.max(...store.issues.map((i) => Number(i.issueNumber) || 0)) + 1
    : 1;

  console.log(`[*] 开始编撰《视界周刊》第 ${nextIssueNumber} 期 (${today})，共 ${categories.length} 个板块...`);

  const articles = [];
  for (const cat of categories) {
    console.log(`  -> 正在采编 [${cat.name}] ...`);
    const article = await generateFullArticleWithImages(ai, cat, {
      dateLabel: today,
      customTopic: options.customTopic,
      skipImages: options.skipImages,
      imagesDir,
    });
    articles.push(article);
    console.log(`  [✓] 完成：${article.title}`);
  }

  const issue = {
    id: `issue-${today}-${nextIssueNumber}`,
    issueNumber: nextIssueNumber,
    date: today,
    title: options.issueTitle || `视界周刊 · 第 ${nextIssueNumber} 期`,
    subtitle: options.issueSubtitle || '全球现场、PC与主机游戏、财经人文与深度长文思辨',
    createdAt: new Date().toISOString(),
    articles,
  };

  store.issues.unshift(issue);
  saveIssuesStore(store, dataPath);
  console.log(`[✓] 已保存期刊至 ${dataPath}`);
  return issue;
}

function parseCliArgs(argv) {
  const parsed = { sectionIds: [], customTopic: '', skipImages: false };
  for (const arg of argv) {
    if (arg.startsWith('--sections=')) {
      parsed.sectionIds = arg
        .slice('--sections='.length)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (arg.startsWith('--topic=')) {
      parsed.customTopic = arg.slice('--topic='.length).trim();
    } else if (arg === '--skip-images') {
      parsed.skipImages = true;
    }
  }
  return parsed;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const cli = parseCliArgs(process.argv.slice(2));
  generateMagazineIssue(cli).catch((err) => {
    console.error('[x] 生成期刊失败:', err.message);
    process.exitCode = 1;
  });
}

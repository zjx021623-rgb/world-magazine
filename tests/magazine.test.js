import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { MAGAZINE_CATEGORIES, CATEGORY_MAP } from '../src/categories.js';
import { parseEditorialJson, extractCitationsFromInteraction, extractMetaImageUrls } from '../src/gemini-editorial.js';
import { seedSampleIssue } from '../src/seed-sample.js';
import { buildStaticSite } from '../src/build-static.js';
import { createMagazineServer } from '../server.js';

test('杂志板块包含五大分级板块且娱乐与文化涵盖PC与主机游戏', () => {
  const ids = MAGAZINE_CATEGORIES.map((c) => c.id);
  assert.deepEqual(ids, ['world', 'tech', 'entertainment', 'society', 'deep-reading']);
  assert.ok(CATEGORY_MAP['entertainment'].subcategories.includes('PC与主机游戏'));
  assert.equal(CATEGORY_MAP['deep-reading'].isDeepReading, true);
  assert.equal(CATEGORY_MAP['deep-reading'].name, '深度阅读');
});

test('parseEditorialJson 可兼容代码块包裹并提取 JSON', () => {
  const raw = '```json\n{"title":"测试标题","readingMinutes":7}\n```';
  const parsed = parseEditorialJson(raw);
  assert.equal(parsed.title, '测试标题');
  assert.equal(parsed.readingMinutes, 7);
});

test('extractMetaImageUrls 可提取 og:image 与 twitter:image 并解析相对路径', () => {
  const html = `
    <html><head>
      <meta property="og:image" content="/assets/hero.jpg" />
      <meta name="twitter:image" content="https://cdn.example.com/photo.png" />
    </head></html>
  `;
  const urls = extractMetaImageUrls(html, 'https://news.example.com/story/1');
  assert.deepEqual(urls, [
    'https://news.example.com/assets/hero.jpg',
    'https://cdn.example.com/photo.png',
  ]);
});

test('extractCitationsFromInteraction 可提取并去重 Google Search 引用', () => {
  const fakeInteraction = {
    steps: [
      {
        type: 'model_output',
        content: [
          {
            type: 'text',
            text: '正文内容',
            annotations: [
              { type: 'url_citation', title: 'Reuters Report', url: 'https://www.reuters.com/world/demo' },
              { type: 'url_citation', title: 'Duplicate', url: 'https://www.reuters.com/world/demo' },
            ],
          },
        ],
      },
    ],
  };
  const citations = extractCitationsFromInteraction(fakeInteraction);
  assert.equal(citations.length, 1);
  assert.equal(citations[0].publisher, 'reuters.com');
});

test('seedSampleIssue、buildStaticSite 与 HTTP 服务可完整工作', async () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'world-mag-test-'));
  const tmpPublic = path.join(tmpRoot, 'public');
  const tmpDist = path.join(tmpRoot, 'dist');

  fs.mkdirSync(tmpPublic, { recursive: true });
  for (const file of ['index.html', 'styles.css', 'app.js', 'manifest.json', 'sw.js', 'icon.svg']) {
    fs.copyFileSync(path.resolve('public', file), path.join(tmpPublic, file));
  }

  const issue = seedSampleIssue(tmpPublic);
  assert.equal(issue.articles.length, 8);
  const deepArticle = issue.articles.find((a) => a.categoryId === 'deep-reading');
  assert.ok(deepArticle.sections.length >= 5, '深度阅读应为 5 节以上长文');
  for (const art of issue.articles) {
    const coverPath = path.join(tmpPublic, art.coverImage);
    const inlinePath = path.join(tmpPublic, art.inlineImage);
    assert.ok(fs.existsSync(coverPath), `缺少封面图: ${art.coverImage}`);
    assert.ok(fs.existsSync(inlinePath), `缺少文内图: ${art.inlineImage}`);
    if (art.coverImage.endsWith('.svg')) {
      const coverSvg = fs.readFileSync(coverPath, 'utf8');
      assert.ok(!/&(?!amp;|lt;|gt;|quot;|apos;)/.test(coverSvg), `SVG 含未转义 &: ${art.coverImage}`);
    }
  }

  const { fileCount } = buildStaticSite(tmpPublic, tmpDist);
  assert.ok(fileCount >= 16);
  assert.ok(fs.existsSync(path.join(tmpDist, 'data', 'issues.json')));

  const server = createMagazineServer({ publicDir: tmpPublic, port: 0 });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const htmlRes = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(htmlRes.status, 200);
    const htmlText = await htmlRes.text();
    assert.match(htmlText, /视界周刊/);

    const issuesRes = await fetch(`http://127.0.0.1:${port}/api/issues`);
    assert.equal(issuesRes.status, 200);
    const issuesJson = await issuesRes.json();
    assert.equal(issuesJson.issues[0].articles.length, 8);

    const statusRes = await fetch(`http://127.0.0.1:${port}/api/status`);
    assert.equal(statusRes.status, 200);
    const statusJson = await statusRes.json();
    assert.equal(statusJson.categories.length, 5);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import { loadEnvFile } from './src/env.js';
import { MAGAZINE_CATEGORIES, CATEGORY_MAP } from './src/categories.js';
import {
  createGeminiClient,
  askArticleFollowUp,
} from './src/gemini-editorial.js';
import {
  loadIssuesStore,
  saveIssuesStore,
  generateMagazineIssue,
  generateFullArticleWithImages,
} from './src/generate-issue.js';

loadEnvFile();

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const DATA_PATH = path.join(PUBLIC_DIR, 'data', 'issues.json');
const IMAGES_DIR = path.join(PUBLIC_DIR, 'images');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

async function readJsonBody(req, maxBytes = 1024 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) {
      throw new Error('请求体过大');
    }
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString('utf8').trim();
  return text ? JSON.parse(text) : {};
}

export function getLanUrls(port) {
  const urls = [];
  const interfaces = os.networkInterfaces();
  for (const entries of Object.values(interfaces)) {
    for (const info of entries || []) {
      if (info.family === 'IPv4' && !info.internal) {
        urls.push(`http://${info.address}:${port}`);
      }
    }
  }
  return urls;
}

export function createMagazineServer(options = {}) {
  const publicDir = options.publicDir || PUBLIC_DIR;
  const dataPath = options.dataPath || path.join(publicDir, 'data', 'issues.json');
  const imagesDir = options.imagesDir || path.join(publicDir, 'images');
  let generationInFlight = false;

  return http.createServer(async (req, res) => {
    try {
      const reqUrl = new URL(req.url || '/', 'http://localhost');
      const pathname = decodeURIComponent(reqUrl.pathname);

      if (pathname === '/api/status' && req.method === 'GET') {
        const hasKey = Boolean(
          process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here'
        );
        const port = Number(options.port || process.env.PORT || 3456);
        return sendJson(res, 200, {
          ok: true,
          geminiConfigured: hasKey,
          generationInFlight,
          lanUrls: getLanUrls(port),
          categories: MAGAZINE_CATEGORIES,
        });
      }

      if (pathname === '/api/issues' && req.method === 'GET') {
        return sendJson(res, 200, loadIssuesStore(dataPath));
      }

      if (pathname === '/api/generate' && req.method === 'POST') {
        if (generationInFlight) {
          return sendJson(res, 409, { error: '编辑部正在采编新一期杂志，请稍候片刻再试。' });
        }
        const body = await readJsonBody(req);
        const sectionIds = Array.isArray(body.sections) ? body.sections : [];
        generationInFlight = true;
        try {
          const issue = await generateMagazineIssue({
            sectionIds,
            customTopic: typeof body.topic === 'string' ? body.topic.trim() : '',
            skipImages: Boolean(body.skipImages),
            dataPath,
            imagesDir,
          });
          return sendJson(res, 200, { ok: true, issue });
        } finally {
          generationInFlight = false;
        }
      }

      if (pathname === '/api/custom' && req.method === 'POST') {
        if (generationInFlight) {
          return sendJson(res, 409, { error: '当前已有生成任务在进行中，请稍候。' });
        }
        const body = await readJsonBody(req);
        const category = CATEGORY_MAP[body.categoryId] || CATEGORY_MAP['deep-reading'];
        const topic = typeof body.topic === 'string' ? body.topic.trim() : '';
        if (!topic) {
          return sendJson(res, 400, { error: '请输入你想深度阅读的话题或全球事件。' });
        }

        generationInFlight = true;
        try {
          const ai = createGeminiClient();
          const article = await generateFullArticleWithImages(ai, category, {
            customTopic: topic,
            imagesDir,
          });
          const store = loadIssuesStore(dataPath);
          if (store.issues.length === 0) {
            const today = new Date().toISOString().slice(0, 10);
            store.issues.push({
              id: `issue-${today}-1`,
              issueNumber: 1,
              date: today,
              title: '视界周刊 · 第 1 期',
              subtitle: '全球现场与深度思辨',
              createdAt: new Date().toISOString(),
              articles: [],
            });
          }
          store.issues[0].articles.unshift(article);
          saveIssuesStore(store, dataPath);
          return sendJson(res, 200, { ok: true, article });
        } finally {
          generationInFlight = false;
        }
      }

      if (pathname === '/api/followup' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const question = typeof body.question === 'string' ? body.question.trim() : '';
        if (!question) {
          return sendJson(res, 400, { error: '请输入你想追问的问题。' });
        }
        const ai = createGeminiClient();
        const result = await askArticleFollowUp(
          ai,
          body.interactionId || null,
          question,
          { title: body.title, deck: body.deck }
        );
        return sendJson(res, 200, { ok: true, ...result });
      }

      // 静态文件托管（防目录穿越）
      const relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      const resolvedPath = path.resolve(publicDir, relPath);
      if (!resolvedPath.startsWith(publicDir + path.sep) && resolvedPath !== publicDir) {
        res.writeHead(403);
        return res.end('Forbidden');
      }

      let targetFile = resolvedPath;
      if (!fs.existsSync(targetFile) || fs.statSync(targetFile).isDirectory()) {
        targetFile = path.join(publicDir, 'index.html');
      }

      const ext = path.extname(targetFile).toLowerCase();
      const mimeType = MIME_TYPES[ext] || 'application/octet-stream';
      res.writeHead(200, {
        'Content-Type': mimeType,
        'Cache-Control': ext === '.json' ? 'no-store' : 'public, max-age=300',
      });
      fs.createReadStream(targetFile).pipe(res);
    } catch (err) {
      console.error('[server error]', err);
      if (!res.headersSent) {
        sendJson(res, 500, { error: err.message || '服务器内部错误' });
      }
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 3456);
  const server = createMagazineServer({ port });
  server.listen(port, '0.0.0.0', () => {
    console.log('\n====================================================');
    console.log('  《视界周刊 · World Dispatch》已启动');
    console.log(`  本机访问:   http://localhost:${port}`);
    const lanUrls = getLanUrls(port);
    if (lanUrls.length > 0) {
      for (const url of lanUrls) {
        console.log(`  手机局域网: ${url}  (同一 Wi-Fi 下手机浏览器打开)`);
      }
    }
    console.log('====================================================\n');
  });
}

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const DIST_DIR = path.resolve(process.cwd(), 'dist');

function copyDirRecursive(srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

/**
 * 构建可部署到 GitHub Pages / Cloudflare Pages / Vercel 的纯静态版本
 */
export function buildStaticSite(publicDir = PUBLIC_DIR, distDir = DIST_DIR) {
  if (!fs.existsSync(publicDir)) {
    throw new Error(`未找到 public 目录: ${publicDir}`);
  }
  fs.rmSync(distDir, { recursive: true, force: true });
  copyDirRecursive(publicDir, distDir);

  const noJekyll = path.join(distDir, '.nojekyll');
  fs.writeFileSync(noJekyll, '');

  const fileCount = countFiles(distDir);
  console.log(`[✓] 静态杂志站点已构建到 ${distDir}（共 ${fileCount} 个文件），可直接部署到 GitHub Pages / Cloudflare Pages / Vercel。`);
  return { distDir, fileCount };
}

function countFiles(dir) {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      total += countFiles(path.join(dir, entry.name));
    } else {
      total += 1;
    }
  }
  return total;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  buildStaticSite();
}

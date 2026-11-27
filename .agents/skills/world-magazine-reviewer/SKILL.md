---
name: world-magazine-reviewer
description: >-
  Read-only quality, editorial, and code reviewer for 《视界周刊 · World Dispatch》.
  当用户说“审查”、“审校”、“质量检查”时触发；用于审计刊物内容深度、分级板块一致性、图片与静态资源、Service Worker/PWA 行为或发版前验收。
---

# World Dispatch 审校与质量审查规范

执行审查时保持**只读、客观、逐项核验**，不直接修改业务代码，只输出结构化审查报告与精确修复建议。

## 1. 刊物内容审查（Editorial Audit）
- **反“总结体”检查**：核查 `src/seed-sample.js` 与 `src/gemini-editorial.js` 的 Prompt/Schema，确保正文 `sections` 以具体场景、人物、时间线与因果叙事为主，而非干瘪的要点复述。
- **长文体量检查**：常规板块正文应保持扎实叙事（3–4 节以上），`deep-reading` 板块必须为 5 节以上的深度长文。
- **分级板块一致性**：确认 `src/categories.js`、`public/app.js`、`public/index.html` 的 5 大板块（`world`, `tech`, `entertainment`, `society`, `deep-reading`）及 `subcategories` 完全同步，且每篇文章的 `subCategory` 归属正确。

## 2. 媒体与静态资源审查（Assets & PWA）
- **真实图片与 XML 合法性**：检查 `public/data/issues.json` 引用的每张封面图/文内图文件存在；若存在 `.svg` 文件，核查无未转义的 `&` 等导致 XML 解析报错的字符。
- **缓存与打包同步**：核查 `public/sw.js` 缓存策略（应优先网络、离线回退）与 `public/index.html` 资源版本号，确认 `dist/` 与 `public/` 构建同步。

## 3. 工程与测试验收（Verification）
- 运行 `npm test` 确认全部单元测试通过。
- 若本地服务已启动，核查前端无控制台报错、栏目切换与文章阅读器交互正常。

## 4. 输出格式
按 **通过项 / 阻塞问题（Blocker）/ 优化建议（Polish）** 三段输出，每条问题附带具体文件路径与行号。

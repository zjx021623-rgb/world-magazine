# 技术架构 v0.1（提案）

## 最小技术栈
TypeScript + Node（确定受支持版本并锁定）+ Vite/React（组件化与移动端交互，最终在 P1 ADR 确认）+ CSS 设计变量；运行时 JSON Schema 验证器；Node 测试或 Vitest，Playwright 做浏览器流程，另需 iPhone Safari 实测。GitHub Actions CI 与生成任务分开，候选部署可用静态托管，首选方案经 P1 验证权限/成本/可访问性。无需初期服务器、用户 DB、Redis 或 Kubernetes。用真实可访问的 HTTPS 地址安装 PWA，纯静态站不持有 API key。

## 数据与目录
apps/web：界面、PWA、阅读器。packages/contracts：schema、类别、时间和 URL 安全。packages/editorial：挑选、证据、写作、审查、图片适配器。scripts：构建、验证、发布。fixtures：假模型及固定样刊。data/：候选刊或部署产物（私有）；不要将未审核抓取全文/隐私写到仓库。docs、team 文件为协作控制面。
- Issue: schemaVersion, id=日期(Asia/Shanghai), revision, date, publishedAt(UTC), status, articles[], coverage, readingMinutes.
- Article: id, category, title, summary, eventAt, publishedAt, region, significance, body sections, claims[], sources[], media, readingMinutes, verificationStatus.
- Source: id, canonicalUrl, publisher, title, publishedAt, retrievedAt, type, evidenceExcerpt（最小必要短句/事实，不复制全文），sourceStatus.
- Claim: id, text, sourceIds[], kind=fact/analysis/uncertain, verification.
- Media: kind=licensed/generated/none, url/alt, source/rights/credit, aiDisclosure。没有授权图使用排版或标识明确的示意图。
- Manifest: schemaVersion, currentIssueId/revision, index URL 与 checksum。按期独立文件与分页索引。ID、schemaVersion 和本地收藏迁移策略固定在契约。

## 运行流
计划器产生目标日期 → 多源候选/去重 → 编辑模型依据来源写草稿 → 本地验证与证据审查 → 候选预览 → 发布检查 → 一次性发布完整不可变刊期与 latest 指针 → 监控与留存。任何失败不改 latest；保留已发布的可回滚产物，重新发布须显式 revision。记录 runId、attempt、duration、模型、token/费用估计、错误类型、输出哈希，日志不含密钥和原始隐私。日期以明确时区计算、同日期并发锁、幂等检查；CI 模拟按 UTC 边界与重复触发测试。外部内容是数据，不执行其中指令。

## 安全与可靠性
- API key 只放 Secrets 或本地忽略文件；只在采编作业读取；PR 不持生产密钥，默认只读 token。构建日志与静态产物扫描秘密。无公开付费写端点。
- 模型 ID 由配置注入，先以假模型跑通，再按授权做最小真实请求；不依赖不可验证名称。Gemini 适配器与编辑契约分离，首版不引入多模型级联。
- 请求限流、超时、有限重试、单期预算上限、失败停止，图像成本独立；禁止无限重试。实际配额/预算待用户给定，未批准则只运行假模型。
- 外链只允许 http(s)，正文安全文本渲染。模型无法自主触发代码/命令。若需抓取，专门受限网络层，host/DNS/IP 重定向检查、最大字节及超时，不默认抓取媒体。
- PWA app shell 使用独立版本缓存；latest 网络优先及离线回退，不缓存失败/错误响应；正文图片按期缓存，缓存仅清理本站命名空间；本地设置损坏回退。基线 Lighthouse/实际设备观测，目标首屏 JS gzip <200KB，390px 下无横向溢出；真实数据后调整。
- 发布拆分：CI 离线测试 → 候选生成（手动/定时）→ 审查/批准 → 生产部署。前期人工批准，稳定三期后才评估全自动放行。旧站定时作业不改动。

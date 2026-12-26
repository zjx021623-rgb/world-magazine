# 旧项目审计（只读）

基线提交 e0e31761d860cdd96057ec647739ae7cc309df1c。审阅 README、package/lock、两套 Actions、server、src 采编/样刊/构建/栏目/环境、PWA 前端及 tests 等 25 个文件。未完整校验历史媒体文件、线上站点或真实模型接口。

## 实测
- Node v24.24.0：读取的 JS/MJS 语法检查通过。
- 旧 team/bot.mjs 正常输出任务及依赖。
- 在临时副本执行 npm run seed：生成 8 篇样刊；npm run build：24 个文件成功。这里是本地生成的样刊构建，并非线上部署成功。
- npm ci --offline --ignore-scripts --no-audit --no-fund 因 ws 缓存缺失退出；npm test 缺 @google/genai，未进入实际测试用例。网络限制下未安装外部依赖。原仓库未修改。
- 核实 GitHub Actions Team handoff #2 已完成且 success，见 https://github.com/zjx021623-rgb/world-magazine/actions/runs/51892353492 。基线 SHA 查询 schedule/workflow_dispatch 未返回运行；不能据此断言从未运行。未获取密钥、实际费用或部署记录。
- 旧仓库开放 PR 查询无结果；不是跨客户端接入证明。

## 风险与处置
|优先级|证据位置|问题|新项目处理|
|---|---|---|---|
|P0|server.js：/api/generate、/api/custom、/api/followup、0.0.0.0|付费写入接口无鉴权；进程内布尔锁无法保护跨进程；公开暴露时可能滥用|读端纯静态，生成在受控后端；令牌/额度/并发锁；MVP 不开放追问|
|P0|.github/workflows/publish-issue.yml：topic 插值进入 shell|用户输入直接插入脚本，存在命令注入风险；直接推 main 后才部署，部署失败会状态分离|输入环境变量和参数数组传递；CI 只读；候选刊独立校验，发布权限最小化|
|P0|src/gemini-editorial.js：fetchRealImagesFromSources|仅 URL 协议与 MIME 检查，自动访问外部与重定向地址、无响应大小上限；图片权利及出处未进入刊物|默认无抓图；未来若开启须域名策略、DNS 与每跳校验、下载流上限、授权元数据|
|P0|src/generate-issue.js：loadIssuesStore/saveIssuesStore|损坏 JSON 静默变空；直接写入非原子、无冲突/重复保护|损坏即停止；按日期唯一 ID，临时文件/校验/原子发布、保留上期|
|P1|src/generate-issue.js：new Date().toISOString().slice(0,10)|07:30 北京时间仍是前一 UTC 日，刊期可能错；重复运行生成新期号|Asia/Shanghai 日期配置；同日相同刊期，修订版本明确|
|P1|src/gemini-editorial.js：generateSectionArticle/mergeSources|模型 JSON 与模型自报来源合并，缺少独立校验和主张映射；写死模型名称尚未实际验证|运行时 schema + 证据台账 + 可配置适配器；失败阻断|
|P1|public/sw.js：issues.json 分支|网络失败回退缓存，但该分支未写入刊物缓存；激活时删除所有非当前缓存|版本化应用专用缓存，刊物/图片存入离线缓存；只清理本项目缓存|
|P1|public/app.js：innerHTML、localStorage|多处动态模板/属性与直接 JSON.parse；需审计 URL、属性和异常存储|安全 DOM 渲染、URL 验证、存储版本迁移与异常回退|
|P1|publish-issue.yml、tests/magazine.test.js|发布前未运行测试；测试侧重解析及样刊/HTTP 冒烟，无失败恢复、跨日/重复、真机回归|PR CI、假模型、失败注入、设备测试与回滚演练|
|P2|package.json / package-lock.json|根版本 0.9.0 与 1.0.0 不一致；依赖与模型需重新验证|新锁文件、固定工具链与升级流程|
|P2|旧栏目及全量 issues.json|旧五栏与新六栏+深读目标不同；历史会逐渐扩大，首屏承担全档数据|新数据契约、按期加载、索引分页|

## 可复用分级
- 优先提取：种子样刊生成思路、独立静态打包（经样刊实测）、测试用例设计、来源去重及 JSON 解析测试、主题/字号/收藏体验需求。
- 条件复用：类别配置模式、Gemini grounding 引用提取、PWA manifest 与静态资源组织、交接脚本算法（实际成功）；须通过新 schema 与安全/离线测试。禁止整文件盲迁。
- 重新实现：UI 与栏目、编辑 schema/证据链、发布状态机、缓存、公开生成 API（MVP 移除）、工作流权限、调度适配器。
- 不迁移：旧刊档、未证明授权的图片、密钥及旧品牌。旧 main 保留。所有迁移项记录源路径、提交 SHA、测试证据与许可状态。

结论：选择轻量新架构并按证据复用。旧代码含可用工具，但产品边界、数据与安全/发布责任变化大，继续堆叠成本不可预测。新项目不需要微服务或重型数据库。

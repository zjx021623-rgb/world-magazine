# World Magazine｜新项目启动包

状态：规划基线，尚未开发新业务代码。旧项目 World Dispatch 已被用户放弃，仅作为参考资产，旧 main 保持原样。审计基线：e0e31761d860cdd96057ec647739ae7cc309df1c（2026-12-26）。

本目录是新项目的资料包，不是旧站点的升级计划。新项目建议使用独立私有仓库（名称待确认），迁移本目录内容至其根目录。当前仅创建独立规划分支，未创建新仓库、部署站点、触发采编或修改密钥。

阅读顺序：
1. [产品需求](docs/PRD.md)
2. [旧项目审计](docs/LEGACY_AUDIT.md)
3. [技术架构](docs/ARCHITECTURE.md)
4. [采编规范](docs/EDITORIAL.md)
5. [设计规范](docs/DESIGN.md)
6. [开发路线图](docs/ROADMAP.md)
7. [协作入口](AGENTS.md) 与 [任务队列](team/tasks.json)
8. [接入验证](docs/INTEGRATION.md) 与 [决策记录](docs/DECISIONS.md)

旭do（Dot）是唯一协调员。一个需求进入队列，所有执行者共享同一份上下文，证据入库，独立审查通过后推进。是否能自动唤醒各客户端，以接入测试为准。

# 《视界周刊 · World Dispatch》

面向**手机深度阅读**的个人全球新闻杂志（PWA 移动网页版），由 Gemini API 驱动采编、联网求证与新闻纪实配图。

[协作入口](AGENTS.md) · [开发计划](docs/PLAN.md) · [任务队列](team/tasks.json) · [Bot 交接记录](../../actions/workflows/team-handoff.yml)

## 核心特点

- **五大清晰板块**：
  - `国际与地缘`：全球局势、区域政策与跨国民生变迁
  - `科技与商业`：AI 演进、基础设施、新能源与商业格局
  - `社会与人文`：世界各地的城市切片、工作与生活文化观察
  - `娱乐与文化`：PC与主机游戏、影视与设计
  - `✦ 深度阅读`（独立板块）：聚焦具体事件背后的**深度思考看法**与**可带走的人生经验**
- **每篇文章配齐双图**：封面头图 + 正文第二视角插图（由 `gemini-nano-banana-2.1` 生成新闻杂志摄影风图片）。
- **深度联网采编**：使用 `gemini-4-hydrogen` + `google_search` + `url_context` 进行跨语种检索与原文精读，附带“各方视角对照”、“人生经验卡片”、“思考题”与“参考信源”。
- **手机端随时可看**：支持日间纸张/夜间护眼模式、字号调节、本地收藏、文章内继续向编辑部追问，并支持导出纯静态 `dist/` 部署到线上。

## 快速开始

### 1. 安装依赖与配置 Key

```bash
npm install
```

复制 `.env.example` 为 `.env` 并填入你的 `GEMINI_API_KEY`（或直接在系统环境变量中配置）：

```env
GEMINI_API_KEY=你的_API_Key
PORT=3456
```

### 2. 启动杂志并在手机上打开

```bash
npm start
```

启动后终端会打印本机地址与**手机局域网地址**（如 `http://192.168.x.x:3456`）。手机和电脑连接同一 Wi-Fi，用手机浏览器打开该网址即可阅读；在 Safari / Chrome 中点击“添加到主屏幕”，即可像独立杂志 App 一样全屏使用。

### 3. 用 Gemini 采编新一期图文杂志

- **方式一（在网页/手机里点按钮）**：点击右上角「✦ 采编」，可以输入任意选题写单篇深度长文，或一键生成全套 5 个板块的新刊。
- **方式二（命令行生成）**：

```bash
# 生成全部 5 个板块的新一期完整图文杂志
npm run generate

# 只生成「国际与地缘」和「深度阅读」两个板块
node src/generate-issue.js --sections=world,deep-reading

# 围绕指定选题生成深度阅读长文
node src/generate-issue.js --sections=deep-reading --topic="北欧四天工作制实验"
```

### 4. 出门在外也能用手机看（部署静态版）

运行静态打包命令：

```bash
npm run build
```

生成的 `dist/` 目录为纯静态网站（包含所有文章数据、封面图与插图），可以直接拖入 **Cloudflare Pages**、**Vercel** 或推送到 **GitHub Pages**，在任何地方用手机流量随时打开阅读。

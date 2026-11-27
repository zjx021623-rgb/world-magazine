const CATEGORIES = [
  { id: 'all', name: '全部期刊' },
  {
    id: 'world',
    name: '时政与财经',
    en: 'WORLD & MARKETS',
    subcategories: ['国际地缘', '宏观经济', '全球市场', '产业政策'],
    desc: '涵盖国际局势、地缘政治、全球央行周期、供应链与宏观财经脉动',
  },
  {
    id: 'tech',
    name: '科技与科学',
    en: 'TECH & SCIENCE',
    subcategories: ['人工智能', '前沿商业', '基础科学', '气候生态'],
    desc: '涵盖 AI 与算力基建、半导体、能源转型、生命科学与基础研究前沿',
  },
  {
    id: 'entertainment',
    name: '娱乐与文化',
    en: 'ENTERTAINMENT & CULTURE',
    subcategories: ['PC与主机游戏', '电影与剧集', '建筑与设计', '音乐演出'],
    desc: '涵盖 PC 与主机游戏工业、独立游戏、全球电影佳作、建筑空间与当代设计',
  },
  {
    id: 'society',
    name: '社会与生活',
    en: 'SOCIETY & LIVING',
    subcategories: ['城市观察', '工作与教育', '代际观念', '生活方式'],
    desc: '涵盖世界各地的城市切片、工作方式变革、教育转型与日常人文观察',
  },
  {
    id: 'deep-reading',
    name: '✦ 深度阅读',
    en: 'DEEP REFLECTION',
    subcategories: ['长篇非虚构', '时代思辨', '人生经验'],
    desc: '每期一篇扎实长文：穿透具体事件，还原现场与底层逻辑，提炼可带走的人生经验',
  },
  { id: 'saved', name: '★ 我的收藏' },
];

const state = {
  issues: [],
  activeIssueIndex: 0,
  activeTab: 'all',
  activeSubCategory: 'all',
  activeArticle: null,
  bookmarks: new Set(JSON.parse(localStorage.getItem('wd_bookmarks') || '[]')),
  fontSizes: [16, 17, 19],
  fontIndex: Number(localStorage.getItem('wd_font_idx') || 1),
  serverOnline: false,
  followupInteractionId: null,
};

const els = {
  issueLabel: document.getElementById('issueLabel'),
  issueDate: document.getElementById('issueDate'),
  issueSubtitle: document.getElementById('issueSubtitle'),
  issueSwitcher: document.getElementById('issueSwitcher'),
  sectionTabs: document.getElementById('sectionTabs'),
  mainFeed: document.getElementById('mainFeed'),
  readerOverlay: document.getElementById('readerOverlay'),
  readerScroll: document.getElementById('readerScroll'),
  readerBody: document.getElementById('readerBody'),
  readerProgressBar: document.getElementById('readerProgressBar'),
  readerBackBtn: document.getElementById('readerBackBtn'),
  fontSizeBtn: document.getElementById('fontSizeBtn'),
  bookmarkBtn: document.getElementById('bookmarkBtn'),
  themeToggle: document.getElementById('themeToggle'),
  studioModal: document.getElementById('studioModal'),
  openStudioBtn: document.getElementById('openStudioBtn'),
  closeStudioBtn: document.getElementById('closeStudioBtn'),
  bottomStudioBtn: document.getElementById('bottomStudioBtn'),
  serverModeHint: document.getElementById('serverModeHint'),
  lanUrlsList: document.getElementById('lanUrlsList'),
  generateCustomBtn: document.getElementById('generateCustomBtn'),
  generateFullIssueBtn: document.getElementById('generateFullIssueBtn'),
  customCategory: document.getElementById('customCategory'),
  customTopicInput: document.getElementById('customTopicInput'),
  studioStatus: document.getElementById('studioStatus'),
};

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('wd_theme', theme);
}

function applyReaderFontSize() {
  const size = state.fontSizes[state.fontIndex % state.fontSizes.length];
  document.documentElement.style.setProperty('--reader-font-size', `${size}px`);
  localStorage.setItem('wd_font_idx', String(state.fontIndex));
  const labels = ['小', '中', '大'];
  els.fontSizeBtn.textContent = `字号 ${labels[state.fontIndex % labels.length]}`;
}

async function fetchIssues() {
  try {
    const apiRes = await fetch('/api/issues');
    if (apiRes.ok) {
      state.serverOnline = true;
      const data = await apiRes.json();
      state.issues = data.issues || [];
      return;
    }
  } catch {
    // 静态部署环境没有 /api/issues，自动回退到静态 JSON
  }

  state.serverOnline = false;
  const staticRes = await fetch('data/issues.json', { cache: 'no-store' });
  if (staticRes.ok) {
    const data = await staticRes.json();
    state.issues = data.issues || [];
  }
}

function renderTabs() {
  els.sectionTabs.innerHTML = CATEGORIES.map(
    (cat) => `
      <button
        class="section-tab ${state.activeTab === cat.id ? 'is-active' : ''}"
        data-tab="${cat.id}"
        type="button"
      >${escapeHtml(cat.name)}</button>
    `
  ).join('');

  document.querySelectorAll('.bottom-nav-btn[data-nav]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.nav === state.activeTab);
  });
}

function renderIssueHeader() {
  const current = state.issues[state.activeIssueIndex];
  if (!current) {
    els.issueLabel.textContent = '暂无期刊';
    els.issueDate.textContent = '';
    els.issueSwitcher.hidden = true;
    return;
  }

  els.issueLabel.textContent = `第 ${current.issueNumber} 期`;
  els.issueDate.textContent = current.date || '';
  els.issueSubtitle.textContent = current.subtitle || '全球现场、跨文化视野与深度人生思辨';

  if (state.issues.length > 1) {
    els.issueSwitcher.hidden = false;
    els.issueSwitcher.innerHTML =
      '<span class="issue-switcher-label">过往期刊：</span>' +
      state.issues
        .map(
          (iss, idx) => `
          <button class="issue-chip ${idx === state.activeIssueIndex ? 'is-active' : ''}" data-issue-idx="${idx}" type="button">
            第 ${iss.issueNumber} 期 (${escapeHtml(iss.date)})
          </button>
        `
        )
        .join('');
  } else {
    els.issueSwitcher.hidden = true;
  }
}

function getAllArticlesAcrossIssues() {
  return state.issues.flatMap((issue) =>
    (issue.articles || []).map((art) => ({ ...art, _issueNumber: issue.issueNumber, _issueDate: issue.date }))
  );
}

function renderArticleCard(article) {
  const insight = article.lifeInsights?.[0];
  return `
    <article class="article-card" data-article-id="${escapeHtml(article.id)}">
      <div class="card-thumb">
        ${article.coverImage ? `<img src="${escapeHtml(article.coverImage)}" alt="${escapeHtml(article.title)}" loading="lazy" />` : ''}
        <span class="category-badge lead-cover-badge" style="background:${escapeHtml(article.badgeColor || '#B3261E')}">
          ${escapeHtml(article.subCategory ? `${article.categoryName} · ${article.subCategory}` : article.categoryName || '专题')}
        </span>
      </div>
      <div class="card-body">
        <div class="story-kicker">${escapeHtml(article.kicker || '')}</div>
        <h3 class="card-title">${escapeHtml(article.title)}</h3>
        <p class="card-deck">${escapeHtml(article.deck)}</p>
        ${
          article.isDeepReading && insight
            ? `<div class="card-insight-preview"><strong>人生经验：</strong>${escapeHtml(insight.principle)}</div>`
            : ''
        }
        <div class="story-meta-row">
          <span>${escapeHtml(article.region || '全球')}</span>
          <span>·</span>
          <span>约 ${article.readingMinutes || 6} 分钟${article.isDeepReading ? '长文' : '阅读'}</span>
          ${state.bookmarks.has(article.id) ? '<span class="saved-tag">★ 已收藏</span>' : ''}
        </div>
      </div>
    </article>
  `;
}

function renderFeed() {
  renderTabs();
  renderIssueHeader();

  const currentIssue = state.issues[state.activeIssueIndex];
  if (!currentIssue || !currentIssue.articles?.length) {
    els.mainFeed.innerHTML = `
      <div class="empty-state">
        <h2>还没有刊出内容</h2>
        <p>点击右上角「✦ 采编」，让 Gemini 为你搜寻世界动态并生成图文深度杂志。</p>
      </div>
    `;
    return;
  }

  if (state.activeTab === 'all') {
    const articles = currentIssue.articles;
    const lead = articles[0];
    const sectionsHtml = CATEGORIES.filter((c) => c.id !== 'all' && c.id !== 'saved')
      .map((cat) => {
        const list = articles.filter((a) => a.categoryId === cat.id);
        if (list.length === 0) return '';
        const isDeep = cat.id === 'deep-reading';
        return `
          <section class="domain-section ${isDeep ? 'is-deep-reading' : ''}">
            <div class="domain-header">
              <div class="domain-title-wrap">
                <span class="domain-dot" style="background:${escapeHtml(list[0].badgeColor || '#B3261E')}"></span>
                <h2 class="domain-title">${escapeHtml(cat.name)}</h2>
              </div>
              <span class="domain-en">${escapeHtml(cat.en || '')}</span>
            </div>
            <p class="domain-desc">${escapeHtml(cat.desc || '')}</p>
            <div class="article-grid ${list.length === 1 ? 'is-single' : ''}">
              ${list.map(renderArticleCard).join('')}
            </div>
          </section>
        `;
      })
      .join('');

    els.mainFeed.innerHTML = `
      <section class="lead-story" data-article-id="${escapeHtml(lead.id)}">
        <div class="lead-cover-wrap">
          ${lead.coverImage ? `<img src="${escapeHtml(lead.coverImage)}" alt="${escapeHtml(lead.title)}" />` : ''}
          <span class="category-badge lead-cover-badge" style="background:${escapeHtml(lead.badgeColor || '#B3261E')}">
            本期封面 · ${escapeHtml(lead.categoryName)}
          </span>
        </div>
        <div class="lead-content">
          <div class="story-kicker">${escapeHtml(lead.kicker)}</div>
          <h2 class="lead-title">${escapeHtml(lead.title)}</h2>
          <p class="story-deck">${escapeHtml(lead.deck)}</p>
          <div class="story-meta-row">
            <span>${escapeHtml(lead.region)}</span>
            <span>·</span>
            <span>约 ${lead.readingMinutes || 6} 分钟阅读</span>
            <span>·</span>
            <span>含配图与多方视角</span>
          </div>
        </div>
      </section>
      ${sectionsHtml}
    `;
    return;
  }

  const allArticles = getAllArticlesAcrossIssues();
  const filtered =
    state.activeTab === 'saved'
      ? allArticles.filter((a) => state.bookmarks.has(a.id))
      : allArticles.filter((a) => a.categoryId === state.activeTab);

  if (filtered.length === 0) {
    els.mainFeed.innerHTML = `
      <div class="empty-state">
        <h2>${state.activeTab === 'saved' ? '暂无收藏文章' : '该板块暂无文章'}</h2>
        <p>${state.activeTab === 'saved' ? '打开任意文章点击右上角「☆ 收藏」，即可沉淀到这里反复回看。' : '可通过右上角「✦ 采编」为本板块单独生成一篇深度长文。'}</p>
      </div>
    `;
    return;
  }

  const activeCat = CATEGORIES.find((c) => c.id === state.activeTab);
  const subList = activeCat?.subcategories || [];
  const subTabsHtml = subList.length
    ? `
      <div class="sub-tabs" id="subTabs">
        <button class="sub-tab ${state.activeSubCategory === 'all' ? 'is-active' : ''}" data-sub="all" type="button">全部</button>
        ${subList
          .map(
            (sub) => `
          <button class="sub-tab ${state.activeSubCategory === sub ? 'is-active' : ''}" data-sub="${escapeHtml(sub)}" type="button">${escapeHtml(sub)}</button>
        `
          )
          .join('')}
      </div>
    `
    : '';

  const visibleArticles =
    state.activeSubCategory !== 'all' && subList.length
      ? filtered.filter((a) => a.subCategory === state.activeSubCategory)
      : filtered;

  els.mainFeed.innerHTML = `
    <section class="domain-section ${state.activeTab === 'deep-reading' ? 'is-deep-reading' : ''}">
      <div class="domain-header">
        <div class="domain-title-wrap">
          <h2 class="domain-title">${escapeHtml(activeCat?.name || '')}</h2>
        </div>
        <span class="domain-en">${escapeHtml(activeCat?.en || `${visibleArticles.length} ARTICLES`)}</span>
      </div>
      ${activeCat?.desc ? `<p class="domain-desc">${escapeHtml(activeCat.desc)}</p>` : ''}
      ${subTabsHtml}
      <div class="article-grid ${visibleArticles.length === 1 ? 'is-single' : ''}">
        ${visibleArticles.length ? visibleArticles.map(renderArticleCard).join('') : '<p class="empty-sub-hint">该细分频道暂无文章，可在「✦ 采编」中定制生成。</p>'}
      </div>
    </section>
  `;
}

function openArticle(articleId) {
  const article = getAllArticlesAcrossIssues().find((a) => a.id === articleId);
  if (!article) return;

  state.activeArticle = article;
  state.followupInteractionId = article.interactionId || null;

  const isSaved = state.bookmarks.has(article.id);
  els.bookmarkBtn.classList.toggle('is-saved', isSaved);
  els.bookmarkBtn.textContent = isSaved ? '★ 已收藏' : '☆ 收藏';

  const sectionsHtml = (article.sections || [])
    .map((sec, idx) => {
      const paras = (sec.paragraphs || [])
        .map((p, pIdx) => `<p class="${idx === 0 && pIdx === 0 ? 'first-paragraph' : ''}">${escapeHtml(p)}</p>`)
        .join('');
      const inlineFigure =
        idx === 0 && article.inlineImage
          ? `
            <figure class="reader-figure">
              <img src="${escapeHtml(article.inlineImage)}" alt="${escapeHtml(article.inlineImageCaption || article.title)}" />
              <figcaption>${escapeHtml(article.inlineImageCaption || '')}</figcaption>
            </figure>
          `
          : '';
      return `<h2>${escapeHtml(sec.heading)}</h2>${paras}${inlineFigure}`;
    })
    .join('');

  const perspectivesHtml = (article.perspectives || []).length
    ? `
      <div class="editorial-box">
        <h3>各方视角对照</h3>
        ${article.perspectives
          .map(
            (p) => `
          <div class="perspective-item">
            <div class="perspective-label">${escapeHtml(p.viewpoint)}</div>
            <p class="perspective-summary">${escapeHtml(p.summary)}</p>
          </div>
        `
          )
          .join('')}
      </div>
    `
    : '';

  const insightsHtml = (article.lifeInsights || []).length
    ? `
      <div class="editorial-box is-insights">
        <h3>${article.isDeepReading ? '✦ 可带走的人生经验与心智模型' : '✦ 认知收获与经验提炼'}</h3>
        ${article.lifeInsights
          .map(
            (item) => `
          <div class="insight-item">
            <div class="insight-principle">${escapeHtml(item.principle)}</div>
            <p class="insight-reflection">${escapeHtml(item.reflection)}</p>
          </div>
        `
          )
          .join('')}
      </div>
    `
    : '';

  const questionsHtml = (article.reflectionQuestions || []).length
    ? `
      <div class="editorial-box">
        <h3>留给自己的思考题</h3>
        <ol class="reflection-list">
          ${article.reflectionQuestions.map((q) => `<li>${escapeHtml(q)}</li>`).join('')}
        </ol>
      </div>
    `
    : '';

  const sourcesHtml = (article.sources || []).length
    ? `
      <div class="editorial-box">
        <h3>参考信源与延展阅读</h3>
        <ul class="source-list">
          ${article.sources
            .map(
              (s) => `
            <li>
              <strong>${escapeHtml(s.publisher || '来源')}：</strong>
              <a href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.title || s.url)}</a>
            </li>
          `
            )
            .join('')}
        </ul>
      </div>
    `
    : '';

  const followupHtml = `
    <div class="followup-box">
      <h3>向《视界周刊》编辑部继续追问</h3>
      <p class="studio-hint">对某个细节好奇，或想结合自己的经历探讨？直接发问（需本地/云端 Node 服务在线）。</p>
      <form class="followup-form" id="followupForm">
        <input id="followupInput" type="text" placeholder="例如：这件事对普通人未来三年有什么具体影响？" />
        <button class="primary-btn" type="submit">追问</button>
      </form>
      <div class="followup-answer" id="followupAnswer" hidden></div>
    </div>
  `;

  const pullQuoteHtml = article.pullQuote
    ? `<blockquote class="pull-quote">${escapeHtml(article.pullQuote)}</blockquote>`
    : '';

  const keyFactsHtml = (article.keyFacts || []).length
    ? `
      <div class="key-facts-box">
        <div class="key-facts-title">核心脉络速览</div>
        <ul class="key-facts-list">
          ${article.keyFacts
            .map(
              (f) => `<li><strong>${escapeHtml(f.label)}：</strong><span>${escapeHtml(f.detail)}</span></li>`
            )
            .join('')}
        </ul>
      </div>
    `
    : '';

  const currentList = (state.issues[state.activeIssueIndex]?.articles) || getAllArticlesAcrossIssues();
  const curIdx = currentList.findIndex((a) => a.id === article.id);
  const prevArt = curIdx > 0 ? currentList[curIdx - 1] : null;
  const nextArt = curIdx >= 0 && curIdx < currentList.length - 1 ? currentList[curIdx + 1] : null;
  const pagerHtml = prevArt || nextArt
    ? `
      <nav class="reader-pager" aria-label="篇目切换">
        ${prevArt ? `<button class="pager-btn" data-open-article="${escapeHtml(prevArt.id)}" type="button"><span>← 上一篇</span><strong>${escapeHtml(prevArt.title)}</strong></button>` : '<span></span>'}
        ${nextArt ? `<button class="pager-btn is-next" data-open-article="${escapeHtml(nextArt.id)}" type="button"><span>下一篇 →</span><strong>${escapeHtml(nextArt.title)}</strong></button>` : ''}
      </nav>
    `
    : '';

  const kickerText = String(article.kicker || '').trim();
  const badgeLabel =
    kickerText && !kickerText.startsWith(article.categoryName || '')
      ? `${article.categoryName} · ${kickerText}`
      : article.categoryName || kickerText;

  els.readerBody.innerHTML = `
    <header class="reader-header">
      <span class="category-badge" style="background:${escapeHtml(article.badgeColor || '#B3261E')}">
        ${escapeHtml(badgeLabel)}
      </span>
      <h1 class="reader-title">${escapeHtml(article.title)}</h1>
      <p class="reader-deck">${escapeHtml(article.deck)}</p>
      <div class="story-meta-row">
        <span>${escapeHtml(article.region || '全球')}</span>
        <span>·</span>
        <span>约 ${article.readingMinutes || 6} 分钟${article.isDeepReading ? '长文' : '深度阅读'}</span>
      </div>
    </header>
    ${
      article.coverImage
        ? `<figure class="reader-figure">
            <img src="${escapeHtml(article.coverImage)}" alt="${escapeHtml(article.title)}" />
            <figcaption>${escapeHtml(article.coverImageCaption || '')}</figcaption>
          </figure>`
        : ''
    }
    ${keyFactsHtml}
    <div class="reader-prose">${sectionsHtml}</div>
    ${pullQuoteHtml}
    ${insightsHtml}
    ${perspectivesHtml}
    ${questionsHtml}
    ${sourcesHtml}
    ${followupHtml}
    ${pagerHtml}
  `;

  els.readerOverlay.hidden = false;
  els.readerOverlay.setAttribute('aria-hidden', 'false');
  els.readerScroll.scrollTop = 0;
  els.readerProgressBar.style.width = '0%';
  document.body.style.overflow = 'hidden';

  const form = document.getElementById('followupForm');
  form?.addEventListener('submit', handleFollowupSubmit);
  els.readerBody.querySelectorAll('[data-open-article]').forEach((btn) => {
    btn.addEventListener('click', () => openArticle(btn.dataset.openArticle));
  });
}

async function handleFollowupSubmit(e) {
  e.preventDefault();
  const input = document.getElementById('followupInput');
  const answerBox = document.getElementById('followupAnswer');
  const question = input.value.trim();
  if (!question) return;

  if (!state.serverOnline) {
    answerBox.hidden = false;
    answerBox.textContent = '当前为纯静态离线模式（如 GitHub Pages），无法实时调用后端追问；请在本地运行 npm start 后使用实时追问功能。';
    return;
  }

  answerBox.hidden = false;
  answerBox.textContent = '编辑部正在查阅资料并思考回答...';

  try {
    const res = await fetch('/api/followup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        interactionId: state.followupInteractionId,
        question,
        title: state.activeArticle?.title,
        deck: state.activeArticle?.deck,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || '追问失败');
    state.followupInteractionId = data.interactionId || state.followupInteractionId;
    answerBox.textContent = data.answer || '未获取到回复';
    input.value = '';
  } catch (err) {
    answerBox.textContent = `追问出错：${err.message}`;
  }
}

function closeArticle() {
  els.readerOverlay.hidden = true;
  els.readerOverlay.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  state.activeArticle = null;
}

async function openStudioModal() {
  els.studioModal.hidden = false;
  els.studioStatus.textContent = '';

  if (!state.serverOnline) {
    els.serverModeHint.textContent = '当前为静态浏览模式（未连接 Node 后端）。你仍可流畅阅读全部已生成图文内容；如需在线采编新刊，请在电脑运行 npm start。';
    els.lanUrlsList.innerHTML = '';
    els.generateCustomBtn.disabled = true;
    els.generateFullIssueBtn.disabled = true;
    return;
  }

  try {
    const res = await fetch('/api/status');
    const status = await res.json();
    els.serverModeHint.textContent = status.geminiConfigured
      ? 'Gemini API 已连接。手机与电脑连入同一 Wi-Fi 后，直接在手机浏览器打开下方任意网址：'
      : '本地服务已启动，但尚未检测到有效的 GEMINI_API_KEY（请检查 .env 配置）。';

    els.lanUrlsList.innerHTML = (status.lanUrls || []).length
      ? status.lanUrls.map((u) => `<span class="lan-url-pill">${escapeHtml(u)}</span>`).join('')
      : '<span class="lan-url-pill">http://localhost:3456</span>';

    els.generateCustomBtn.disabled = !status.geminiConfigured;
    els.generateFullIssueBtn.disabled = !status.geminiConfigured;
  } catch {
    els.serverModeHint.textContent = '无法连接后端状态接口。';
  }
}

async function runGeneration(endpoint, payload, loadingText) {
  els.generateCustomBtn.disabled = true;
  els.generateFullIssueBtn.disabled = true;
  els.studioStatus.textContent = loadingText;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || '采编失败');

    await fetchIssues();
    state.activeIssueIndex = 0;
    renderFeed();
    els.studioStatus.textContent = '采编并配图完成！已更新到杂志首页。';
  } catch (err) {
    els.studioStatus.textContent = `采编中断：${err.message}`;
  } finally {
    els.generateCustomBtn.disabled = false;
    els.generateFullIssueBtn.disabled = false;
  }
}

function bindEvents() {
  els.sectionTabs.addEventListener('click', (e) => {
    const tab = e.target.closest('.section-tab');
    if (!tab) return;
    state.activeTab = tab.dataset.tab;
    state.activeSubCategory = 'all';
    renderFeed();
  });

  document.querySelectorAll('.bottom-nav-btn[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeArticle();
      state.activeTab = btn.dataset.nav;
      state.activeSubCategory = 'all';
      renderFeed();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  els.issueSwitcher.addEventListener('click', (e) => {
    const chip = e.target.closest('.issue-chip');
    if (!chip) return;
    state.activeIssueIndex = Number(chip.dataset.issueIdx) || 0;
    renderFeed();
  });

  els.mainFeed.addEventListener('click', (e) => {
    const subBtn = e.target.closest('.sub-tab');
    if (subBtn) {
      state.activeSubCategory = subBtn.dataset.sub || 'all';
      renderFeed();
      return;
    }
    const target = e.target.closest('[data-article-id]');
    if (!target) return;
    openArticle(target.dataset.articleId);
  });

  els.readerBackBtn.addEventListener('click', closeArticle);

  els.readerScroll.addEventListener('scroll', () => {
    const el = els.readerScroll;
    const max = el.scrollHeight - el.clientHeight;
    const ratio = max > 0 ? Math.min(100, (el.scrollTop / max) * 100) : 0;
    els.readerProgressBar.style.width = `${ratio}%`;
  });

  els.fontSizeBtn.addEventListener('click', () => {
    state.fontIndex = (state.fontIndex + 1) % state.fontSizes.length;
    applyReaderFontSize();
  });

  els.bookmarkBtn.addEventListener('click', () => {
    if (!state.activeArticle) return;
    const id = state.activeArticle.id;
    if (state.bookmarks.has(id)) {
      state.bookmarks.delete(id);
    } else {
      state.bookmarks.add(id);
    }
    localStorage.setItem('wd_bookmarks', JSON.stringify([...state.bookmarks]));
    const isSaved = state.bookmarks.has(id);
    els.bookmarkBtn.classList.toggle('is-saved', isSaved);
    els.bookmarkBtn.textContent = isSaved ? '★ 已收藏' : '☆ 收藏';
    renderFeed();
  });

  els.themeToggle.addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme') || 'light';
    applyTheme(cur === 'dark' ? 'light' : 'dark');
  });

  els.openStudioBtn.addEventListener('click', openStudioModal);
  els.bottomStudioBtn.addEventListener('click', openStudioModal);
  els.closeStudioBtn.addEventListener('click', () => {
    els.studioModal.hidden = true;
  });
  els.studioModal.addEventListener('click', (e) => {
    if (e.target === els.studioModal) els.studioModal.hidden = true;
  });

  els.generateCustomBtn.addEventListener('click', () => {
    const categoryId = els.customCategory.value;
    const topic = els.customTopicInput.value.trim();
    if (!topic) {
      els.studioStatus.textContent = '请先输入你想了解的事件或思考话题。';
      return;
    }
    runGeneration('/api/custom', { categoryId, topic }, 'Gemini 正在检索全球资料、撰写长文并绘制双配图（约 20-40 秒）...');
  });

  els.generateFullIssueBtn.addEventListener('click', () => {
    runGeneration('/api/generate', {}, 'Gemini 正在采编全部板块并逐篇配图（约 1-3 分钟，请耐心等候）...');
  });
}

async function init() {
  const savedTheme = localStorage.getItem('wd_theme') ||
    (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  applyTheme(savedTheme);
  applyReaderFontSize();
  bindEvents();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  await fetchIssues();
  renderFeed();
}

init();

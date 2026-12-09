(() => {
  'use strict';

  const rawEntries = Array.isArray(window.YUZK_AI_THEORIES) ? window.YUZK_AI_THEORIES : [];
  const meta = window.YUZK_AI_THEORY_META || { domains: [], subtopics: [] };

  const I18N = {
    zh: {
      docTitle: 'AI 理论集 — YUZK.AI',
      navAgents: '角色库',
      navTheories: '理论集',
      navProjects: '开源库',
      navContact: '联系',
      pageTitle: 'AI 理论集',
      pageSubtitle:
        '从底层模型架构、推理对齐、多模态、系统优化、记忆检索、Agent 编排到应用落地的 7 层全景 AI 理论笔记，点击任意篇目进入整页阅读。',
      allDomain: '全部',
      allSubtopic: '全部主题',
      sortDesc: '年份新→旧',
      sortAsc: '年份旧→新',
      searchPlaceholder: '搜索… [/]',
      searchAria: '搜索理论、作者或关键词',
      bannerTitlePrefix: '专题 · Agent 编排系统（',
      bannerTitleSuffix: ' 篇核心论文、工程实践与协议）',
      bannerDesc: 'Harness 工程 · 上下文工程 · 多代理协作 · 编排架构 · 工具与协议 · 规划与搜索',
      enterTopicBtn: '进入专题 →',
      dossierTitle: 'Agent 编排系统专题',
      dossierDesc:
        '系统梳理 2022–2026 年 Agent 编排领域的学术论文、一线工程实践与开放协议，默认按发布时间从新到旧排列，覆盖 Harness 工程、上下文工程、多代理协作、核心架构与标准化协议。',
      emptyTitle: '没有找到匹配的 AI 理论条目',
      emptyDesc: '试试切换研究领域或清空搜索关键词。',
      resetFilters: '重置筛选',
      showingPrefix: '共收录',
      showingMid: '篇 · 显示',
      showingUnit: '篇',
      scopeLabel: '作用域',
      impactLabel: '核心作用',
      paperLink: '原文 ↗',
      siteLink: '网址 ↗',
      repoLink: '仓库 ↗',
      readMore: '阅读全文 →',
      backToCatalog: '返回理论集',
      backToTopic: '返回 Agent 编排专题',
      jumpRefs: '引用与原文 ↓',
      refHeading: '原文 / 网址 / 作者 / 仓库引用',
      refAuthors: '作者 / 机构',
      refPaper: '论文 / 原文',
      refSite: '官方网址',
      refRepo: '开源仓库',
      copyMd: '复制 Markdown 引用',
      copyBib: '复制 BibTeX',
      copied: '已复制',
      prevLabel: '← 上一篇',
      nextLabel: '下一篇 →',
      noneLabel: '已是首篇',
      noneNextLabel: '已是末篇',
      footerHome: '主页',
      footerNote: 'AI 核心理论 · 作用域 · 原始引用',
      minRead: '分钟阅读',
    },
    en: {
      docTitle: 'AI Theory Anthology — YUZK.AI',
      navAgents: 'Roles',
      navTheories: 'Theories',
      navProjects: 'Open Source',
      navContact: 'Contact',
      pageTitle: 'AI Theory Anthology',
      pageSubtitle:
        'A 7-layer map from foundational theory to production apps — architecture, alignment, multimodal, systems, memory, agent orchestration, and applied software.',
      allDomain: 'All',
      allSubtopic: 'All Topics',
      sortDesc: 'Newest First',
      sortAsc: 'Oldest First',
      searchPlaceholder: 'Search… [/]',
      searchAria: 'Search theories, authors, or keywords',
      bannerTitlePrefix: 'Topic · Agent Orchestration (',
      bannerTitleSuffix: ' Papers, Engineering Essays & Protocols)',
      bannerDesc: 'Harness Engineering · Context Engineering · Multi-Agent Systems · Architecture · Protocols · Planning',
      enterTopicBtn: 'Open Topic →',
      dossierTitle: 'Agent Orchestration Special Topic',
      dossierDesc:
        'A comprehensive collection of 2022–2026 research papers, production engineering reports, and open protocols across harness engineering, context engineering, multi-agent systems, orchestration architectures, and interoperability.',
      emptyTitle: 'No matching AI theory entries',
      emptyDesc: 'Try switching domains or clearing your search query.',
      resetFilters: 'Reset filters',
      showingPrefix: 'Total',
      showingMid: '· Showing',
      showingUnit: 'essays',
      scopeLabel: 'Scope',
      impactLabel: 'Impact',
      paperLink: 'Paper ↗',
      siteLink: 'Site ↗',
      repoLink: 'Repo ↗',
      readMore: 'Read Essay →',
      backToCatalog: 'Back to Anthology',
      backToTopic: 'Back to Agent Orchestration',
      jumpRefs: 'Citations & Links ↓',
      refHeading: 'Paper / Website / Authors / Repository',
      refAuthors: 'Authors / Org',
      refPaper: 'Original Paper',
      refSite: 'Website',
      refRepo: 'Repository',
      copyMd: 'Copy Markdown Cite',
      copyBib: 'Copy BibTeX',
      copied: 'Copied',
      prevLabel: '← Previous',
      nextLabel: 'Next →',
      noneLabel: 'First essay',
      noneNextLabel: 'Last essay',
      footerHome: 'Home',
      footerNote: 'AI Theory · Scope · Canonical Citations',
      minRead: 'min read',
    },
  };

  const state = {
    lang: 'zh',
    theme: 'dark',
    domain: 'all',
    subtopic: 'all',
    sort: 'desc',
    query: '',
    entryId: '',
    copyTimers: {},
  };

  const dom = {
    html: document.documentElement,
    themeMeta: document.querySelector('meta[name="theme-color"]'),
    langToggle: document.getElementById('langToggle'),
    themeToggle: document.getElementById('themeToggle'),
    catalogView: document.getElementById('catalogView'),
    articleView: document.getElementById('articleView'),
    domainTabs: document.getElementById('domainTabs'),
    sortToggle: document.getElementById('sortToggle'),
    sortLabel: document.getElementById('sortLabel'),
    searchInput: document.getElementById('searchInput'),
    searchClear: document.getElementById('searchClear'),
    topicBanner: document.getElementById('topicBanner'),
    bannerTitle: document.getElementById('bannerTitle'),
    enterTopicBtn: document.getElementById('enterTopicBtn'),
    topicDossier: document.getElementById('topicDossier'),
    subtopicTabs: document.getElementById('subtopicTabs'),
    catalogStatus: document.getElementById('catalogStatus'),
    postList: document.getElementById('postList'),
    emptyState: document.getElementById('emptyState'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),
    backToCatalogBtn: document.getElementById('backToCatalogBtn'),
    backToCatalogText: document.querySelector('#backToCatalogBtn [data-i18n]'),
    articleReadTime: document.getElementById('articleReadTime'),
    articleDomain: document.getElementById('articleDomain'),
    articleSubtopic: document.getElementById('articleSubtopic'),
    articlePublished: document.getElementById('articlePublished'),
    articleOrg: document.getElementById('articleOrg'),
    articleTitle: document.getElementById('articleTitle'),
    articleAltTitle: document.getElementById('articleAltTitle'),
    articleAuthors: document.getElementById('articleAuthors'),
    articleScope: document.getElementById('articleScope'),
    articleImpact: document.getElementById('articleImpact'),
    articleProse: document.getElementById('articleProse'),
    copyMdBtn: document.getElementById('copyMdBtn'),
    copyMdLabel: document.getElementById('copyMdLabel'),
    copyBibBtn: document.getElementById('copyBibBtn'),
    copyBibLabel: document.getElementById('copyBibLabel'),
    articleRefs: document.getElementById('articleRefs'),
    articleTags: document.getElementById('articleTags'),
    prevEntryBtn: document.getElementById('prevEntryBtn'),
    nextEntryBtn: document.getElementById('nextEntryBtn'),
    prevEntryTitle: document.getElementById('prevEntryTitle'),
    nextEntryTitle: document.getElementById('nextEntryTitle'),
    scrollProgress: document.getElementById('scrollProgress'),
  };

  function readQueryParams() {
    const params = new URLSearchParams(window.location.search);
    const qTheme = params.get('theme');
    const qLang = params.get('lang');
    const qDomain = params.get('domain');
    const qSubtopic = params.get('subtopic');
    const qEntry = params.get('entry');
    const qSort = params.get('sort');

    let storedTheme = null;
    let storedLang = null;
    try {
      storedTheme = window.localStorage.getItem('yuzk_theme');
      storedLang = window.localStorage.getItem('yuzk_lang');
    } catch {
      // ignore
    }

    state.theme = qTheme === 'light' || qTheme === 'dark' ? qTheme : storedTheme === 'light' ? 'light' : 'dark';
    state.lang = qLang === 'en' || qLang === 'zh' ? qLang : storedLang === 'en' ? 'en' : 'zh';

    if (qDomain && (qDomain === 'all' || meta.domains.some((d) => d.id === qDomain))) {
      state.domain = qDomain;
    } else {
      state.domain = 'all';
    }

    if (
      state.domain === 'agents' &&
      qSubtopic &&
      (qSubtopic === 'all' || meta.subtopics.some((s) => s.id === qSubtopic))
    ) {
      state.subtopic = qSubtopic;
    } else {
      state.subtopic = 'all';
    }

    state.sort = qSort === 'asc' ? 'asc' : 'desc';
    state.entryId = qEntry && rawEntries.some((e) => e.id === qEntry) ? qEntry : '';
  }

  function syncUrlState(pushHistory = false) {
    try {
      const params = new URLSearchParams(window.location.search);
      params.set('theme', state.theme);
      params.set('lang', state.lang);
      if (state.domain !== 'all') params.set('domain', state.domain);
      else params.delete('domain');

      if (state.domain === 'agents' && state.subtopic !== 'all') params.set('subtopic', state.subtopic);
      else params.delete('subtopic');

      if (state.sort !== 'desc') params.set('sort', state.sort);
      else params.delete('sort');

      if (state.entryId) params.set('entry', state.entryId);
      else params.delete('entry');

      const qs = params.toString();
      const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
      if (pushHistory) {
        window.history.pushState({ entryId: state.entryId }, '', nextUrl);
      } else {
        window.history.replaceState({ entryId: state.entryId }, '', nextUrl);
      }
    } catch {
      // ignore
    }
  }

  function applyTheme(theme) {
    state.theme = theme === 'light' ? 'light' : 'dark';
    dom.html.setAttribute('data-theme', state.theme);
    if (dom.themeMeta) {
      dom.themeMeta.setAttribute('content', state.theme === 'light' ? '#FFFFFF' : '#09090B');
    }
    try {
      window.localStorage.setItem('yuzk_theme', state.theme);
    } catch {
      // ignore
    }
  }

  function getFilteredEntries() {
    const q = state.query.trim().toLowerCase();
    const list = rawEntries.filter((entry) => {
      if (state.domain !== 'all' && entry.domain !== state.domain) return false;
      if (state.domain === 'agents' && state.subtopic !== 'all' && entry.subtopic !== state.subtopic) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        entry.id,
        entry.title_zh,
        entry.title_en,
        entry.authors,
        entry.org,
        entry.summary_zh,
        entry.summary_en,
        entry.scope_zh,
        entry.scope_en,
        entry.impact_zh,
        entry.impact_en,
        entry.subtopic_zh || '',
        entry.subtopic_en || '',
        entry.paper_title,
        entry.tags.join(' '),
        entry.body_markdown,
      ]
        .join('\n')
        .toLowerCase();
      return haystack.includes(q);
    });

    list.sort((a, b) => {
      const cmpYear = state.sort === 'asc' ? a.year - b.year : b.year - a.year;
      if (cmpYear !== 0) return cmpYear;
      return state.sort === 'asc'
        ? a.published.localeCompare(b.published)
        : b.published.localeCompare(a.published);
    });

    return list;
  }

  function applyStaticCopy() {
    const dict = I18N[state.lang];
    dom.html.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
    const currentEntry = state.entryId ? rawEntries.find((e) => e.id === state.entryId) : null;
    if (currentEntry) {
      const t = state.lang === 'zh' ? currentEntry.title_zh : currentEntry.title_en;
      document.title = `${t} — YUZK.AI`;
    } else if (state.domain === 'agents') {
      document.title = `${dict.dossierTitle} — YUZK.AI`;
    } else {
      document.title = dict.docTitle;
    }

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });

    const agentsCount = rawEntries.filter((e) => e.domain === 'agents').length;
    if (dom.bannerTitle) {
      dom.bannerTitle.textContent = `${dict.bannerTitlePrefix}${agentsCount}${dict.bannerTitleSuffix}`;
    }

    if (dom.backToCatalogText) {
      dom.backToCatalogText.textContent = state.domain === 'agents' ? dict.backToTopic : dict.backToCatalog;
    }

    dom.sortLabel.textContent = state.sort === 'asc' ? dict.sortAsc : dict.sortDesc;
    dom.searchInput.placeholder = dict.searchPlaceholder;
    dom.searchInput.setAttribute('aria-label', dict.searchAria);
    if (!dom.copyMdBtn.classList.contains('is-copied')) dom.copyMdLabel.textContent = dict.copyMd;
    if (!dom.copyBibBtn.classList.contains('is-copied')) dom.copyBibLabel.textContent = dict.copyBib;
  }

  function selectDomain(domainId, pushHistory = false) {
    state.domain = domainId;
    if (domainId !== 'agents') {
      state.subtopic = 'all';
    }
    renderAll();
    syncUrlState(pushHistory);
  }

  function renderDomainTabs() {
    const dict = I18N[state.lang];
    const items = [
      { id: 'all', label: dict.allDomain, count: rawEntries.length },
      ...meta.domains.map((d) => ({
        id: d.id,
        label: state.lang === 'zh' ? d.zh : d.en,
        count: rawEntries.filter((e) => e.domain === d.id).length,
      })),
    ];

    dom.domainTabs.innerHTML = '';
    items.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `domain-tab${state.domain === item.id ? ' is-active' : ''}`;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', state.domain === item.id ? 'true' : 'false');

      const lbl = document.createElement('span');
      lbl.textContent = item.label;
      const cnt = document.createElement('span');
      cnt.className = 'tab-count';
      cnt.textContent = String(item.count);
      btn.append(lbl, cnt);

      btn.addEventListener('click', () => selectDomain(item.id, false));
      dom.domainTabs.appendChild(btn);
    });
  }

  function renderSubtopicTabs() {
    const dict = I18N[state.lang];
    const agentEntries = rawEntries.filter((e) => e.domain === 'agents');
    const items = [
      { id: 'all', label: dict.allSubtopic, count: agentEntries.length },
      ...meta.subtopics.map((s) => ({
        id: s.id,
        label: state.lang === 'zh' ? s.zh : s.en,
        count: agentEntries.filter((e) => e.subtopic === s.id).length,
      })),
    ];

    dom.subtopicTabs.innerHTML = '';
    items.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `subtopic-tab${state.subtopic === item.id ? ' is-active' : ''}`;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', state.subtopic === item.id ? 'true' : 'false');

      const lbl = document.createElement('span');
      lbl.textContent = item.label;
      const cnt = document.createElement('span');
      cnt.className = 'subtopic-count';
      cnt.textContent = String(item.count);
      btn.append(lbl, cnt);

      btn.addEventListener('click', () => {
        state.subtopic = item.id;
        renderSubtopicTabs();
        renderCatalog();
        syncUrlState(false);
      });
      dom.subtopicTabs.appendChild(btn);
    });
  }

  function createPostExtLink(href, label) {
    const a = document.createElement('a');
    a.className = 'post-ext-link';
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = label;
    a.addEventListener('click', (e) => e.stopPropagation());
    return a;
  }

  function renderCatalog() {
    const dict = I18N[state.lang];
    const filtered = getFilteredEntries();
    const hasQuery = Boolean(state.query.trim());

    dom.topicBanner.hidden = state.domain !== 'all' || hasQuery;
    dom.topicDossier.hidden = state.domain !== 'agents' || hasQuery;
    if (state.domain === 'agents' && !hasQuery) {
      renderSubtopicTabs();
    }

    dom.catalogStatus.textContent = `${dict.showingPrefix} ${rawEntries.length} ${dict.showingMid} ${filtered.length} ${dict.showingUnit}`;
    dom.postList.innerHTML = '';

    if (filtered.length === 0) {
      dom.emptyState.hidden = false;
      return;
    }
    dom.emptyState.hidden = true;

    filtered.forEach((entry) => {
      const item = document.createElement('article');
      item.className = 'post-item';
      item.tabIndex = 0;

      const metaLine = document.createElement('div');
      metaLine.className = 'post-meta';

      const yr = document.createElement('span');
      yr.textContent = String(entry.year);
      const d1 = document.createElement('span');
      d1.textContent = '·';
      const domainSpan = document.createElement('span');
      domainSpan.className = 'post-domain';
      domainSpan.textContent = state.lang === 'zh' ? entry.domain_zh : entry.domain_en;
      metaLine.append(yr, d1, domainSpan);

      const subtopicLabel = state.lang === 'zh' ? entry.subtopic_zh : entry.subtopic_en;
      if (subtopicLabel) {
        const sub = document.createElement('span');
        sub.className = 'post-subtopic';
        sub.textContent = subtopicLabel;
        metaLine.appendChild(sub);
      }

      const d2 = document.createElement('span');
      d2.textContent = '·';
      const orgSpan = document.createElement('span');
      orgSpan.textContent = entry.org;
      const d3 = document.createElement('span');
      d3.textContent = '·';
      const readSpan = document.createElement('span');
      readSpan.textContent = `${entry.read_minutes} ${dict.minRead}`;
      metaLine.append(d2, orgSpan, d3, readSpan);

      const title = document.createElement('h2');
      title.className = 'post-title';
      title.textContent = state.lang === 'zh' ? entry.title_zh : entry.title_en;

      const alt = document.createElement('p');
      alt.className = 'post-alt-title';
      alt.textContent = `${state.lang === 'zh' ? entry.title_en : entry.title_zh} · ${entry.authors}`;

      const summary = document.createElement('p');
      summary.className = 'post-summary';
      summary.textContent = state.lang === 'zh' ? entry.summary_zh : entry.summary_en;

      const foot = document.createElement('div');
      foot.className = 'post-foot';

      const scope = document.createElement('p');
      scope.className = 'post-scope';
      const scopeTag = document.createElement('span');
      scopeTag.className = 'post-scope-tag';
      scopeTag.textContent = `${dict.scopeLabel}:`;
      scope.append(scopeTag, document.createTextNode(state.lang === 'zh' ? entry.scope_zh : entry.scope_en));

      const links = document.createElement('div');
      links.className = 'post-links';
      if (entry.paper_url) links.appendChild(createPostExtLink(entry.paper_url, dict.paperLink));
      if (entry.website_url && entry.website_url !== entry.paper_url) {
        links.appendChild(createPostExtLink(entry.website_url, dict.siteLink));
      }
      if (entry.repo_url) links.appendChild(createPostExtLink(entry.repo_url, dict.repoLink));
      const readCta = document.createElement('span');
      readCta.className = 'post-read-cta';
      readCta.textContent = dict.readMore;
      links.appendChild(readCta);

      foot.append(scope, links);
      item.append(metaLine, title, alt, summary, foot);

      item.addEventListener('click', () => openArticle(entry.id, true));
      item.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openArticle(entry.id, true);
        }
      });

      dom.postList.appendChild(item);
    });
  }

  function cleanMathText(expr) {
    return expr
      .replaceAll('\\text{softmax}', 'softmax')
      .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)')
      .replace(/\\pi_\\text\{([^}]+)\}/g, 'π_$1')
      .replaceAll('\\pi_\\theta', 'π_θ')
      .replaceAll('\\Delta ', 'Δ')
      .replaceAll('\\times', '×')
      .replaceAll('\\approx', '≈')
      .replaceAll('\\ll', '≪')
      .replaceAll('\\cup', '∪')
      .replaceAll('\\log', 'log')
      .replaceAll('\\hat{A}', 'Â')
      .replace(/\\mathbb\{([^}]+)\}/g, '$1')
      .replace(/\\in/g, '∈')
      .replaceAll('^\\alpha', '^α')
      .replaceAll('^\\beta', '^β');
  }

  function formatInline(text) {
    const escaped = text
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;');
    return escaped
      .replace(/\$([^$]+)\$/g, (_, m) => `<span class="math-inline">${cleanMathText(m)}</span>`)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  }

  function renderEssayMarkdown(md) {
    const lines = md.split('\n');
    const parts = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      if (!line.trim()) {
        i += 1;
        continue;
      }

      if (/^\s*[-*]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
          items.push(`<li>${formatInline(lines[i].replace(/^\s*[-*]\s+/, ''))}</li>`);
          i += 1;
        }
        parts.push(`<ul>${items.join('')}</ul>`);
        continue;
      }

      if (/^\s*\d+\.\s+/.test(line)) {
        const items = [];
        while (i < lines.length && (/^\s*\d+\.\s+/.test(lines[i]) || /^\s{2,}[-*]\s+/.test(lines[i]))) {
          if (/^\s*\d+\.\s+/.test(lines[i])) {
            items.push(`<li>${formatInline(lines[i].replace(/^\s*\d+\.\s+/, ''))}</li>`);
          } else {
            items[items.length - 1] = items[items.length - 1].replace(
              /<\/li>$/,
              `<br>· ${formatInline(lines[i].replace(/^\s+[-*]\s+/, ''))}</li>`
            );
          }
          i += 1;
        }
        parts.push(`<ol>${items.join('')}</ol>`);
        continue;
      }

      const para = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^\s*[-*]\s+/.test(lines[i]) &&
        !/^\s*\d+\.\s+/.test(lines[i])
      ) {
        para.push(lines[i].trim());
        i += 1;
      }
      parts.push(`<p>${formatInline(para.join(' '))}</p>`);
    }
    return parts.join('');
  }

  function appendRefRow(label, contentNode) {
    const row = document.createElement('div');
    row.className = 'ref-item';
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.appendChild(contentNode);
    row.append(dt, dd);
    dom.articleRefs.appendChild(row);
  }

  function renderArticle(entry) {
    const dict = I18N[state.lang];
    dom.articleReadTime.textContent = `${entry.read_minutes} ${dict.minRead}`;
    dom.articleDomain.textContent = state.lang === 'zh' ? entry.domain_zh : entry.domain_en;

    const subtopicLabel = state.lang === 'zh' ? entry.subtopic_zh : entry.subtopic_en;
    if (subtopicLabel) {
      dom.articleSubtopic.hidden = false;
      dom.articleSubtopic.textContent = subtopicLabel;
    } else {
      dom.articleSubtopic.hidden = true;
    }

    dom.articlePublished.textContent = entry.published;
    dom.articleOrg.textContent = entry.org;
    dom.articleTitle.textContent = state.lang === 'zh' ? entry.title_zh : entry.title_en;
    dom.articleAltTitle.textContent = state.lang === 'zh' ? entry.title_en : entry.title_zh;
    dom.articleAuthors.textContent = entry.authors;
    dom.articleScope.textContent = state.lang === 'zh' ? entry.scope_zh : entry.scope_en;
    dom.articleImpact.textContent = state.lang === 'zh' ? entry.impact_zh : entry.impact_en;

    dom.articleProse.innerHTML = entry.sections
      .map(
        (sec) => `
          <section class="prose-section">
            <h2>${sec.heading}</h2>
            <div class="prose-body">${renderEssayMarkdown(sec.content)}</div>
          </section>
        `
      )
      .join('');

    dom.articleRefs.innerHTML = '';
    const authorSpan = document.createElement('span');
    authorSpan.textContent = `${entry.authors} (${entry.org})`;
    appendRefRow(dict.refAuthors, authorSpan);

    if (entry.paper_url) {
      const a = document.createElement('a');
      a.className = 'ref-link';
      a.href = entry.paper_url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = `${entry.paper_title} (${entry.paper_url})`;
      appendRefRow(dict.refPaper, a);
    }

    if (entry.website_url && entry.website_url !== entry.paper_url) {
      const a = document.createElement('a');
      a.className = 'ref-link';
      a.href = entry.website_url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = entry.website_url;
      appendRefRow(dict.refSite, a);
    }

    if (entry.repo_url) {
      const a = document.createElement('a');
      a.className = 'ref-link';
      a.href = entry.repo_url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = entry.repo_url;
      appendRefRow(dict.refRepo, a);
    }

    dom.articleTags.innerHTML = '';
    entry.tags.forEach((tag) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tag-pill';
      btn.textContent = `#${tag}`;
      btn.addEventListener('click', () => {
        state.query = tag;
        dom.searchInput.value = tag;
        dom.searchClear.hidden = false;
        showCatalog(true);
      });
      dom.articleTags.appendChild(btn);
    });

    const filtered = getFilteredEntries();
    const idx = filtered.findIndex((e) => e.id === entry.id);
    const prev = idx > 0 ? filtered[idx - 1] : null;
    const next = idx >= 0 && idx < filtered.length - 1 ? filtered[idx + 1] : null;

    dom.prevEntryBtn.disabled = !prev;
    dom.prevEntryTitle.textContent = prev
      ? state.lang === 'zh'
        ? prev.title_zh
        : prev.title_en
      : dict.noneLabel;

    dom.nextEntryBtn.disabled = !next;
    dom.nextEntryTitle.textContent = next
      ? state.lang === 'zh'
        ? next.title_zh
        : next.title_en
      : dict.noneNextLabel;
  }

  function openArticle(id, pushHistory = false) {
    const entry = rawEntries.find((e) => e.id === id);
    if (!entry) return;
    state.entryId = id;
    renderAll();
    syncUrlState(pushHistory);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function showCatalog(pushHistory = false) {
    state.entryId = '';
    renderAll();
    syncUrlState(pushHistory);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  async function copyText(text, btn, labelEl, idleKey) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }

    btn.classList.add('is-copied');
    labelEl.textContent = I18N[state.lang].copied;
    window.clearTimeout(state.copyTimers[idleKey]);
    state.copyTimers[idleKey] = window.setTimeout(() => {
      btn.classList.remove('is-copied');
      labelEl.textContent = I18N[state.lang][idleKey];
    }, 1400);
  }

  function renderAll() {
    applyStaticCopy();
    const activeEntry = state.entryId ? rawEntries.find((e) => e.id === state.entryId) : null;
    if (activeEntry) {
      dom.catalogView.hidden = true;
      dom.articleView.hidden = false;
      renderArticle(activeEntry);
    } else {
      dom.catalogView.hidden = false;
      dom.articleView.hidden = true;
      renderDomainTabs();
      renderCatalog();
    }
  }

  function bindEvents() {
    dom.langToggle.addEventListener('click', () => {
      state.lang = state.lang === 'zh' ? 'en' : 'zh';
      try {
        window.localStorage.setItem('yuzk_lang', state.lang);
      } catch {
        // ignore
      }
      renderAll();
      syncUrlState(false);
    });

    dom.themeToggle.addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
      syncUrlState(false);
    });

    dom.enterTopicBtn.addEventListener('click', () => {
      state.query = '';
      dom.searchInput.value = '';
      dom.searchClear.hidden = true;
      state.subtopic = 'all';
      selectDomain('agents', true);
    });

    dom.sortToggle.addEventListener('click', () => {
      state.sort = state.sort === 'desc' ? 'asc' : 'desc';
      renderAll();
      syncUrlState(false);
    });

    dom.searchInput.addEventListener('input', (e) => {
      state.query = e.target.value;
      dom.searchClear.hidden = !state.query;
      renderCatalog();
    });

    dom.searchClear.addEventListener('click', () => {
      state.query = '';
      dom.searchInput.value = '';
      dom.searchClear.hidden = true;
      renderCatalog();
      dom.searchInput.focus();
    });

    dom.resetFiltersBtn.addEventListener('click', () => {
      state.domain = 'all';
      state.subtopic = 'all';
      state.sort = 'desc';
      state.query = '';
      dom.searchInput.value = '';
      dom.searchClear.hidden = true;
      renderAll();
      syncUrlState(false);
    });

    dom.backToCatalogBtn.addEventListener('click', () => showCatalog(true));

    dom.prevEntryBtn.addEventListener('click', () => {
      const filtered = getFilteredEntries();
      const idx = filtered.findIndex((e) => e.id === state.entryId);
      if (idx > 0) openArticle(filtered[idx - 1].id, true);
    });

    dom.nextEntryBtn.addEventListener('click', () => {
      const filtered = getFilteredEntries();
      const idx = filtered.findIndex((e) => e.id === state.entryId);
      if (idx >= 0 && idx < filtered.length - 1) openArticle(filtered[idx + 1].id, true);
    });

    dom.copyMdBtn.addEventListener('click', () => {
      const entry = rawEntries.find((e) => e.id === state.entryId);
      if (entry) copyText(entry.citation_md, dom.copyMdBtn, dom.copyMdLabel, 'copyMd');
    });

    dom.copyBibBtn.addEventListener('click', () => {
      const entry = rawEntries.find((e) => e.id === state.entryId);
      if (entry) copyText(entry.citation_bibtex, dom.copyBibBtn, dom.copyBibLabel, 'copyBib');
    });

    window.addEventListener('popstate', () => {
      readQueryParams();
      applyTheme(state.theme);
      renderAll();
    });

    document.addEventListener('keydown', (e) => {
      const target = e.target;
      const inInput =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if (e.key === '/' && !inInput && !state.entryId) {
        e.preventDefault();
        dom.searchInput.focus();
        return;
      }

      if (e.key === 'Escape') {
        if (state.entryId) {
          showCatalog(true);
          return;
        }
        if (document.activeElement === dom.searchInput) {
          if (state.query) {
            state.query = '';
            dom.searchInput.value = '';
            dom.searchClear.hidden = true;
            renderCatalog();
          } else {
            dom.searchInput.blur();
          }
          return;
        }
      }

      if (inInput || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 't' || e.key === 'T') {
        applyTheme(state.theme === 'dark' ? 'light' : 'dark');
        syncUrlState(false);
      } else if (e.key === 'l' || e.key === 'L') {
        state.lang = state.lang === 'zh' ? 'en' : 'zh';
        try {
          window.localStorage.setItem('yuzk_lang', state.lang);
        } catch {
          // ignore
        }
        renderAll();
        syncUrlState(false);
      }
    });

    if (dom.scrollProgress) {
      window.addEventListener(
        'scroll',
        () => {
          const docH = document.documentElement.scrollHeight - window.innerHeight;
          const ratio = docH > 0 ? Math.min(1, Math.max(0, window.scrollY / docH)) : 0;
          dom.scrollProgress.style.transform = `scaleX(${ratio})`;
        },
        { passive: true }
      );
    }
  }

  readQueryParams();
  applyTheme(state.theme);
  bindEvents();
  renderAll();
})();

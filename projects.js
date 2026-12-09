(() => {
  'use strict';

  const rawProjects = Array.isArray(window.YUZK_AI_PROJECTS) ? window.YUZK_AI_PROJECTS : [];
  const meta = window.YUZK_AI_PROJECTS_META || { categories: [], kinds: [] };

  const I18N = {
    zh: {
      docTitle: 'AI Agent 开源库 — YUZK.AI',
      navAgents: '角色库',
      navTheories: '理论集',
      navProjects: '开源库',
      navContact: '联系',
      pageTitle: 'AI Agent 开源库',
      pageSubtitle:
        '严选真正活跃且经一线工程检验的 AI Agent 开源生态：编码代理、编排框架、Agent Skills 技能包、MCP 插件服务、安全沙箱、记忆引擎与评测网关。',
      allCategory: '全部',
      allKind: '全部形态',
      sortStars: '星标高→低',
      sortRecent: '最近活跃 ↓',
      searchPlaceholder: '搜索仓库、技能或语言… [/]',
      searchAria: '搜索开源仓库、技能、语言或场景',
      emptyTitle: '没有找到匹配的开源项目',
      emptyDesc: '试试切换分类、项目形态或清空关键词。',
      resetFilters: '重置筛选',
      showingPrefix: '共收录',
      showingMid: '个项目 · 显示',
      showingUnit: '个',
      bestForLabel: '适用场景:',
      copyCmd: '复制',
      copiedCmd: '已复制',
      footerHome: '主页',
      footerNote: 'AI Agent 开源仓库 · 技能 · MCP 插件',
    },
    en: {
      docTitle: 'AI Agent Open Source Directory — YUZK.AI',
      navAgents: 'Roles',
      navTheories: 'Theories',
      navProjects: 'Open Source',
      navContact: 'Contact',
      pageTitle: 'AI Agent Open Source Directory',
      pageSubtitle:
        'Curated, active open-source AI Agent runtimes, orchestration frameworks, SKILL.md packs, MCP servers, sandboxes, memory engines, and eval gateways.',
      allCategory: 'All',
      allKind: 'All Kinds',
      sortStars: 'Most Stars',
      sortRecent: 'Recently Pushed ↓',
      searchPlaceholder: 'Search repos, skills, or language… [/]',
      searchAria: 'Search repositories, skills, languages, or use cases',
      emptyTitle: 'No matching open-source projects',
      emptyDesc: 'Try switching categories, kinds, or clearing your search query.',
      resetFilters: 'Reset filters',
      showingPrefix: 'Total',
      showingMid: 'repos · Showing',
      showingUnit: '',
      bestForLabel: 'Best for:',
      copyCmd: 'Copy',
      copiedCmd: 'Copied',
      footerHome: 'Home',
      footerNote: 'AI Agent Repos · Skills · MCP Plugins',
    },
  };

  const state = {
    lang: 'zh',
    theme: 'dark',
    category: 'all',
    kind: 'all',
    sort: 'stars',
    query: '',
  };

  const dom = {
    html: document.documentElement,
    themeMeta: document.querySelector('meta[name="theme-color"]'),
    langToggle: document.getElementById('langToggle'),
    themeToggle: document.getElementById('themeToggle'),
    categoryTabs: document.getElementById('categoryTabs'),
    kindPills: document.getElementById('kindPills'),
    sortToggle: document.getElementById('sortToggle'),
    sortLabel: document.getElementById('sortLabel'),
    searchInput: document.getElementById('searchInput'),
    searchClear: document.getElementById('searchClear'),
    catalogStatus: document.getElementById('catalogStatus'),
    repoList: document.getElementById('repoList'),
    emptyState: document.getElementById('emptyState'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),
    scrollProgress: document.getElementById('scrollProgress'),
  };

  function readQueryParams() {
    const params = new URLSearchParams(window.location.search);
    const qTheme = params.get('theme');
    const qLang = params.get('lang');
    const qCategory = params.get('category');
    const qKind = params.get('kind');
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

    if (qCategory && (qCategory === 'all' || meta.categories.some((c) => c.id === qCategory))) {
      state.category = qCategory;
    }
    if (qKind && (qKind === 'all' || meta.kinds.some((k) => k.id === qKind))) {
      state.kind = qKind;
    }
    state.sort = qSort === 'recent' ? 'recent' : 'stars';
  }

  function syncUrlState() {
    try {
      const params = new URLSearchParams(window.location.search);
      params.set('theme', state.theme);
      params.set('lang', state.lang);
      if (state.category !== 'all') params.set('category', state.category);
      else params.delete('category');
      if (state.kind !== 'all') params.set('kind', state.kind);
      else params.delete('kind');
      if (state.sort !== 'stars') params.set('sort', state.sort);
      else params.delete('sort');
      const qs = params.toString();
      const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
      window.history.replaceState(null, '', nextUrl);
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

  function formatStars(n) {
    if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
    return String(n);
  }

  function applyStaticCopy() {
    const dict = I18N[state.lang];
    dom.html.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
    document.title = dict.docTitle;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });
    dom.sortLabel.textContent = state.sort === 'recent' ? dict.sortRecent : dict.sortStars;
    dom.searchInput.placeholder = dict.searchPlaceholder;
    dom.searchInput.setAttribute('aria-label', dict.searchAria);
  }

  function getFilteredProjects() {
    const q = state.query.trim().toLowerCase();
    const list = rawProjects.filter((p) => {
      if (state.category !== 'all' && p.category !== state.category) return false;
      if (state.kind !== 'all' && p.kind !== state.kind) return false;
      if (!q) return true;
      const haystack = [
        p.id,
        p.repo,
        p.owner,
        p.name,
        p.category_zh,
        p.category_en,
        p.kind_zh,
        p.kind_en,
        p.language,
        p.license,
        p.summary_zh,
        p.summary_en,
        p.best_for_zh,
        p.best_for_en,
        p.tags.join(' '),
      ]
        .join('\n')
        .toLowerCase();
      return haystack.includes(q);
    });

    list.sort((a, b) => {
      if (state.sort === 'recent') {
        const cmpDate = b.pushed_at.localeCompare(a.pushed_at);
        if (cmpDate !== 0) return cmpDate;
      }
      return b.stars - a.stars;
    });

    return list;
  }

  function renderCategoryTabs() {
    const dict = I18N[state.lang];
    const items = [
      { id: 'all', label: dict.allCategory, count: rawProjects.length },
      ...meta.categories.map((c) => ({
        id: c.id,
        label: state.lang === 'zh' ? c.zh : c.en,
        count: rawProjects.filter((p) => p.category === c.id).length,
      })),
    ];

    dom.categoryTabs.innerHTML = '';
    items.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `cat-tab${state.category === item.id ? ' is-active' : ''}`;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', state.category === item.id ? 'true' : 'false');

      const lbl = document.createElement('span');
      lbl.textContent = item.label;
      const cnt = document.createElement('span');
      cnt.className = 'tab-count';
      cnt.textContent = String(item.count);
      btn.append(lbl, cnt);

      btn.addEventListener('click', () => {
        state.category = item.id;
        renderCategoryTabs();
        renderRepoList();
        syncUrlState();
      });
      dom.categoryTabs.appendChild(btn);
    });
  }

  function renderKindPills() {
    const dict = I18N[state.lang];
    const items = [
      { id: 'all', label: dict.allKind },
      ...meta.kinds.map((k) => ({
        id: k.id,
        label: state.lang === 'zh' ? k.zh : k.en,
      })),
    ];

    dom.kindPills.innerHTML = '';
    items.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `kind-pill${state.kind === item.id ? ' is-active' : ''}`;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', state.kind === item.id ? 'true' : 'false');
      btn.textContent = item.label;

      btn.addEventListener('click', () => {
        state.kind = item.id;
        renderKindPills();
        renderRepoList();
        syncUrlState();
      });
      dom.kindPills.appendChild(btn);
    });
  }

  async function copyCommand(text, btn) {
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

    const dict = I18N[state.lang];
    btn.classList.add('is-copied');
    btn.textContent = dict.copiedCmd;
    window.clearTimeout(btn._copyTimer);
    btn._copyTimer = window.setTimeout(() => {
      btn.classList.remove('is-copied');
      btn.textContent = I18N[state.lang].copyCmd;
    }, 1300);
  }

  function renderRepoList() {
    const dict = I18N[state.lang];
    const filtered = getFilteredProjects();
    dom.catalogStatus.textContent = dict.showingUnit
      ? `${dict.showingPrefix} ${rawProjects.length} ${dict.showingMid} ${filtered.length} ${dict.showingUnit}`
      : `${dict.showingPrefix} ${rawProjects.length} ${dict.showingMid} ${filtered.length}`;

    dom.repoList.innerHTML = '';

    if (filtered.length === 0) {
      dom.emptyState.hidden = false;
      return;
    }
    dom.emptyState.hidden = true;

    filtered.forEach((proj) => {
      const item = document.createElement('article');
      item.className = 'repo-item';

      const metaLine = document.createElement('div');
      metaLine.className = 'repo-meta';

      const cat = document.createElement('span');
      cat.className = 'repo-cat';
      cat.textContent = state.lang === 'zh' ? proj.category_zh : proj.category_en;

      const kind = document.createElement('span');
      kind.className = 'repo-kind';
      kind.textContent = state.lang === 'zh' ? proj.kind_zh : proj.kind_en;

      metaLine.append(cat, kind);

      if (proj.language && proj.language !== '-') {
        const langSpan = document.createElement('span');
        langSpan.textContent = proj.language;
        metaLine.appendChild(langSpan);
      }

      if (proj.license && proj.license !== '-') {
        const dot = document.createElement('span');
        dot.textContent = '·';
        const licSpan = document.createElement('span');
        licSpan.textContent = proj.license;
        metaLine.append(dot, licSpan);
      }

      const dotS = document.createElement('span');
      dotS.textContent = '·';
      const starsSpan = document.createElement('span');
      starsSpan.className = 'repo-stars';
      starsSpan.textContent = `★ ${formatStars(proj.stars)}`;

      const dotU = document.createElement('span');
      dotU.textContent = '·';
      const updatedSpan = document.createElement('span');
      updatedSpan.textContent = proj.pushed_at.slice(0, 7);

      metaLine.append(dotS, starsSpan, dotU, updatedSpan);

      const head = document.createElement('div');
      head.className = 'repo-head';

      const titleLink = document.createElement('a');
      titleLink.className = 'repo-title-link';
      titleLink.href = proj.url;
      titleLink.target = '_blank';
      titleLink.rel = 'noopener noreferrer';

      const h2 = document.createElement('h2');
      h2.className = 'repo-title';
      const ownerSpan = document.createElement('span');
      ownerSpan.className = 'repo-owner';
      ownerSpan.textContent = `${proj.owner}/`;
      const nameSpan = document.createElement('span');
      nameSpan.className = 'repo-name';
      nameSpan.textContent = proj.name;
      h2.append(ownerSpan, nameSpan);
      titleLink.appendChild(h2);

      const ghLink = document.createElement('a');
      ghLink.className = 'repo-ext';
      ghLink.href = proj.url;
      ghLink.target = '_blank';
      ghLink.rel = 'noopener noreferrer';
      ghLink.textContent = 'GitHub ↗';

      head.append(titleLink, ghLink);

      const summary = document.createElement('p');
      summary.className = 'repo-summary';
      summary.textContent = state.lang === 'zh' ? proj.summary_zh : proj.summary_en;

      const bestFor = document.createElement('p');
      bestFor.className = 'repo-bestfor';
      const bfKey = document.createElement('span');
      bfKey.className = 'repo-bestfor-key';
      bfKey.textContent = dict.bestForLabel;
      bestFor.append(bfKey, document.createTextNode(state.lang === 'zh' ? proj.best_for_zh : proj.best_for_en));

      const foot = document.createElement('div');
      foot.className = 'repo-foot';

      const tagsWrap = document.createElement('div');
      tagsWrap.className = 'repo-tags';
      proj.tags.forEach((tag) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tag-pill';
        btn.textContent = `#${tag}`;
        btn.addEventListener('click', () => {
          state.query = tag;
          dom.searchInput.value = tag;
          dom.searchClear.hidden = false;
          renderRepoList();
        });
        tagsWrap.appendChild(btn);
      });

      const cmdChip = document.createElement('div');
      cmdChip.className = 'cmd-chip';
      const cmdCode = document.createElement('code');
      cmdCode.className = 'cmd-code';
      cmdCode.textContent = proj.install_cmd;
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'cmd-copy-btn';
      copyBtn.textContent = dict.copyCmd;
      copyBtn.addEventListener('click', () => copyCommand(proj.install_cmd, copyBtn));
      cmdChip.append(cmdCode, copyBtn);

      foot.append(tagsWrap, cmdChip);
      item.append(metaLine, head, summary, bestFor, foot);
      dom.repoList.appendChild(item);
    });
  }

  function renderAll() {
    applyStaticCopy();
    renderCategoryTabs();
    renderKindPills();
    renderRepoList();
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
      syncUrlState();
    });

    dom.themeToggle.addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
      syncUrlState();
    });

    dom.sortToggle.addEventListener('click', () => {
      state.sort = state.sort === 'stars' ? 'recent' : 'stars';
      applyStaticCopy();
      renderRepoList();
      syncUrlState();
    });

    dom.searchInput.addEventListener('input', (e) => {
      state.query = e.target.value;
      dom.searchClear.hidden = !state.query;
      renderRepoList();
    });

    dom.searchClear.addEventListener('click', () => {
      state.query = '';
      dom.searchInput.value = '';
      dom.searchClear.hidden = true;
      renderRepoList();
      dom.searchInput.focus();
    });

    dom.resetFiltersBtn.addEventListener('click', () => {
      state.category = 'all';
      state.kind = 'all';
      state.sort = 'stars';
      state.query = '';
      dom.searchInput.value = '';
      dom.searchClear.hidden = true;
      renderAll();
      syncUrlState();
    });

    document.addEventListener('keydown', (e) => {
      const target = e.target;
      const inInput =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if (e.key === '/' && !inInput) {
        e.preventDefault();
        dom.searchInput.focus();
        return;
      }

      if (e.key === 'Escape' && document.activeElement === dom.searchInput) {
        if (state.query) {
          state.query = '';
          dom.searchInput.value = '';
          dom.searchClear.hidden = true;
          renderRepoList();
        } else {
          dom.searchInput.blur();
        }
        return;
      }

      if (inInput || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 't' || e.key === 'T') {
        applyTheme(state.theme === 'dark' ? 'light' : 'dark');
        syncUrlState();
      } else if (e.key === 'l' || e.key === 'L') {
        state.lang = state.lang === 'zh' ? 'en' : 'zh';
        try {
          window.localStorage.setItem('yuzk_lang', state.lang);
        } catch {
          // ignore
        }
        renderAll();
        syncUrlState();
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

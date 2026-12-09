(() => {
  'use strict';

  const rawEntries = Array.isArray(window.YUZK_AI_THEORIES) ? window.YUZK_AI_THEORIES : [];
  const meta = window.YUZK_AI_THEORY_META || { domains: [] };

  const I18N = {
    zh: {
      docTitle: 'AI 理论集 — YUZK.AI',
      navAgents: '角色库',
      navTheories: '理论集',
      navContact: '联系',
      pageTitle: 'AI 理论集',
      pageSubtitle:
        '沉淀真正影响模型能力与工程实践的 AI 核心理论。每篇均包含理论简介、作用域与核心作用、机制拆解，以及可核验的论文原文、作者与开源仓库引用。',
      allDomain: '全部',
      sortDesc: '年份新→旧',
      sortAsc: '年份旧→新',
      searchPlaceholder: '搜索理论、作者或关键词… [/]',
      searchAria: '搜索理论、作者、作用域或关键词',
      emptyTitle: '没有找到匹配的 AI 理论条目',
      emptyDesc: '试试切换研究领域或清空搜索关键词。',
      resetFilters: '重置筛选',
      showingPrefix: '共收录',
      showingMid: '篇 · 当前显示',
      showingUnit: '篇',
      scopeLabel: '作用域',
      impactLabel: '核心作用',
      refHeading: '原文 / 网址 / 作者 / 仓库引用',
      paperLink: '原文 ↗',
      siteLink: '网址 ↗',
      repoLink: '仓库 ↗',
      readMore: '阅读全文 →',
      refAuthors: '作者 / 机构',
      refPaper: '论文 / 原文',
      refSite: '官方网址',
      refRepo: '开源仓库',
      copyMd: '复制 Markdown 引用',
      copyBib: '复制 BibTeX',
      copied: '已复制',
      prevBtn: '← 上一篇',
      nextBtn: '下一篇 →',
      footerHome: '主页',
      footerNote: '理论卡片 · 作用域 · 原始引用档案',
      minRead: '分钟阅读',
    },
    en: {
      docTitle: 'AI Theory Anthology — YUZK.AI',
      navAgents: 'Roles',
      navTheories: 'Theories',
      navContact: 'Contact',
      pageTitle: 'AI Theory Anthology',
      pageSubtitle:
        'Foundational AI papers and engineering paradigms — pairing concise summaries with production scope, practical impact, and verified citations.',
      allDomain: 'All',
      sortDesc: 'Newest First',
      sortAsc: 'Oldest First',
      searchPlaceholder: 'Search theories, authors, or keywords… [/]',
      searchAria: 'Search theories, authors, scope, or keywords',
      emptyTitle: 'No matching AI theory entries',
      emptyDesc: 'Try switching domains or clearing your search query.',
      resetFilters: 'Reset filters',
      showingPrefix: 'Total',
      showingMid: '· Showing',
      showingUnit: 'essays',
      scopeLabel: 'Scope',
      impactLabel: 'Impact',
      refHeading: 'Paper / Website / Authors / Repository',
      paperLink: 'Paper ↗',
      siteLink: 'Site ↗',
      repoLink: 'Repo ↗',
      readMore: 'Read Essay →',
      refAuthors: 'Authors / Org',
      refPaper: 'Original Paper',
      refSite: 'Website',
      refRepo: 'Repository',
      copyMd: 'Copy Markdown Cite',
      copyBib: 'Copy BibTeX',
      copied: 'Copied',
      prevBtn: '← Previous',
      nextBtn: 'Next →',
      footerHome: 'Home',
      footerNote: 'Theory Cards · Scope · Canonical Citations',
      minRead: 'min read',
    },
  };

  const state = {
    lang: 'zh',
    theme: 'dark',
    domain: 'all',
    sort: 'desc',
    query: '',
    openId: '',
    copyTimers: {},
  };

  const dom = {
    html: document.documentElement,
    themeMeta: document.querySelector('meta[name="theme-color"]'),
    langToggle: document.getElementById('langToggle'),
    themeToggle: document.getElementById('themeToggle'),
    domainTabs: document.getElementById('domainTabs'),
    sortToggle: document.getElementById('sortToggle'),
    sortLabel: document.getElementById('sortLabel'),
    searchInput: document.getElementById('searchInput'),
    searchClear: document.getElementById('searchClear'),
    catalogStatus: document.getElementById('catalogStatus'),
    theoryGrid: document.getElementById('theoryGrid'),
    emptyState: document.getElementById('emptyState'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),
    drawerBackdrop: document.getElementById('drawerBackdrop'),
    readerDrawer: document.getElementById('readerDrawer'),
    drawerClose: document.getElementById('drawerClose'),
    drawerScroll: document.getElementById('drawerScroll'),
    drawerDomain: document.getElementById('drawerDomain'),
    drawerYear: document.getElementById('drawerYear'),
    drawerReadTime: document.getElementById('drawerReadTime'),
    drawerTitle: document.getElementById('drawerTitle'),
    drawerAltTitle: document.getElementById('drawerAltTitle'),
    drawerAuthors: document.getElementById('drawerAuthors'),
    drawerScope: document.getElementById('drawerScope'),
    drawerImpact: document.getElementById('drawerImpact'),
    copyMdBtn: document.getElementById('copyMdBtn'),
    copyMdLabel: document.getElementById('copyMdLabel'),
    copyBibBtn: document.getElementById('copyBibBtn'),
    copyBibLabel: document.getElementById('copyBibLabel'),
    drawerRefs: document.getElementById('drawerRefs'),
    drawerEssay: document.getElementById('drawerEssay'),
    drawerTags: document.getElementById('drawerTags'),
    prevEntryBtn: document.getElementById('prevEntryBtn'),
    nextEntryBtn: document.getElementById('nextEntryBtn'),
    scrollProgress: document.getElementById('scrollProgress'),
  };

  function readQueryParams() {
    const params = new URLSearchParams(window.location.search);
    const qTheme = params.get('theme');
    const qLang = params.get('lang');
    const qDomain = params.get('domain');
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
    if (qSort === 'asc' || qSort === 'desc') state.sort = qSort;
    if (qDomain && (qDomain === 'all' || meta.domains.some((d) => d.id === qDomain))) {
      state.domain = qDomain;
    }
    if (qEntry && rawEntries.some((e) => e.id === qEntry)) {
      state.openId = qEntry;
    }
  }

  function syncUrlState() {
    try {
      const params = new URLSearchParams(window.location.search);
      params.set('theme', state.theme);
      params.set('lang', state.lang);
      if (state.domain !== 'all') params.set('domain', state.domain);
      else params.delete('domain');
      if (state.sort !== 'desc') params.set('sort', state.sort);
      else params.delete('sort');
      if (state.openId) params.set('entry', state.openId);
      else params.delete('entry');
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

  function applyStaticCopy() {
    const dict = I18N[state.lang];
    dom.html.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
    document.title = dict.docTitle;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });
    dom.sortLabel.textContent = state.sort === 'desc' ? dict.sortDesc : dict.sortAsc;
    dom.searchInput.placeholder = dict.searchPlaceholder;
    dom.searchInput.setAttribute('aria-label', dict.searchAria);
    if (!dom.copyMdBtn.classList.contains('is-copied')) dom.copyMdLabel.textContent = dict.copyMd;
    if (!dom.copyBibBtn.classList.contains('is-copied')) dom.copyBibLabel.textContent = dict.copyBib;
    dom.prevEntryBtn.textContent = dict.prevBtn;
    dom.nextEntryBtn.textContent = dict.nextBtn;
  }

  function getFilteredEntries() {
    const q = state.query.trim().toLowerCase();
    const list = rawEntries.filter((entry) => {
      if (state.domain !== 'all' && entry.domain !== state.domain) return false;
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
        entry.paper_title,
        entry.tags.join(' '),
        entry.body_markdown,
      ]
        .join('\n')
        .toLowerCase();
      return haystack.includes(q);
    });

    list.sort((a, b) => {
      const cmpYear = state.sort === 'desc' ? b.year - a.year : a.year - b.year;
      if (cmpYear !== 0) return cmpYear;
      return state.sort === 'desc'
        ? b.published.localeCompare(a.published)
        : a.published.localeCompare(b.published);
    });

    return list;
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

      btn.addEventListener('click', () => {
        state.domain = item.id;
        renderCatalog();
        syncUrlState();
      });
      dom.domainTabs.appendChild(btn);
    });
  }

  function createExtLink(href, label) {
    const a = document.createElement('a');
    a.className = 'ext-pill';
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

    dom.catalogStatus.textContent = `${dict.showingPrefix} ${rawEntries.length} ${dict.showingMid} ${filtered.length} ${dict.showingUnit}`;
    dom.theoryGrid.innerHTML = '';

    if (filtered.length === 0) {
      dom.emptyState.hidden = false;
      return;
    }
    dom.emptyState.hidden = true;

    filtered.forEach((entry) => {
      const card = document.createElement('article');
      card.className = `theory-card${state.openId === entry.id ? ' is-open' : ''}`;
      card.tabIndex = 0;

      const bodyWrap = document.createElement('div');

      const top = document.createElement('div');
      top.className = 'theory-card-top';
      const domainSpan = document.createElement('span');
      domainSpan.className = 'card-domain';
      domainSpan.textContent = state.lang === 'zh' ? entry.domain_zh : entry.domain_en;
      const yearSpan = document.createElement('span');
      yearSpan.className = 'card-year-meta';
      yearSpan.textContent = `${entry.year} · ${entry.read_minutes} ${dict.minRead}`;
      top.append(domainSpan, yearSpan);

      const title = document.createElement('h2');
      title.className = 'theory-card-title';
      title.textContent = state.lang === 'zh' ? entry.title_zh : entry.title_en;

      const alt = document.createElement('p');
      alt.className = 'theory-card-alt';
      alt.textContent = state.lang === 'zh' ? entry.title_en : entry.title_zh;

      const byline = document.createElement('p');
      byline.className = 'theory-card-byline';
      byline.textContent = `${entry.authors} · ${entry.org}`;

      const summary = document.createElement('p');
      summary.className = 'theory-card-summary';
      summary.textContent = state.lang === 'zh' ? entry.summary_zh : entry.summary_en;

      const scopeBox = document.createElement('div');
      scopeBox.className = 'theory-card-scope';

      const scopeRow = document.createElement('div');
      scopeRow.className = 'mini-scope-line';
      const sk = document.createElement('span');
      sk.className = 'mini-scope-key';
      sk.textContent = dict.scopeLabel;
      const sv = document.createElement('span');
      sv.className = 'mini-scope-val';
      sv.textContent = state.lang === 'zh' ? entry.scope_zh : entry.scope_en;
      scopeRow.append(sk, sv);

      const impactRow = document.createElement('div');
      impactRow.className = 'mini-scope-line';
      const ik = document.createElement('span');
      ik.className = 'mini-scope-key';
      ik.textContent = dict.impactLabel;
      const iv = document.createElement('span');
      iv.className = 'mini-scope-val';
      iv.textContent = state.lang === 'zh' ? entry.impact_zh : entry.impact_en;
      impactRow.append(ik, iv);

      scopeBox.append(scopeRow, impactRow);
      bodyWrap.append(top, title, alt, byline, summary, scopeBox);

      const foot = document.createElement('div');
      foot.className = 'theory-card-foot';

      const links = document.createElement('div');
      links.className = 'card-links';
      if (entry.paper_url) links.appendChild(createExtLink(entry.paper_url, dict.paperLink));
      if (entry.website_url && entry.website_url !== entry.paper_url) {
        links.appendChild(createExtLink(entry.website_url, dict.siteLink));
      }
      if (entry.repo_url) links.appendChild(createExtLink(entry.repo_url, dict.repoLink));

      const readBtn = document.createElement('button');
      readBtn.type = 'button';
      readBtn.className = 'read-more-btn';
      readBtn.textContent = dict.readMore;
      foot.append(links, readBtn);

      card.append(bodyWrap, foot);
      card.addEventListener('click', () => openDrawer(entry.id));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openDrawer(entry.id);
        }
      });

      dom.theoryGrid.appendChild(card);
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
    dom.drawerRefs.appendChild(row);
  }

  function renderDrawerContent() {
    if (!state.openId) return;
    const entry = rawEntries.find((e) => e.id === state.openId);
    if (!entry) {
      closeDrawer();
      return;
    }

    const dict = I18N[state.lang];
    dom.drawerDomain.textContent = state.lang === 'zh' ? entry.domain_zh : entry.domain_en;
    dom.drawerYear.textContent = entry.published;
    dom.drawerReadTime.textContent = `${entry.read_minutes} ${dict.minRead}`;
    dom.drawerTitle.textContent = state.lang === 'zh' ? entry.title_zh : entry.title_en;
    dom.drawerAltTitle.textContent = state.lang === 'zh' ? entry.title_en : entry.title_zh;
    dom.drawerAuthors.textContent = `${entry.authors} · ${entry.org}`;
    dom.drawerScope.textContent = state.lang === 'zh' ? entry.scope_zh : entry.scope_en;
    dom.drawerImpact.textContent = state.lang === 'zh' ? entry.impact_zh : entry.impact_en;

    dom.drawerRefs.innerHTML = '';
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

    dom.drawerEssay.innerHTML = entry.sections
      .map(
        (sec) => `
          <section class="essay-section">
            <h3>${sec.heading}</h3>
            <div class="essay-content">${renderEssayMarkdown(sec.content)}</div>
          </section>
        `
      )
      .join('');

    dom.drawerTags.innerHTML = '';
    entry.tags.forEach((tag) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tag-pill';
      btn.textContent = `#${tag}`;
      btn.addEventListener('click', () => {
        state.query = tag;
        dom.searchInput.value = tag;
        dom.searchClear.hidden = false;
        closeDrawer();
        renderAll();
      });
      dom.drawerTags.appendChild(btn);
    });

    const filtered = getFilteredEntries();
    const idx = filtered.findIndex((e) => e.id === entry.id);
    dom.prevEntryBtn.disabled = idx <= 0;
    dom.nextEntryBtn.disabled = idx < 0 || idx >= filtered.length - 1;
  }

  function openDrawer(id) {
    if (!rawEntries.some((e) => e.id === id)) return;
    state.openId = id;
    dom.drawerBackdrop.hidden = false;
    dom.readerDrawer.hidden = false;
    document.body.classList.add('drawer-open');
    dom.drawerScroll.scrollTop = 0;
    renderDrawerContent();
    renderCatalog();
    syncUrlState();
  }

  function closeDrawer() {
    state.openId = '';
    dom.drawerBackdrop.hidden = true;
    dom.readerDrawer.hidden = true;
    document.body.classList.remove('drawer-open');
    renderCatalog();
    syncUrlState();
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
    renderDomainTabs();
    renderCatalog();
    if (state.openId) {
      dom.drawerBackdrop.hidden = false;
      dom.readerDrawer.hidden = false;
      document.body.classList.add('drawer-open');
      renderDrawerContent();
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
      syncUrlState();
    });

    dom.themeToggle.addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
      syncUrlState();
    });

    dom.sortToggle.addEventListener('click', () => {
      state.sort = state.sort === 'desc' ? 'asc' : 'desc';
      renderAll();
      syncUrlState();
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
      state.query = '';
      dom.searchInput.value = '';
      dom.searchClear.hidden = true;
      renderAll();
      syncUrlState();
    });

    dom.drawerBackdrop.addEventListener('click', closeDrawer);
    dom.drawerClose.addEventListener('click', closeDrawer);

    dom.prevEntryBtn.addEventListener('click', () => {
      const filtered = getFilteredEntries();
      const idx = filtered.findIndex((e) => e.id === state.openId);
      if (idx > 0) openDrawer(filtered[idx - 1].id);
    });

    dom.nextEntryBtn.addEventListener('click', () => {
      const filtered = getFilteredEntries();
      const idx = filtered.findIndex((e) => e.id === state.openId);
      if (idx >= 0 && idx < filtered.length - 1) openDrawer(filtered[idx + 1].id);
    });

    dom.copyMdBtn.addEventListener('click', () => {
      const entry = rawEntries.find((e) => e.id === state.openId);
      if (entry) copyText(entry.citation_md, dom.copyMdBtn, dom.copyMdLabel, 'copyMd');
    });

    dom.copyBibBtn.addEventListener('click', () => {
      const entry = rawEntries.find((e) => e.id === state.openId);
      if (entry) copyText(entry.citation_bibtex, dom.copyBibBtn, dom.copyBibLabel, 'copyBib');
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

      if (e.key === 'Escape') {
        if (state.openId) {
          closeDrawer();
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

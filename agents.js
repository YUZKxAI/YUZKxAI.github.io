(() => {
  'use strict';

  const roles = Array.isArray(window.YUZK_AGENT_ROLES) ? window.YUZK_AGENT_ROLES : [];
  const meta = window.YUZK_AGENT_META || { categories: [] };

  const I18N = {
    zh: {
      docTitle: 'Agent 角色库 — YUZK.AI',
      navAgents: '角色库',
      navTheories: '理论集',
      navProjects: '开源库',
      navContact: '联系',
      pageTitle: 'Agent 角色库',
      pageSubtitle:
        '面向私域电商与 AI 原生全栈工程的结构化提示词规范。按角色定位、核心准则、工作流、输出格式与边界禁忌编写，支持检索与多格式导出。',
      allCategory: '全部',
      searchPlaceholder: '按角色名、标签或关键词搜索… [/]',
      searchAria: '搜索角色、标签或正文关键词',
      emptyTitle: '没有找到匹配的 Agent 角色',
      emptyDesc: '试试切换分类或清空关键词。',
      resetFilters: '重置筛选',
      showingPrefix: '显示',
      showingUnit: '个角色',
      copy: '复制提示词',
      copied: '已复制',
      download: '下载',
      footerHome: '返回主页',
      footerOrchestration: 'Agent 编排专题',
      footerNote: '5 段式结构化 System Prompt 规范',
      tiers: {
        reasoning: '推理旗舰',
        balanced: '均衡主力',
        fast: '低延迟路由',
      },
    },
    en: {
      docTitle: 'Agent Role Library — YUZK.AI',
      navAgents: 'Roles',
      navTheories: 'Theories',
      navProjects: 'Open Source',
      navContact: 'Contact',
      pageTitle: 'Agent Role Library',
      pageSubtitle:
        'Structured System Prompts for private-domain commerce and AI-native full-stack engineering — searchable, versioned, and exportable.',
      allCategory: 'All',
      searchPlaceholder: 'Search roles, tags, or prompt keywords… [/]',
      searchAria: 'Search roles, tags, or prompt keywords',
      emptyTitle: 'No matching Agent roles',
      emptyDesc: 'Try switching category or clearing your search query.',
      resetFilters: 'Reset filters',
      showingPrefix: 'Showing',
      showingUnit: 'roles',
      copy: 'Copy Prompt',
      copied: 'Copied',
      download: 'Download',
      footerHome: 'Back Home',
      footerOrchestration: 'Orchestration Track',
      footerNote: '5-Section Structured System Prompt Spec',
      tiers: {
        reasoning: 'Reasoning',
        balanced: 'Balanced',
        fast: 'Fast Route',
      },
    },
  };

  const state = {
    lang: 'zh',
    theme: 'dark',
    category: 'all',
    query: '',
    format: 'markdown',
    selectedId: roles[0] ? roles[0].id : '',
    copyTimer: null,
  };

  const dom = {
    html: document.documentElement,
    themeMeta: document.querySelector('meta[name="theme-color"]'),
    langToggle: document.getElementById('langToggle'),
    themeToggle: document.getElementById('themeToggle'),
    categoryTabs: document.getElementById('categoryTabs'),
    searchInput: document.getElementById('searchInput'),
    searchClear: document.getElementById('searchClear'),
    listStatus: document.getElementById('listStatus'),
    roleList: document.getElementById('roleList'),
    emptyState: document.getElementById('emptyState'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),
    roleDetail: document.getElementById('roleDetail'),
    detailTitle: document.getElementById('detailTitle'),
    detailAltName: document.getElementById('detailAltName'),
    detailTier: document.getElementById('detailTier'),
    detailSummary: document.getElementById('detailSummary'),
    detailCategory: document.getElementById('detailCategory'),
    detailVersion: document.getElementById('detailVersion'),
    detailUpdated: document.getElementById('detailUpdated'),
    detailSourcePath: document.getElementById('detailSourcePath'),
    detailTags: document.getElementById('detailTags'),
    formatTabs: document.getElementById('formatTabs'),
    copyBtn: document.getElementById('copyBtn'),
    copyBtnLabel: document.getElementById('copyBtnLabel'),
    copyIconCopy: document.querySelector('.btn-icon-copy'),
    copyIconCheck: document.querySelector('.btn-icon-check'),
    downloadBtn: document.getElementById('downloadBtn'),
    downloadBtnLabel: document.getElementById('downloadBtnLabel'),
    markdownSpec: document.getElementById('markdownSpec'),
    codePreview: document.getElementById('codePreview'),
    codePreviewContent: document.getElementById('codePreviewContent'),
    scrollProgress: document.getElementById('scrollProgress'),
  };

  function readQueryParams() {
    const params = new URLSearchParams(window.location.search);
    const qTheme = params.get('theme');
    const qLang = params.get('lang');
    const qFormat = params.get('format');
    const qRole = params.get('role');
    const qCat = params.get('category');

    const storedTheme = window.localStorage.getItem('yuzk_theme');
    const storedLang = window.localStorage.getItem('yuzk_lang');

    state.theme = qTheme === 'light' || qTheme === 'dark' ? qTheme : storedTheme === 'light' ? 'light' : 'dark';
    state.lang = qLang === 'en' || qLang === 'zh' ? qLang : storedLang === 'en' ? 'en' : 'zh';
    if (['markdown', 'mdc', 'json', 'yaml'].includes(qFormat)) {
      state.format = qFormat;
    }
    if (qCat && (qCat === 'all' || meta.categories.some((c) => c.id === qCat))) {
      state.category = qCat;
    }
    if (qRole && roles.some((r) => r.id === qRole)) {
      state.selectedId = qRole;
    }
  }

  function syncUrlState() {
    try {
      const params = new URLSearchParams(window.location.search);
      params.set('theme', state.theme);
      params.set('lang', state.lang);
      params.set('format', state.format);
      if (state.selectedId) params.set('role', state.selectedId);
      const nextUrl = `${window.location.pathname}?${params.toString()}${window.location.hash}`;
      window.history.replaceState(null, '', nextUrl);
    } catch {
      // Ignore file:// history edge cases if browser restricts replaceState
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
      // ignore storage failure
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

    dom.searchInput.placeholder = dict.searchPlaceholder;
    dom.searchInput.setAttribute('aria-label', dict.searchAria);
    dom.downloadBtnLabel.textContent = dict.download;
    if (!dom.copyBtn.classList.contains('is-copied')) {
      dom.copyBtnLabel.textContent = dict.copy;
    }
  }

  function getFilteredRoles() {
    const q = state.query.trim().toLowerCase();
    return roles.filter((role) => {
      if (state.category !== 'all' && role.category !== state.category) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        role.id,
        role.name_zh,
        role.name_en,
        role.summary_zh,
        role.summary_en,
        role.category_zh,
        role.category_en,
        role.tags.join(' '),
        role.prompt_markdown,
      ]
        .join('\n')
        .toLowerCase();
      return haystack.includes(q);
    });
  }

  function renderCategoryTabs() {
    const dict = I18N[state.lang];
    const items = [
      { id: 'all', label: dict.allCategory, count: roles.length },
      ...meta.categories.map((cat) => ({
        id: cat.id,
        label: state.lang === 'zh' ? cat.zh : cat.en,
        count: roles.filter((r) => r.category === cat.id).length,
      })),
    ];

    dom.categoryTabs.innerHTML = '';
    items.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `cat-tab${state.category === item.id ? ' is-active' : ''}`;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', state.category === item.id ? 'true' : 'false');
      btn.dataset.category = item.id;

      const labelSpan = document.createElement('span');
      labelSpan.textContent = item.label;
      const countSpan = document.createElement('span');
      countSpan.className = 'cat-count';
      countSpan.textContent = String(item.count);

      btn.append(labelSpan, countSpan);
      btn.addEventListener('click', () => {
        state.category = item.id;
        ensureSelectedVisible();
        renderAll();
        syncUrlState();
      });
      dom.categoryTabs.appendChild(btn);
    });
  }

  function ensureSelectedVisible() {
    const filtered = getFilteredRoles();
    if (filtered.length === 0) return;
    if (!filtered.some((r) => r.id === state.selectedId)) {
      state.selectedId = filtered[0].id;
    }
  }

  function renderRoleList(filtered) {
    const dict = I18N[state.lang];
    dom.listStatus.textContent = `${dict.showingPrefix} ${filtered.length} / ${roles.length} ${dict.showingUnit}`;
    dom.roleList.innerHTML = '';

    if (filtered.length === 0) {
      dom.emptyState.hidden = false;
      dom.roleDetail.hidden = true;
      return;
    }

    dom.emptyState.hidden = true;
    dom.roleDetail.hidden = false;

    filtered.forEach((role) => {
      const card = document.createElement('button');
      card.type = 'button';
      const isSelected = role.id === state.selectedId;
      card.className = `role-card${isSelected ? ' is-selected' : ''}`;
      card.setAttribute('role', 'option');
      card.setAttribute('aria-selected', isSelected ? 'true' : 'false');

      const top = document.createElement('div');
      top.className = 'role-card-top';

      const cat = document.createElement('span');
      cat.className = 'role-card-cat';
      cat.textContent = state.lang === 'zh' ? role.category_zh : role.category_en;

      const tier = document.createElement('span');
      tier.className = `tier-badge tier-${role.model_tier}`;
      tier.textContent = dict.tiers[role.model_tier] || role.model_tier;
      top.append(cat, tier);

      const title = document.createElement('h3');
      title.className = 'role-card-name';
      title.textContent = state.lang === 'zh' ? role.name_zh : role.name_en;

      const summary = document.createElement('p');
      summary.className = 'role-card-summary';
      summary.textContent = state.lang === 'zh' ? role.summary_zh : role.summary_en;

      const tags = document.createElement('div');
      tags.className = 'role-card-tags';
      role.tags.slice(0, 3).forEach((t) => {
        const span = document.createElement('span');
        span.className = 'tag-chip-mini';
        span.textContent = `#${t}`;
        tags.appendChild(span);
      });

      card.append(top, title, summary, tags);
      card.addEventListener('click', () => {
        state.selectedId = role.id;
        renderAll();
        syncUrlState();
      });
      dom.roleList.appendChild(card);
    });
  }

  function formatInlineMarkdown(text) {
    const escaped = text
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;');
    return escaped
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  }

  function renderSimpleMarkdown(md) {
    const lines = md.split('\n');
    const htmlParts = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Fenced code block
      if (line.trim().startsWith('```')) {
        const codeLines = [];
        i += 1;
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i]);
          i += 1;
        }
        i += 1; // skip closing fence
        const codeEsc = codeLines
          .join('\n')
          .replaceAll('&', '&amp;')
          .replaceAll('<', '&lt;')
          .replaceAll('>', '&gt;');
        htmlParts.push(`<pre><code>${codeEsc}</code></pre>`);
        continue;
      }

      // Unordered list
      if (/^\s*[-*]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
          const itemText = lines[i].replace(/^\s*[-*]\s+/, '');
          items.push(`<li>${formatInlineMarkdown(itemText)}</li>`);
          i += 1;
        }
        htmlParts.push(`<ul>${items.join('')}</ul>`);
        continue;
      }

      // Ordered list (handles indented sub-bullets cleanly)
      if (/^\s*\d+\.\s+/.test(line)) {
        const items = [];
        while (i < lines.length && (/^\s*\d+\.\s+/.test(lines[i]) || /^\s{2,}[-*]\s+/.test(lines[i]))) {
          if (/^\s*\d+\.\s+/.test(lines[i])) {
            const itemText = lines[i].replace(/^\s*\d+\.\s+/, '');
            items.push(`<li>${formatInlineMarkdown(itemText)}</li>`);
          } else {
            const subText = lines[i].replace(/^\s+[-*]\s+/, '');
            items[items.length - 1] = items[items.length - 1].replace(
              /<\/li>$/,
              `<br>· ${formatInlineMarkdown(subText)}</li>`
            );
          }
          i += 1;
        }
        htmlParts.push(`<ol>${items.join('')}</ol>`);
        continue;
      }

      // Sub-headings ### / ####
      if (/^#{3,4}\s+/.test(line)) {
        const title = line.replace(/^#{3,4}\s+/, '');
        htmlParts.push(`<p><strong>${formatInlineMarkdown(title)}</strong></p>`);
        i += 1;
        continue;
      }

      if (!line.trim()) {
        i += 1;
        continue;
      }

      const paraLines = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !lines[i].trim().startsWith('```') &&
        !/^\s*[-*]\s+/.test(lines[i]) &&
        !/^\s*\d+\.\s+/.test(lines[i]) &&
        !/^#{3,4}\s+/.test(lines[i])
      ) {
        paraLines.push(lines[i].trim());
        i += 1;
      }
      htmlParts.push(`<p>${formatInlineMarkdown(paraLines.join(' '))}</p>`);
    }

    return htmlParts.join('');
  }

  function yamlQuote(value) {
    const safe = String(value).replaceAll('"', '\\"');
    return `"${safe}"`;
  }

  function buildExportPayload(role, format, forDownload) {
    if (format === 'markdown') {
      if (!forDownload) {
        return role.prompt_markdown;
      }
      return [
        '---',
        `id: ${role.id}`,
        `name_zh: ${role.name_zh}`,
        `name_en: ${role.name_en}`,
        `category: ${role.category}`,
        `category_zh: ${role.category_zh}`,
        `category_en: ${role.category_en}`,
        `summary_zh: ${role.summary_zh}`,
        `summary_en: ${role.summary_en}`,
        `tags: [${role.tags.join(', ')}]`,
        `model_tier: ${role.model_tier}`,
        `version: ${role.version}`,
        `updated: ${role.updated}`,
        '---',
        '',
        role.prompt_markdown,
        '',
      ].join('\n');
    }

    if (format === 'mdc') {
      return [
        '---',
        `description: ${role.name_en} (${role.name_zh}) — ${role.summary_en}`,
        'globs:',
        'alwaysApply: false',
        '---',
        '',
        `# ${role.name_zh} / ${role.name_en}`,
        '',
        role.prompt_markdown,
        '',
      ].join('\n');
    }

    if (format === 'json') {
      const obj = {
        id: role.id,
        name: { zh: role.name_zh, en: role.name_en },
        category: { id: role.category, zh: role.category_zh, en: role.category_en },
        summary: { zh: role.summary_zh, en: role.summary_en },
        model_tier: role.model_tier,
        version: role.version,
        updated: role.updated,
        tags: role.tags,
        sections: role.sections.reduce((acc, sec) => {
          acc[sec.heading] = sec.content;
          return acc;
        }, {}),
        system_prompt: role.prompt_markdown,
      };
      return JSON.stringify(obj, null, 2);
    }

    // YAML
    const indentedPrompt = role.prompt_markdown
      .split('\n')
      .map((line) => (line ? `  ${line}` : ''))
      .join('\n');

    return [
      `id: ${role.id}`,
      'name:',
      `  zh: ${yamlQuote(role.name_zh)}`,
      `  en: ${yamlQuote(role.name_en)}`,
      'category:',
      `  id: ${role.category}`,
      `  zh: ${yamlQuote(role.category_zh)}`,
      `  en: ${yamlQuote(role.category_en)}`,
      `model_tier: ${role.model_tier}`,
      `version: ${yamlQuote(role.version)}`,
      `updated: ${yamlQuote(role.updated)}`,
      `tags: [${role.tags.join(', ')}]`,
      'summary:',
      `  zh: ${yamlQuote(role.summary_zh)}`,
      `  en: ${yamlQuote(role.summary_en)}`,
      'system_prompt: |',
      indentedPrompt,
    ].join('\n');
  }

  function renderDetail(filtered) {
    const role = filtered.find((r) => r.id === state.selectedId);
    if (!role) return;
    const dict = I18N[state.lang];

    dom.detailTitle.textContent = state.lang === 'zh' ? role.name_zh : role.name_en;
    dom.detailAltName.textContent =
      state.lang === 'zh' ? `${role.name_en} · ${role.id}` : `${role.name_zh} · ${role.id}`;
    dom.detailTier.className = `tier-badge tier-${role.model_tier}`;
    dom.detailTier.textContent = dict.tiers[role.model_tier] || role.model_tier;
    dom.detailSummary.textContent = state.lang === 'zh' ? role.summary_zh : role.summary_en;
    dom.detailCategory.textContent = state.lang === 'zh' ? role.category_zh : role.category_en;
    dom.detailVersion.textContent = `v${role.version}`;
    dom.detailUpdated.textContent = role.updated;
    dom.detailSourcePath.textContent = role.source_path;

    dom.detailTags.innerHTML = '';
    role.tags.forEach((tag) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tag-pill';
      btn.textContent = `#${tag}`;
      btn.addEventListener('click', () => {
        state.query = tag;
        dom.searchInput.value = tag;
        dom.searchClear.hidden = false;
        ensureSelectedVisible();
        renderAll();
        syncUrlState();
      });
      dom.detailTags.appendChild(btn);
    });

    dom.formatTabs.querySelectorAll('.format-tab').forEach((tab) => {
      const isActive = tab.dataset.format === state.format;
      tab.classList.toggle('is-active', isActive);
      tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    if (state.format === 'markdown') {
      dom.markdownSpec.hidden = false;
      dom.codePreview.hidden = true;
      dom.markdownSpec.innerHTML = role.sections
        .map(
          (sec) => `
            <section class="spec-section">
              <h3>${sec.heading}</h3>
              <div class="spec-content">${renderSimpleMarkdown(sec.content)}</div>
            </section>
          `
        )
        .join('');
    } else {
      dom.markdownSpec.hidden = true;
      dom.codePreview.hidden = false;
      dom.codePreviewContent.textContent = buildExportPayload(role, state.format, false);
    }
  }

  function renderAll() {
    applyStaticCopy();
    renderCategoryTabs();
    const filtered = getFilteredRoles();
    renderRoleList(filtered);
    renderDetail(filtered);
  }

  async function copyCurrentPrompt() {
    const role = roles.find((r) => r.id === state.selectedId);
    if (!role) return;
    const text = buildExportPayload(role, state.format, false);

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
    dom.copyBtn.classList.add('is-copied');
    dom.copyBtnLabel.textContent = dict.copied;
    dom.copyIconCopy.hidden = true;
    dom.copyIconCheck.hidden = false;

    window.clearTimeout(state.copyTimer);
    state.copyTimer = window.setTimeout(() => {
      dom.copyBtn.classList.remove('is-copied');
      dom.copyBtnLabel.textContent = I18N[state.lang].copy;
      dom.copyIconCopy.hidden = false;
      dom.copyIconCheck.hidden = true;
    }, 1400);
  }

  function downloadCurrentPrompt() {
    const role = roles.find((r) => r.id === state.selectedId);
    if (!role) return;
    const extMap = { markdown: 'md', mdc: 'mdc', json: 'json', yaml: 'yaml' };
    const ext = extMap[state.format] || 'md';
    const content = buildExportPayload(role, state.format, true);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${role.id}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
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

    dom.searchInput.addEventListener('input', (e) => {
      state.query = e.target.value;
      dom.searchClear.hidden = !state.query;
      ensureSelectedVisible();
      renderAll();
    });

    dom.searchClear.addEventListener('click', () => {
      state.query = '';
      dom.searchInput.value = '';
      dom.searchClear.hidden = true;
      ensureSelectedVisible();
      renderAll();
      dom.searchInput.focus();
    });

    dom.resetFiltersBtn.addEventListener('click', () => {
      state.category = 'all';
      state.query = '';
      dom.searchInput.value = '';
      dom.searchClear.hidden = true;
      ensureSelectedVisible();
      renderAll();
      syncUrlState();
    });

    dom.formatTabs.querySelectorAll('.format-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        state.format = tab.dataset.format;
        renderDetail(getFilteredRoles());
        syncUrlState();
      });
    });

    dom.copyBtn.addEventListener('click', copyCurrentPrompt);
    dom.downloadBtn.addEventListener('click', downloadCurrentPrompt);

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
          ensureSelectedVisible();
          renderAll();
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
  ensureSelectedVisible();
  renderAll();
})();

(() => {
  const I18N = {
    zh: {
      title: 'YUZK.AI — 余泽楷 · 个人 AI 实验室',
      skip: '跳至主要内容',
      navProjects: '项目',
      navContact: '联系',
      heroTitle: '把复杂性收进系统，<br />把确定性交还给用户。',
      heroLead:
        '余泽楷（YU ZEKAI）的独立 AI 实验室。专注构建 AI 原生工具、智能体基础设施与精密仪器级的交互界面。',
      ctaProjects: '浏览项目矩阵',
      ctaGithub: 'GitHub 组织',
      heroQuote: 'Intelligence, instrumented.',
      kbdTheme: '主题',
      kbdLang: '语言',
      opt64: 'Display 主标',
      opt32: 'Retina 视效补偿',
      opt16: '标签页原尺寸',
      modeStandard: '标准',
      modeBlueprint: '蓝图网格',
      modeOptical: '16px 补偿',
      projectsTitle: '产品与开源项目',
      projectsSub: '围绕确定性交互、设计基础设施与智能体工程构建的开源与实验项目。',
      filterAll: '全部',
      filterShipped: '已发布',
      filterLab: '实验室在研',
      statusShipped1: '已发布 · v2.4.0',
      statusShipped2: '已发布 · v1.0.0',
      statusLab1: '实验室在研 · 架构验证',
      statusLab2: '实验室在研 · 内部工具',
      viewRepo: '仓库',
      followOrg: '关注组织',
      proj1Desc:
        '完整的 UI/UX 基础架构、语义化 CSS 变量令牌、39 个组件契约、键盘交互与 AI 原生界面模式规范。',
      proj2Desc:
        '「跃泽锦鲤」512×512 G2 连续曲线矢量主标、11 份全极性真透明 SVG、16px 小尺寸补偿专版与全套站点位图。',
      proj3Desc:
        '面向多智能体协作的可观测执行台：把推理过程、工具调用边界与人工确认节点收进清晰的键盘流工作区。',
      proj4Desc:
        '轻量级提示词与 Agent 回归评测框架：对比模型版本间的行为漂移、延迟分布与结构化输出稳定性。',
      contactTitle: '联系与协作',
      contactSub: '余泽楷（Yu Zekai）— 欢迎围绕 AI 产品工程、智能体交互设计或开源协作来信交流。',
      copyBtn: '复制',
      copiedBtn: '已复制',
      backTop: '顶部 ↑',
    },
    en: {
      title: 'YUZK.AI — Yu Zekai · Personal AI Lab',
      skip: 'Skip to main content',
      navProjects: 'Projects',
      navContact: 'Contact',
      heroTitle: 'Absorb complexity into the system.<br />Return certainty to the user.',
      heroLead:
        'Independent AI lab by Yu Zekai. Building AI-native tools, agent infrastructure, and instrument-grade interfaces.',
      ctaProjects: 'Explore Projects',
      ctaGithub: 'GitHub Org',
      heroQuote: 'Intelligence, instrumented.',
      kbdTheme: 'Theme',
      kbdLang: 'Lang',
      opt64: 'Display Master',
      opt32: 'Retina Optical',
      opt16: 'Tab Favicon',
      modeStandard: 'Standard',
      modeBlueprint: 'Blueprint',
      modeOptical: 'Optical 16px',
      projectsTitle: 'Projects & Open Source',
      projectsSub: 'Open foundations and lab instruments built for deterministic AI workflows.',
      filterAll: 'All',
      filterShipped: 'Shipped',
      filterLab: 'In Lab',
      statusShipped1: 'SHIPPED · v2.4.0',
      statusShipped2: 'SHIPPED · v1.0.0',
      statusLab1: 'IN LAB · PROTOTYPING',
      statusLab2: 'IN LAB · INTERNAL',
      viewRepo: 'Repo',
      followOrg: 'GitHub',
      proj1Desc:
        'Light/dark UI foundations, semantic CSS tokens, 39 component contracts, keyboard specs, and AI-native interaction patterns.',
      proj2Desc:
        '512×512 G2-continuous Koi emblem, 11 polarity-complete SVGs with even-odd cutouts, optical 16px favicon, and OG assets.',
      proj3Desc:
        'Observable multi-agent workbench organizing reasoning traces, tool boundaries, and human checkpoints into a keyboard-first flow.',
      proj4Desc:
        'Lightweight regression harness for prompts and agents, tracking behavior drift, latency spread, and schema stability across builds.',
      contactTitle: 'Contact & Collaboration',
      contactSub:
        'Yu Zekai — open to conversations on AI product engineering, agent interfaces, and open-source collaboration.',
      copyBtn: 'Copy',
      copiedBtn: 'Copied',
      backTop: 'Top ↑',
    },
  };

  const params = new URLSearchParams(window.location.search);
  const root = document.documentElement;
  const metaTheme = document.getElementById('meta-theme-color');

  function setTheme(theme, persist = true) {
    const next = theme === 'light' ? 'light' : 'dark';
    if (next === 'light') {
      root.setAttribute('data-theme', 'light');
      metaTheme?.setAttribute('content', '#FFFFFF');
    } else {
      root.removeAttribute('data-theme');
      metaTheme?.setAttribute('content', '#09090B');
    }
    if (persist) {
      try {
        localStorage.setItem('yuzk_theme', next);
      } catch {}
    }
  }

  let currentLang = 'zh';
  function setLang(lang, persist = true) {
    currentLang = lang === 'en' ? 'en' : 'zh';
    root.lang = currentLang === 'en' ? 'en' : 'zh-CN';
    const dict = I18N[currentLang];
    document.title = dict.title;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      if (!(key in dict)) return;
      if (key === 'heroTitle') {
        el.innerHTML = dict[key];
      } else {
        el.textContent = dict[key];
      }
    });
    if (persist) {
      try {
        localStorage.setItem('yuzk_lang', currentLang);
      } catch {}
    }
  }

  const stagePanel = document.querySelector('.stage-panel');
  const stageDisplay = document.getElementById('stageDisplay');
  const stageOptical = document.getElementById('stageOptical');
  const stageTabs = document.querySelectorAll('.stage-tab');
  const stageCanvas = document.getElementById('stageCanvas');
  const stageCoords = document.getElementById('stageCoords');

  function setStageMode(mode) {
    const valid = ['standard', 'blueprint', 'optical'].includes(mode) ? mode : 'standard';
    stagePanel?.setAttribute('data-stage-mode', valid);
    const isOptical = valid === 'optical';
    if (stageDisplay) stageDisplay.hidden = isOptical;
    if (stageOptical) stageOptical.hidden = !isOptical;
    stageTabs.forEach((btn) => {
      const active = btn.dataset.mode === valid;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
  }

  // Hydrate initial state (URL params override storage for deterministic preview)
  let savedTheme = 'dark';
  let savedLang = 'zh';
  try {
    savedTheme = localStorage.getItem('yuzk_theme') || 'dark';
    savedLang = localStorage.getItem('yuzk_lang') || 'zh';
  } catch {}

  setTheme(params.get('theme') || savedTheme, !params.has('theme'));
  setLang(params.get('lang') || savedLang, !params.has('lang'));
  if (params.has('stage')) {
    setStageMode(params.get('stage'));
  }

  document.getElementById('themeToggle')?.addEventListener('click', () => {
    const isLight = root.getAttribute('data-theme') === 'light';
    setTheme(isLight ? 'dark' : 'light');
  });

  document.getElementById('langToggle')?.addEventListener('click', () => {
    setLang(currentLang === 'zh' ? 'en' : 'zh');
  });

  stageTabs.forEach((tab) => {
    tab.addEventListener('click', () => setStageMode(tab.dataset.mode));
  });

  // Live coordinate telemetry inside the Koi Optical Stage
  stageCanvas?.addEventListener('mousemove', (e) => {
    if (!stageCoords) return;
    const rect = stageCanvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(512, Math.round(((e.clientX - rect.left) / rect.width) * 512)));
    const y = Math.max(0, Math.min(512, Math.round(((e.clientY - rect.top) / rect.height) * 512)));
    stageCoords.textContent = `X:${String(x).padStart(3, '0')} Y:${String(y).padStart(3, '0')}`;
  });

  stageCanvas?.addEventListener('mouseleave', () => {
    if (stageCoords) stageCoords.textContent = 'X:256 Y:256';
  });

  // Project status filter
  const filterBtns = document.querySelectorAll('.filter-btn');
  const projectCards = document.querySelectorAll('#projectsGrid .matrix-cell');
  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.filter;
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      projectCards.forEach((card) => {
        const show = target === 'all' || card.dataset.status === target;
        card.hidden = !show;
      });
    });
  });

  // One-click email copy (<100ms feedback)
  const copyBtn = document.getElementById('copyEmailBtn');
  const copyLabel = document.getElementById('copyEmailLabel');
  let copyTimer = null;
  copyBtn?.addEventListener('click', () => {
    const email = copyBtn.dataset.email || 'dev@yuzk.ai';
    navigator.clipboard?.writeText(email).catch(() => {});
    copyBtn.classList.add('is-copied');
    if (copyLabel) copyLabel.textContent = I18N[currentLang].copiedBtn;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copyBtn.classList.remove('is-copied');
      if (copyLabel) copyLabel.textContent = I18N[currentLang].copyBtn;
    }, 1800);
  });

  // Keyboard shortcuts: T for theme, L for language
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;
    const key = e.key.toLowerCase();
    if (key === 't') {
      const isLight = root.getAttribute('data-theme') === 'light';
      setTheme(isLight ? 'dark' : 'light');
    } else if (key === 'l') {
      setLang(currentLang === 'zh' ? 'en' : 'zh');
    }
  });
})();

import { useEffect, useMemo, useRef, useState } from 'react';
import { MarkdownBlocks } from '../lib/markdown';
import { usePrefs } from '../lib/prefs';
import type { AgentRole, RolesDataset } from '../types/content';

type ExportFormat = 'markdown' | 'mdc' | 'json' | 'yaml';

const UI = {
  zh: {
    pageTitle: 'Agent 角色库',
    pageSubtitle:
      '常用 Agent 角色提示词整理，按角色定位、核心准则、工作流、输出格式与边界禁忌组织，支持检索与多格式导出。',
    allCategory: '全部',
    searchPlaceholder: '按角色名、标签或正文关键词搜索… [/]',
    searchAria: '搜索角色、标签或正文关键词',
    showingPrefix: '共收录',
    showingMid: '个角色 · 显示',
    showingUnit: '个',
    readRole: '查看规范 →',
    backToCatalog: '← 返回角色库',
    copyPrompt: '复制提示词',
    copiedPrompt: '已复制',
    download: '下载',
    emptyTitle: '没有找到匹配的 Agent 角色',
    emptyDesc: '试试切换分类或清空关键词。',
    resetFilters: '重置筛选',
    prevLabel: '← 上一个角色',
    nextLabel: '下一个角色 →',
    nonePrev: '已是首个角色',
    noneNext: '已是末个角色',
    tiers: {
      frontier: '旗舰推理',
      balanced: '均衡主力',
      fast: '高速路由',
    } as Record<string, string>,
  },
  en: {
    pageTitle: 'Agent Role Library',
    pageSubtitle:
      'Structured System Prompt specs for private-domain commerce, full-stack engineering, and product strategy — built around role identity, core principles, workflow, output format, and strict boundaries.',
    allCategory: 'All',
    searchPlaceholder: 'Search roles, tags, or spec keywords… [/]',
    searchAria: 'Search roles, tags, or keywords',
    showingPrefix: 'Total',
    showingMid: 'roles · Showing',
    showingUnit: '',
    readRole: 'Inspect Spec →',
    backToCatalog: '← Back to Role Library',
    copyPrompt: 'Copy Prompt',
    copiedPrompt: 'Copied',
    download: 'Download',
    emptyTitle: 'No matching agent roles',
    emptyDesc: 'Try switching categories or clearing your search query.',
    resetFilters: 'Reset filters',
    prevLabel: '← Previous Role',
    nextLabel: 'Next Role →',
    nonePrev: 'First role',
    noneNext: 'Last role',
    tiers: {
      frontier: 'Frontier',
      balanced: 'Balanced',
      fast: 'Fast',
    } as Record<string, string>,
  },
};

function yamlQuote(value: string): string {
  return `"${String(value).replaceAll('"', '\\"')}"`;
}

function buildExportPayload(role: AgentRole, format: ExportFormat, forDownload: boolean): string {
  if (format === 'markdown') {
    if (!forDownload) return role.prompt_markdown;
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
    const sections = role.sections.reduce<Record<string, string>>((acc, sec) => {
      acc[sec.heading] = sec.content;
      return acc;
    }, {});
    return JSON.stringify(
      {
        id: role.id,
        name: { zh: role.name_zh, en: role.name_en },
        category: { id: role.category, zh: role.category_zh, en: role.category_en },
        summary: { zh: role.summary_zh, en: role.summary_en },
        model_tier: role.model_tier,
        version: role.version,
        updated: role.updated,
        tags: role.tags,
        sections,
        system_prompt: role.prompt_markdown,
      },
      null,
      2
    );
  }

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

export default function AgentsExplorer({ dataset }: { dataset: RolesDataset }) {
  const { lang } = usePrefs();
  const dict = UI[lang];
  const roles = dataset.roles;

  const [category, setCategory] = useState<string>('all');
  const [query, setQuery] = useState<string>('');
  const [roleId, setRoleId] = useState<string>('');
  const [format, setFormat] = useState<ExportFormat>('markdown');
  const [copied, setCopied] = useState<boolean>(false);

  const searchRef = useRef<HTMLInputElement>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  function syncUrl(nextCat: string, nextRole: string, push = false) {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (nextCat !== 'all') url.searchParams.set('category', nextCat);
    else url.searchParams.delete('category');
    if (nextRole) url.searchParams.set('role', nextRole);
    else url.searchParams.delete('role');
    url.searchParams.delete('lang');
    url.searchParams.delete('theme');
    if (push) {
      window.history.pushState({}, '', url);
    } else {
      window.history.replaceState({}, '', url);
    }
  }

  useEffect(() => {
    function readUrl() {
      const params = new URLSearchParams(window.location.search);
      const qCat = params.get('category');
      const qRole = params.get('role');
      setCategory(
        qCat && (qCat === 'all' || dataset.categories.some((c) => c.id === qCat)) ? qCat : 'all'
      );
      setRoleId(qRole && roles.some((r) => r.id === qRole) ? qRole : '');
    }
    readUrl();
    window.addEventListener('popstate', readUrl);
    return () => window.removeEventListener('popstate', readUrl);
  }, [dataset.categories, roles]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if (e.key === '/' && !inInput && !roleId) {
        e.preventDefault();
        searchRef.current?.focus();
        return;
      }

      if (e.key === 'Escape') {
        if (roleId) {
          setRoleId('');
          syncUrl(category, '', true);
          return;
        }
        if (document.activeElement === searchRef.current) {
          if (query) {
            setQuery('');
          } else {
            searchRef.current?.blur();
          }
        }
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [category, query, roleId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return roles.filter((r) => {
      if (category !== 'all' && r.category !== category) return false;
      if (!q) return true;
      const hay = [
        r.id,
        r.name_zh,
        r.name_en,
        r.category_zh,
        r.category_en,
        r.summary_zh,
        r.summary_en,
        ...r.tags,
        r.prompt_markdown,
      ]
        .join('\n')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [category, query, roles]);

  const activeRole = useMemo(() => roles.find((r) => r.id === roleId) || null, [roleId, roles]);

  const pager = useMemo(() => {
    if (!activeRole) return { prev: null, next: null };
    const idx = filtered.findIndex((r) => r.id === activeRole.id);
    return {
      prev: idx > 0 ? filtered[idx - 1] : null,
      next: idx >= 0 && idx < filtered.length - 1 ? filtered[idx + 1] : null,
    };
  }, [activeRole, filtered]);

  function openRole(id: string) {
    setRoleId(id);
    setCopied(false);
    syncUrl(category, id, true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function closeRole() {
    setRoleId('');
    setCopied(false);
    syncUrl(category, '', true);
  }

  function handleCategoryClick(catId: string) {
    setCategory(catId);
    syncUrl(catId, '', false);
  }

  function handleCopy() {
    if (!activeRole) return;
    const payload = buildExportPayload(activeRole, format, false);
    navigator.clipboard?.writeText(payload).catch(() => {});
    setCopied(true);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(false), 1800);
  }

  function handleDownload() {
    if (!activeRole) return;
    const payload = buildExportPayload(activeRole, format, true);
    const extMap: Record<ExportFormat, string> = {
      markdown: 'md',
      mdc: 'mdc',
      json: 'json',
      yaml: 'yaml',
    };
    const blob = new Blob([payload], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeRole.id}.${extMap[format]}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  if (activeRole) {
    const tierLabel = dict.tiers[activeRole.model_tier] || activeRole.model_tier;
    const codeText = format === 'markdown' ? '' : buildExportPayload(activeRole, format, false);

    return (
      <article className="article-view">
        <div className="article-topbar">
          <button type="button" className="back-btn" onClick={closeRole}>
            <span>{dict.backToCatalog}</span>
          </button>

          <div className="article-top-meta">
            <span className={`tier-badge tier-${activeRole.model_tier}`}>{tierLabel}</span>
            <span>·</span>
            <span>v{activeRole.version}</span>
          </div>
        </div>

        <header className="article-header">
          <div className="article-meta-line">
            <span className="article-domain">
              {lang === 'zh' ? activeRole.category_zh : activeRole.category_en}
            </span>
            <span>·</span>
            <time className="mono">{activeRole.updated}</time>
            <span>·</span>
            <code className="meta-path">{activeRole.source_path}</code>
          </div>

          <h1 className="article-title">
            {lang === 'zh' ? activeRole.name_zh : activeRole.name_en}
          </h1>
          <p className="article-alt-title">
            {lang === 'zh'
              ? `${activeRole.name_en} · ${activeRole.id}`
              : `${activeRole.name_zh} · ${activeRole.id}`}
          </p>
          <p className="article-authors">
            {lang === 'zh' ? activeRole.summary_zh : activeRole.summary_en}
          </p>

          <div className="article-tags">
            {activeRole.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                className="tag-pill"
                onClick={() => {
                  setQuery(tag);
                  closeRole();
                }}
              >
                #{tag}
              </button>
            ))}
          </div>
        </header>

        <div className="spec-toolbar">
          <div className="format-tabs" role="tablist" aria-label="Export format">
            {(
              [
                ['markdown', 'Markdown'],
                ['mdc', 'Cursor .mdc'],
                ['json', 'JSON'],
                ['yaml', 'YAML'],
              ] as [ExportFormat, string][]
            ).map(([fmt, label]) => (
              <button
                key={fmt}
                type="button"
                role="tab"
                aria-selected={format === fmt}
                className={`format-tab${format === fmt ? ' is-active' : ''}`}
                onClick={() => setFormat(fmt)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="spec-actions">
            <button
              type="button"
              className={`action-btn action-primary${copied ? ' is-copied' : ''}`}
              onClick={handleCopy}
            >
              <span>{copied ? dict.copiedPrompt : dict.copyPrompt}</span>
            </button>
            <button type="button" className="action-btn" onClick={handleDownload}>
              <span>{dict.download}</span>
            </button>
          </div>
        </div>

        <div className="article-prose">
          {format === 'markdown' ? (
            activeRole.sections.map((sec) => (
              <section key={sec.heading} className="prose-section">
                <h2>{sec.heading}</h2>
                <div className="prose-body">
                  <MarkdownBlocks markdown={sec.content} />
                </div>
              </section>
            ))
          ) : (
            <pre className="code-preview">
              <code>{codeText}</code>
            </pre>
          )}
        </div>

        <nav className="article-pager" aria-label="Role navigation">
          <button
            type="button"
            className="pager-btn pager-prev"
            disabled={!pager.prev}
            onClick={() => pager.prev && openRole(pager.prev.id)}
          >
            <span className="pager-dir">{dict.prevLabel}</span>
            <span className="pager-title">
              {pager.prev
                ? lang === 'zh'
                  ? pager.prev.name_zh
                  : pager.prev.name_en
                : dict.nonePrev}
            </span>
          </button>

          <button
            type="button"
            className="pager-btn pager-next"
            disabled={!pager.next}
            onClick={() => pager.next && openRole(pager.next.id)}
          >
            <span className="pager-dir">{dict.nextLabel}</span>
            <span className="pager-title">
              {pager.next
                ? lang === 'zh'
                  ? pager.next.name_zh
                  : pager.next.name_en
                : dict.noneNext}
            </span>
          </button>
        </nav>
      </article>
    );
  }

  return (
    <>
      <section className="page-intro" aria-labelledby="agents-title">
        <h1 id="agents-title">{dict.pageTitle}</h1>
        <p className="page-subtitle">{dict.pageSubtitle}</p>

        <div className="page-controls">
          <div className="tab-strip" role="tablist" aria-label="Role categories">
            <button
              type="button"
              role="tab"
              aria-selected={category === 'all'}
              className={`tab-btn${category === 'all' ? ' is-active' : ''}`}
              onClick={() => handleCategoryClick('all')}
            >
              <span>{dict.allCategory}</span>
              <span className="tab-count">{roles.length}</span>
            </button>
            {dataset.categories.map((cat) => {
              const count = roles.filter((r) => r.category === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={category === cat.id}
                  className={`tab-btn${category === cat.id ? ' is-active' : ''}`}
                  onClick={() => handleCategoryClick(cat.id)}
                >
                  <span>{lang === 'zh' ? cat.zh : cat.en}</span>
                  <span className="tab-count">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="controls-right">
            <div className="search-field">
              <svg
                className="search-icon"
                viewBox="0 0 24 24"
                width="14"
                height="14"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.8-3.8" />
              </svg>
              <input
                ref={searchRef}
                type="search"
                value={query}
                autoComplete="off"
                spellCheck={false}
                aria-label={dict.searchAria}
                placeholder={dict.searchPlaceholder}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button
                  type="button"
                  className="search-clear"
                  aria-label="Clear search"
                  onClick={() => {
                    setQuery('');
                    searchRef.current?.focus();
                  }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="13"
                    height="13"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="catalog-list-section" aria-label="Agent roles">
        <div className="catalog-status">
          {dict.showingPrefix} {roles.length} {dict.showingMid} {filtered.length}
          {dict.showingUnit ? ` ${dict.showingUnit}` : ''}
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <p className="empty-title">{dict.emptyTitle}</p>
            <p className="empty-desc">{dict.emptyDesc}</p>
            <button
              type="button"
              className="action-btn"
              onClick={() => {
                setCategory('all');
                setQuery('');
                syncUrl('all', '', false);
              }}
            >
              {dict.resetFilters}
            </button>
          </div>
        ) : (
          <div className="post-list">
            {filtered.map((role) => {
              const tierLabel = dict.tiers[role.model_tier] || role.model_tier;
              return (
                <article key={role.id} className="post-item" onClick={() => openRole(role.id)}>
                  <div className="post-meta">
                    <span className="post-domain">
                      {lang === 'zh' ? role.category_zh : role.category_en}
                    </span>
                    <span className={`tier-badge tier-${role.model_tier}`}>{tierLabel}</span>
                    <span>·</span>
                    <span>v{role.version}</span>
                    <span>·</span>
                    <span>{role.updated}</span>
                  </div>

                  <h2 className="post-title">{lang === 'zh' ? role.name_zh : role.name_en}</h2>
                  <p className="post-alt-title">{lang === 'zh' ? role.name_en : role.name_zh}</p>
                  <p className="post-summary">
                    {lang === 'zh' ? role.summary_zh : role.summary_en}
                  </p>

                  <div className="post-foot">
                    <div className="repo-tags">
                      {role.tags.slice(0, 4).map((t) => (
                        <button
                          key={t}
                          type="button"
                          className="tag-pill"
                          onClick={(e) => {
                            e.stopPropagation();
                            setQuery(t);
                          }}
                        >
                          #{t}
                        </button>
                      ))}
                    </div>
                    <span className="post-read-cta">{dict.readRole}</span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}

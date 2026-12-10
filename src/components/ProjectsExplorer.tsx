import { useEffect, useMemo, useRef, useState } from 'react';
import type { ProjectRelations } from '../lib/graph';
import { usePrefs } from '../lib/prefs';
import type { ProjectsDataset } from '../types/content';

type ProjectSort = 'stars' | 'recent';

const UI = {
  zh: {
    pageTitle: 'AI Agent 开源库',
    pageSubtitle: 'AI Agent 相关开源仓库与工具。',
    allCategory: '全部',
    allKind: '全部形态',
    sortStars: '星标高→低',
    sortRecent: '最近活跃 ↓',
    searchPlaceholder: '搜索项目',
    searchAria: '搜索开源仓库、技能、语言或场景',
    emptyTitle: '没有匹配的项目',
    emptyDesc: '换个分类或关键词试试。',
    resetFilters: '重置筛选',
    showingUnit: '个项目',
    bestForLabel: '适用场景:',
    relatedLabel: '关联理论:',
    relatedRoleLabel: '关联角色:',
    copyCmd: '复制',
    copiedCmd: '已复制',
  },
  en: {
    pageTitle: 'AI Agent Open Source Directory',
    pageSubtitle: 'Open-source AI agent repositories and tools.',
    allCategory: 'All',
    allKind: 'All Kinds',
    sortStars: 'Most Stars',
    sortRecent: 'Recently Pushed ↓',
    searchPlaceholder: 'Search repos',
    searchAria: 'Search repositories, skills, languages, or use cases',
    emptyTitle: 'No matching projects',
    emptyDesc: 'Try a different category or keyword.',
    resetFilters: 'Reset filters',
    showingUnit: 'repos',
    bestForLabel: 'Best for:',
    relatedLabel: 'Theories:',
    relatedRoleLabel: 'Roles:',
    copyCmd: 'Copy',
    copiedCmd: 'Copied',
  },
};

function formatStars(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(n);
}

export default function ProjectsExplorer({
  dataset,
  relations = {},
}: {
  dataset: ProjectsDataset;
  relations?: Record<string, ProjectRelations>;
}) {
  const { lang } = usePrefs();
  const dict = UI[lang];
  const projects = dataset.projects;

  const [category, setCategory] = useState<string>('all');
  const [kind, setKind] = useState<string>('all');
  const [sort, setSort] = useState<ProjectSort>('stars');
  const [query, setQuery] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string>('');

  const searchRef = useRef<HTMLInputElement>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  function syncUrl(nextCat: string, nextKind: string, nextSort: ProjectSort, push = false) {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (nextCat !== 'all') url.searchParams.set('category', nextCat);
    else url.searchParams.delete('category');
    if (nextKind !== 'all') url.searchParams.set('kind', nextKind);
    else url.searchParams.delete('kind');
    if (nextSort !== 'stars') url.searchParams.set('sort', nextSort);
    else url.searchParams.delete('sort');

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
      const qKind = params.get('kind');
      const qSort = params.get('sort');
      const qSearch = params.get('q');

      setCategory(
        qCat && (qCat === 'all' || dataset.categories.some((c) => c.id === qCat)) ? qCat : 'all'
      );
      setKind(
        qKind && (qKind === 'all' || dataset.kinds.some((k) => k.id === qKind)) ? qKind : 'all'
      );
      setSort(qSort === 'recent' ? 'recent' : 'stars');
      setQuery(qSearch || '');
    }
    readUrl();
    window.addEventListener('popstate', readUrl);
    return () => window.removeEventListener('popstate', readUrl);
  }, [dataset.categories, dataset.kinds]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if (e.key === '/' && !inInput) {
        e.preventDefault();
        searchRef.current?.focus();
        return;
      }

      if (e.key === 'Escape' && document.activeElement === searchRef.current) {
        if (query) setQuery('');
        else searchRef.current?.blur();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [query]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = projects.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (kind !== 'all' && p.kind !== kind) return false;
      if (!q) return true;
      const hay = [
        p.id,
        p.repo,
        p.category_zh,
        p.category_en,
        p.kind_zh,
        p.kind_en,
        p.language,
        p.summary_zh,
        p.summary_en,
        p.best_for_zh,
        p.best_for_en,
        ...p.tags,
      ]
        .join('\n')
        .toLowerCase();
      return hay.includes(q);
    });

    return list.sort((a, b) => {
      if (sort === 'recent') {
        const cmp = String(b.pushed_at || '').localeCompare(String(a.pushed_at || ''));
        return cmp !== 0 ? cmp : b.stars - a.stars;
      }
      return b.stars - a.stars;
    });
  }, [category, kind, projects, query, sort]);

  function copyCmd(id: string, cmd: string) {
    navigator.clipboard?.writeText(cmd).catch(() => {});
    setCopiedId(id);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopiedId(''), 1800);
  }

  return (
    <>
      <section className="page-intro" aria-labelledby="projects-title">
        <h1 id="projects-title">{dict.pageTitle}</h1>
        <p className="page-subtitle">{dict.pageSubtitle}</p>

        <div className="page-controls">
          <div className="tab-strip" role="tablist" aria-label="Project categories">
            <button
              type="button"
              role="tab"
              aria-selected={category === 'all'}
              className={`tab-btn${category === 'all' ? ' is-active' : ''}`}
              onClick={() => {
                setCategory('all');
                syncUrl('all', kind, sort, false);
              }}
            >
              <span>{dict.allCategory}</span>
              <span className="tab-count">{projects.length}</span>
            </button>

            {dataset.categories.map((cat) => {
              const count = projects.filter((p) => p.category === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={category === cat.id}
                  className={`tab-btn${category === cat.id ? ' is-active' : ''}`}
                  onClick={() => {
                    setCategory(cat.id);
                    syncUrl(cat.id, kind, sort, false);
                  }}
                >
                  <span>{lang === 'zh' ? cat.zh : cat.en}</span>
                  <span className="tab-count">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="kind-row">
            <div className="pill-strip" role="tablist" aria-label="Project kinds">
              <button
                type="button"
                role="tab"
                aria-selected={kind === 'all'}
                className={`pill-btn${kind === 'all' ? ' is-active' : ''}`}
                onClick={() => {
                  setKind('all');
                  syncUrl(category, 'all', sort, false);
                }}
              >
                <span>{dict.allKind}</span>
                <span className="pill-count">{projects.length}</span>
              </button>

              {dataset.kinds.map((k) => {
                const count = projects.filter((p) => p.kind === k.id).length;
                return (
                  <button
                    key={k.id}
                    type="button"
                    role="tab"
                    aria-selected={kind === k.id}
                    className={`pill-btn${kind === k.id ? ' is-active' : ''}`}
                    onClick={() => {
                      setKind(k.id);
                      syncUrl(category, k.id, sort, false);
                    }}
                  >
                    <span>{lang === 'zh' ? k.zh : k.en}</span>
                    <span className="pill-count">{count}</span>
                  </button>
                );
              })}
            </div>

            <div className="controls-right">
              <button
                type="button"
                className="sort-btn"
                onClick={() => {
                  const nextSort: ProjectSort = sort === 'stars' ? 'recent' : 'stars';
                  setSort(nextSort);
                  syncUrl(category, kind, nextSort, false);
                }}
              >
                <span>{sort === 'stars' ? dict.sortStars : dict.sortRecent}</span>
              </button>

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
        </div>
      </section>

      <section className="catalog-list-section" aria-label="Curated repositories">
        <div className="catalog-status">
          {filtered.length === projects.length
            ? `${projects.length} ${dict.showingUnit}`
            : `${filtered.length} / ${projects.length} ${dict.showingUnit}`}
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
                setKind('all');
                setSort('stars');
                setQuery('');
                syncUrl('all', 'all', 'stars', false);
              }}
            >
              {dict.resetFilters}
            </button>
          </div>
        ) : (
          <div className="repo-list">
            {filtered.map((p) => (
              <article key={p.id} className="repo-item">
                <div className="repo-meta">
                  <span className="repo-cat">{lang === 'zh' ? p.category_zh : p.category_en}</span>
                  <span className="repo-kind">{lang === 'zh' ? p.kind_zh : p.kind_en}</span>
                  <span>·</span>
                  <span className="repo-stars">★ {formatStars(p.stars)}</span>
                  <span>·</span>
                  <span>{p.language}</span>
                  {p.license && (
                    <>
                      <span>·</span>
                      <span>{p.license}</span>
                    </>
                  )}
                  <span>·</span>
                  <span>{p.pushed_at}</span>
                </div>

                <div className="repo-head">
                  <a
                    className="repo-title-link"
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <h2 className="repo-title">
                      <span className="repo-owner">{p.owner}/</span>
                      <span className="repo-name">{p.name}</span>
                    </h2>
                  </a>
                  <a className="repo-ext" href={p.url} target="_blank" rel="noopener noreferrer">
                    GitHub ↗
                  </a>
                </div>

                <p className="repo-summary">{lang === 'zh' ? p.summary_zh : p.summary_en}</p>

                <p className="repo-bestfor">
                  <span className="repo-bestfor-key">{dict.bestForLabel}</span>
                  {lang === 'zh' ? p.best_for_zh : p.best_for_en}
                </p>

                {relations[p.id] &&
                  (relations[p.id].theories.length > 0 || relations[p.id].roles.length > 0) && (
                    <div className="repo-relations">
                      {relations[p.id].theories.length > 0 && (
                        <div className="repo-rel-row">
                          <span className="repo-rel-key">{dict.relatedLabel}</span>
                          <div className="repo-rel-links">
                            {relations[p.id].theories.slice(0, 3).map((t) => (
                              <a
                                key={t.id}
                                className="repo-rel-link"
                                href={`/theories/${encodeURIComponent(t.id)}/`}
                              >
                                {lang === 'zh' ? t.title_zh : t.title_en}
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                      {relations[p.id].roles.length > 0 && (
                        <div className="repo-rel-row">
                          <span className="repo-rel-key">{dict.relatedRoleLabel}</span>
                          <div className="repo-rel-links">
                            {relations[p.id].roles.map((r) => (
                              <a
                                key={r.id}
                                className="repo-rel-link"
                                href={`/agents/?role=${encodeURIComponent(r.id)}`}
                              >
                                {lang === 'zh' ? r.name_zh : r.name_en}
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                <div className="repo-foot">
                  <div className="repo-tags">
                    {p.tags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        className="tag-pill"
                        onClick={() => setQuery(tag)}
                      >
                        #{tag}
                      </button>
                    ))}
                  </div>

                  {p.install_cmd && (
                    <div className="cmd-chip">
                      <code className="cmd-code">{p.install_cmd}</code>
                      <button
                        type="button"
                        className={`cmd-copy-btn${copiedId === p.id ? ' is-copied' : ''}`}
                        onClick={() => copyCmd(p.id, p.install_cmd)}
                      >
                        {copiedId === p.id ? dict.copiedCmd : dict.copyCmd}
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

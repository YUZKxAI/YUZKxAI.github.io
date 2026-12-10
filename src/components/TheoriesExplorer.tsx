import { useEffect, useMemo, useRef, useState } from 'react';
import { usePrefs } from '../lib/prefs';
import type { TheoryCatalogDataset } from '../types/content';

type SortOrder = 'desc' | 'asc';

const UI = {
  zh: {
    pageTitle: 'AI 理论集',
    pageSubtitle: 'AI 论文、工程文章与原始引用。',
    allDomain: '全部',
    allSubtopic: '全部主题',
    sortDesc: '年份新→旧',
    sortAsc: '年份旧→新',
    searchPlaceholder: '搜索',
    searchAria: '搜索理论、作者或关键词',
    bannerTitlePrefix: 'Agent 编排专题（',
    bannerTitleSuffix: ' 篇）',
    bannerDesc: 'Harness 工程 · 上下文工程 · 多代理协作 · 编排架构 · 工具与协议 · 规划与搜索',
    enterTopicBtn: '进入专题 →',
    dossierTitle: 'Agent 编排专题',
    dossierDesc: '2022–2026 年 Agent 编排相关论文、文章与协议。',
    emptyTitle: '没有匹配的条目',
    emptyDesc: '换个领域或关键词试试。',
    resetFilters: '重置筛选',
    showingUnit: '篇',
    scopeLabel: '作用域',
    paperLink: '原文 ↗',
    siteLink: '网址 ↗',
    repoLink: '仓库 ↗',
    readMore: '阅读全文 →',
    minRead: '分钟阅读',
    tracksLink: '专题路径',
    bibLink: 'BibTeX',
    rssLink: 'RSS',
  },
  en: {
    pageTitle: 'AI Theory Anthology',
    pageSubtitle: 'AI papers, engineering notes, and citations.',
    allDomain: 'All',
    allSubtopic: 'All Topics',
    sortDesc: 'Newest First',
    sortAsc: 'Oldest First',
    searchPlaceholder: 'Search',
    searchAria: 'Search theories, authors, or keywords',
    bannerTitlePrefix: 'Agent Orchestration (',
    bannerTitleSuffix: ')',
    bannerDesc:
      'Harness Engineering · Context Engineering · Multi-Agent Systems · Architecture · Protocols · Planning',
    enterTopicBtn: 'Open Topic →',
    dossierTitle: 'Agent Orchestration',
    dossierDesc: '2022–2026 papers, engineering notes, and protocols on agent orchestration.',
    emptyTitle: 'No matching entries',
    emptyDesc: 'Try a different domain or keyword.',
    resetFilters: 'Reset filters',
    showingUnit: 'essays',
    scopeLabel: 'Scope',
    paperLink: 'Paper ↗',
    siteLink: 'Site ↗',
    repoLink: 'Repo ↗',
    readMore: 'Read Essay →',
    minRead: 'min read',
    tracksLink: 'Tracks',
    bibLink: 'BibTeX',
    rssLink: 'RSS',
  },
};

export default function TheoriesExplorer({ dataset }: { dataset: TheoryCatalogDataset }) {
  const { lang } = usePrefs();
  const dict = UI[lang];
  const entries = dataset.entries;

  const [domain, setDomain] = useState<string>('all');
  const [subtopic, setSubtopic] = useState<string>('all');
  const [sort, setSort] = useState<SortOrder>('desc');
  const [query, setQuery] = useState<string>('');

  const searchRef = useRef<HTMLInputElement>(null);

  function syncUrl(
    nextDomain: string,
    nextSubtopic: string,
    nextSort: SortOrder,
    nextQuery: string,
    push = false
  ) {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (nextDomain !== 'all') url.searchParams.set('domain', nextDomain);
    else url.searchParams.delete('domain');

    if (nextDomain === 'agents' && nextSubtopic !== 'all')
      url.searchParams.set('subtopic', nextSubtopic);
    else url.searchParams.delete('subtopic');

    if (nextSort !== 'desc') url.searchParams.set('sort', nextSort);
    else url.searchParams.delete('sort');

    const trimmedQuery = nextQuery.trim();
    if (trimmedQuery) url.searchParams.set('q', trimmedQuery);
    else url.searchParams.delete('q');

    url.searchParams.delete('entry');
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
      const qEntry = params.get('entry');
      if (qEntry && entries.some((e) => e.id === qEntry)) {
        window.location.replace(`/theories/${encodeURIComponent(qEntry)}/${window.location.hash}`);
        return;
      }

      const qDomain = params.get('domain');
      const qSub = params.get('subtopic');
      const qSort = params.get('sort');
      const qSearch = params.get('q') || '';

      const nextDomain =
        qDomain && (qDomain === 'all' || dataset.domains.some((d) => d.id === qDomain))
          ? qDomain
          : 'all';
      setDomain(nextDomain);
      setSubtopic(
        nextDomain === 'agents' &&
          qSub &&
          (qSub === 'all' || dataset.subtopics.some((s) => s.id === qSub))
          ? qSub
          : 'all'
      );
      setSort(qSort === 'asc' ? 'asc' : 'desc');
      setQuery(qSearch);
    }
    readUrl();
    window.addEventListener('popstate', readUrl);
    return () => window.removeEventListener('popstate', readUrl);
  }, [dataset.domains, dataset.subtopics, entries]);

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
        if (query) {
          setQuery('');
          syncUrl(domain, subtopic, sort, '', false);
        } else {
          searchRef.current?.blur();
        }
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [domain, query, sort, subtopic]);

  const agentEntries = useMemo(() => entries.filter((e) => e.domain === 'agents'), [entries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = entries.filter((e) => {
      if (domain !== 'all' && e.domain !== domain) return false;
      if (domain === 'agents' && subtopic !== 'all' && e.subtopic !== subtopic) return false;
      if (!q) return true;
      const hay = [
        e.id,
        e.title_zh,
        e.title_en,
        e.domain_zh,
        e.domain_en,
        e.subtopic_zh || '',
        e.subtopic_en || '',
        e.authors,
        e.org,
        e.summary_zh,
        e.summary_en,
        e.scope_zh,
        e.scope_en,
        e.impact_zh,
        e.impact_en,
        e.paper_title,
        ...e.tags,
      ]
        .join('\n')
        .toLowerCase();
      return hay.includes(q);
    });

    return list.sort((a, b) => {
      const da = String(a.published || a.year || '');
      const db = String(b.published || b.year || '');
      const cmp = sort === 'asc' ? da.localeCompare(db) : db.localeCompare(da);
      return cmp !== 0 ? cmp : a.id.localeCompare(b.id);
    });
  }, [domain, entries, query, sort, subtopic]);

  function selectDomain(nextDomain: string, push = false) {
    const nextSub = nextDomain === 'agents' ? subtopic : 'all';
    setDomain(nextDomain);
    if (nextDomain !== 'agents') setSubtopic('all');
    syncUrl(nextDomain, nextSub, sort, query, push);
  }

  return (
    <>
      <section className="page-intro" aria-labelledby="theories-title">
        <h1 id="theories-title">{dict.pageTitle}</h1>
        <p className="page-subtitle">{dict.pageSubtitle}</p>

        <div className="page-controls">
          <div className="tab-strip" role="tablist" aria-label="Theory domains">
            <button
              type="button"
              role="tab"
              aria-selected={domain === 'all'}
              className={`tab-btn${domain === 'all' ? ' is-active' : ''}`}
              onClick={() => selectDomain('all', false)}
            >
              <span>{dict.allDomain}</span>
              <span className="tab-count">{entries.length}</span>
            </button>

            {dataset.domains.map((domItem) => {
              const count = entries.filter((e) => e.domain === domItem.id).length;
              return (
                <button
                  key={domItem.id}
                  type="button"
                  role="tab"
                  aria-selected={domain === domItem.id}
                  className={`tab-btn${domain === domItem.id ? ' is-active' : ''}`}
                  onClick={() => selectDomain(domItem.id, false)}
                >
                  <span>{lang === 'zh' ? domItem.zh : domItem.en}</span>
                  <span className="tab-count">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="controls-right">
            <button
              type="button"
              className="sort-btn"
              onClick={() => {
                const nextSort: SortOrder = sort === 'desc' ? 'asc' : 'desc';
                setSort(nextSort);
                syncUrl(domain, subtopic, nextSort, query, false);
              }}
            >
              <span>{sort === 'desc' ? dict.sortDesc : dict.sortAsc}</span>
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
                onChange={(e) => {
                  const next = e.target.value;
                  setQuery(next);
                  syncUrl(domain, subtopic, sort, next, false);
                }}
              />
              {query && (
                <button
                  type="button"
                  className="search-clear"
                  aria-label="Clear search"
                  onClick={() => {
                    setQuery('');
                    syncUrl(domain, subtopic, sort, '', false);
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

      <section className="catalog-list-section" aria-label="Theory articles">
        {domain !== 'agents' ? (
          <aside className="topic-banner">
            <div className="topic-banner-text">
              <p className="topic-banner-title">
                {dict.bannerTitlePrefix}
                {agentEntries.length}
                {dict.bannerTitleSuffix}
              </p>
              <p className="topic-banner-desc">{dict.bannerDesc}</p>
            </div>
            <button
              type="button"
              className="topic-enter-btn"
              onClick={() => {
                setQuery('');
                setSubtopic('all');
                setDomain('agents');
                syncUrl('agents', 'all', sort, '', true);
              }}
            >
              {dict.enterTopicBtn}
            </button>
          </aside>
        ) : (
          <aside className="topic-dossier">
            <h2 className="topic-dossier-title">{dict.dossierTitle}</h2>
            <p className="topic-dossier-desc">{dict.dossierDesc}</p>
            <div
              className="subtopic-tabs"
              role="tablist"
              aria-label="Agent orchestration subtopics"
            >
              <button
                type="button"
                role="tab"
                aria-selected={subtopic === 'all'}
                className={`pill-btn${subtopic === 'all' ? ' is-active' : ''}`}
                onClick={() => {
                  setSubtopic('all');
                  syncUrl('agents', 'all', sort, query, false);
                }}
              >
                <span>{dict.allSubtopic}</span>
                <span className="pill-count">{agentEntries.length}</span>
              </button>

              {dataset.subtopics.map((sub) => {
                const count = agentEntries.filter((e) => e.subtopic === sub.id).length;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    role="tab"
                    aria-selected={subtopic === sub.id}
                    className={`pill-btn${subtopic === sub.id ? ' is-active' : ''}`}
                    onClick={() => {
                      setSubtopic(sub.id);
                      syncUrl('agents', sub.id, sort, query, false);
                    }}
                  >
                    <span>{lang === 'zh' ? sub.zh : sub.en}</span>
                    <span className="pill-count">{count}</span>
                  </button>
                );
              })}
            </div>
          </aside>
        )}

        <div className="catalog-status catalog-status-bar">
          <span>
            {filtered.length === entries.length
              ? `${entries.length} ${dict.showingUnit}`
              : `${filtered.length} / ${entries.length} ${dict.showingUnit}`}
          </span>
          <span className="catalog-status-links">
            <a href="/tracks/">{dict.tracksLink}</a>
            <span>·</span>
            <a href="/theories.bib">{dict.bibLink}</a>
            <span>·</span>
            <a href="/rss.xml">{dict.rssLink}</a>
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <p className="empty-title">{dict.emptyTitle}</p>
            <p className="empty-desc">{dict.emptyDesc}</p>
            <button
              type="button"
              className="action-btn"
              onClick={() => {
                setDomain('all');
                setSubtopic('all');
                setSort('desc');
                setQuery('');
                syncUrl('all', 'all', 'desc', '', false);
              }}
            >
              {dict.resetFilters}
            </button>
          </div>
        ) : (
          <div className="post-list">
            {filtered.map((entry) => {
              const subLabel = lang === 'zh' ? entry.subtopic_zh : entry.subtopic_en;
              const entryHref = `/theories/${encodeURIComponent(entry.id)}/`;
              return (
                <article
                  key={entry.id}
                  className="post-item"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    const target = e.target as HTMLElement | null;
                    if (target?.closest('a, button')) return;
                    if (window.getSelection()?.toString()) return;
                    window.location.href = entryHref;
                  }}
                >
                  <div className="post-meta">
                    <span className="post-domain">
                      {lang === 'zh' ? entry.domain_zh : entry.domain_en}
                    </span>
                    {subLabel && <span className="post-subtopic">{subLabel}</span>}
                    <span>·</span>
                    <span>{entry.published || entry.year}</span>
                    <span>·</span>
                    <span>{entry.org}</span>
                    <span>·</span>
                    <span>
                      {entry.read_minutes} {dict.minRead}
                    </span>
                  </div>

                  <h2 className="post-title">
                    <a className="post-title-link" href={entryHref}>
                      {lang === 'zh' ? entry.title_zh : entry.title_en}
                    </a>
                  </h2>
                  <p className="post-alt-title">
                    {lang === 'zh' ? entry.title_en : entry.title_zh}
                  </p>
                  <p className="post-summary">
                    {lang === 'zh' ? entry.summary_zh : entry.summary_en}
                  </p>

                  <div className="post-foot">
                    <p className="post-scope">
                      <span className="post-scope-tag">{dict.scopeLabel}:</span>
                      {lang === 'zh' ? entry.scope_zh : entry.scope_en}
                    </p>
                    <div className="post-links">
                      {entry.paper_url && (
                        <a
                          className="post-ext-link"
                          href={entry.paper_url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {dict.paperLink}
                        </a>
                      )}
                      {entry.website_url && (
                        <a
                          className="post-ext-link"
                          href={entry.website_url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {dict.siteLink}
                        </a>
                      )}
                      {entry.repo_url && (
                        <a
                          className="post-ext-link"
                          href={entry.repo_url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {dict.repoLink}
                        </a>
                      )}
                      <a className="post-read-cta" href={entryHref}>
                        {dict.readMore}
                      </a>
                    </div>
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

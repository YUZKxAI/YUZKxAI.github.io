import { useEffect, useMemo, useRef, useState } from 'react';
import { MarkdownBlocks } from '../lib/markdown';
import { usePrefs } from '../lib/prefs';
import type { TheoriesDataset, TheoryEntry } from '../types/content';

type SortOrder = 'desc' | 'asc';

const UI = {
  zh: {
    pageTitle: 'AI 理论集',
    pageSubtitle:
      '按基础架构、推理对齐、多模态、系统推理、记忆检索、Agent 编排与应用落地整理，点击任意条目阅读全文与引用。',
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
      '整理 2022–2026 年 Agent 编排相关的论文、工程文章与协议，默认按发布时间从新到旧排列。',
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
    backToCatalog: '← 返回理论集',
    backToTopic: '← 返回 Agent 编排专题',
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
    minRead: '分钟阅读',
  },
  en: {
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
    bannerDesc:
      'Harness Engineering · Context Engineering · Multi-Agent Systems · Architecture · Protocols · Planning',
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
    backToCatalog: '← Back to Anthology',
    backToTopic: '← Back to Agent Orchestration',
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
    minRead: 'min read',
  },
};

export default function TheoriesExplorer({ dataset }: { dataset: TheoriesDataset }) {
  const { lang } = usePrefs();
  const dict = UI[lang];
  const entries = dataset.entries;

  const [domain, setDomain] = useState<string>('all');
  const [subtopic, setSubtopic] = useState<string>('all');
  const [sort, setSort] = useState<SortOrder>('desc');
  const [query, setQuery] = useState<string>('');
  const [entryId, setEntryId] = useState<string>('');
  const [copiedType, setCopiedType] = useState<'md' | 'bib' | ''>('');

  const searchRef = useRef<HTMLInputElement>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  function syncUrl(
    nextDomain: string,
    nextSubtopic: string,
    nextSort: SortOrder,
    nextEntry: string,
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

    if (nextEntry) url.searchParams.set('entry', nextEntry);
    else url.searchParams.delete('entry');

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
      const qDomain = params.get('domain');
      const qSub = params.get('subtopic');
      const qSort = params.get('sort');
      const qEntry = params.get('entry');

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
      setEntryId(qEntry && entries.some((e) => e.id === qEntry) ? qEntry : '');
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

      if (e.key === '/' && !inInput && !entryId) {
        e.preventDefault();
        searchRef.current?.focus();
        return;
      }

      if (e.key === 'Escape') {
        if (entryId) {
          setEntryId('');
          syncUrl(domain, subtopic, sort, '', true);
          return;
        }
        if (document.activeElement === searchRef.current) {
          if (query) setQuery('');
          else searchRef.current?.blur();
        }
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [domain, entryId, query, sort, subtopic]);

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
        e.paper_title,
        ...e.tags,
        e.body_markdown,
      ]
        .join('\n')
        .toLowerCase();
      return hay.includes(q);
    });

    return list.sort((a, b) => {
      const da = String(a.published || a.year || '');
      const db = String(b.published || b.year || '');
      return sort === 'asc' ? da.localeCompare(db) : db.localeCompare(da);
    });
  }, [domain, entries, query, sort, subtopic]);

  const activeEntry = useMemo<TheoryEntry | null>(
    () => entries.find((e) => e.id === entryId) || null,
    [entries, entryId]
  );

  const pager = useMemo(() => {
    if (!activeEntry) return { prev: null, next: null };
    const idx = filtered.findIndex((e) => e.id === activeEntry.id);
    return {
      prev: idx > 0 ? filtered[idx - 1] : null,
      next: idx >= 0 && idx < filtered.length - 1 ? filtered[idx + 1] : null,
    };
  }, [activeEntry, filtered]);

  function openEntry(id: string) {
    setEntryId(id);
    setCopiedType('');
    syncUrl(domain, subtopic, sort, id, true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function closeEntry() {
    setEntryId('');
    setCopiedType('');
    syncUrl(domain, subtopic, sort, '', true);
  }

  function selectDomain(nextDomain: string, push = false) {
    const nextSub = nextDomain === 'agents' ? subtopic : 'all';
    setDomain(nextDomain);
    if (nextDomain !== 'agents') setSubtopic('all');
    syncUrl(nextDomain, nextSub, sort, '', push);
  }

  function copyCitation(kind: 'md' | 'bib', text: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedType(kind);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopiedType(''), 1800);
  }

  if (activeEntry) {
    const subtopicLabel = lang === 'zh' ? activeEntry.subtopic_zh : activeEntry.subtopic_en;
    return (
      <article className="article-view">
        <div className="article-topbar">
          <button type="button" className="back-btn" onClick={closeEntry}>
            <span>{domain === 'agents' ? dict.backToTopic : dict.backToCatalog}</span>
          </button>

          <div className="article-top-meta">
            <span>
              {activeEntry.read_minutes} {dict.minRead}
            </span>
            <span>·</span>
            <a href="#references" className="jump-link">
              {dict.jumpRefs}
            </a>
          </div>
        </div>

        <header className="article-header">
          <div className="article-meta-line">
            <span className="article-domain">
              {lang === 'zh' ? activeEntry.domain_zh : activeEntry.domain_en}
            </span>
            {subtopicLabel && <span className="article-subtopic">{subtopicLabel}</span>}
            <span>·</span>
            <time className="mono">{activeEntry.published || activeEntry.year}</time>
            <span>·</span>
            <span>{activeEntry.org}</span>
          </div>

          <h1 className="article-title">
            {lang === 'zh' ? activeEntry.title_zh : activeEntry.title_en}
          </h1>
          <p className="article-alt-title">
            {lang === 'zh' ? activeEntry.title_en : activeEntry.title_zh}
          </p>
          <p className="article-authors">{activeEntry.authors}</p>
        </header>

        <aside className="scope-lead" aria-label="Scope and impact">
          <div className="scope-lead-row">
            <span className="scope-lead-key">{dict.scopeLabel}</span>
            <p className="scope-lead-val">
              {lang === 'zh' ? activeEntry.scope_zh : activeEntry.scope_en}
            </p>
          </div>
          <div className="scope-lead-row">
            <span className="scope-lead-key">{dict.impactLabel}</span>
            <p className="scope-lead-val">
              {lang === 'zh' ? activeEntry.impact_zh : activeEntry.impact_en}
            </p>
          </div>
        </aside>

        <div className="article-prose">
          {activeEntry.sections.map((sec) => (
            <section key={sec.heading} className="prose-section">
              <h2>{sec.heading}</h2>
              <div className="prose-body">
                <MarkdownBlocks markdown={sec.content} />
              </div>
            </section>
          ))}
        </div>

        <section id="references" className="article-references" aria-labelledby="refs-heading">
          <div className="refs-header">
            <h2 id="refs-heading">{dict.refHeading}</h2>
            <div className="citation-actions">
              <button
                type="button"
                className={`cite-btn${copiedType === 'md' ? ' is-copied' : ''}`}
                onClick={() => copyCitation('md', activeEntry.citation_md)}
              >
                <span>{copiedType === 'md' ? dict.copied : dict.copyMd}</span>
              </button>
              <button
                type="button"
                className={`cite-btn${copiedType === 'bib' ? ' is-copied' : ''}`}
                onClick={() => copyCitation('bib', activeEntry.citation_bibtex)}
              >
                <span>{copiedType === 'bib' ? dict.copied : dict.copyBib}</span>
              </button>
            </div>
          </div>

          <dl className="ref-list">
            <div className="ref-item">
              <dt>{dict.refAuthors}</dt>
              <dd>
                {activeEntry.authors} ({activeEntry.org})
              </dd>
            </div>
            <div className="ref-item">
              <dt>{dict.refPaper}</dt>
              <dd>
                {activeEntry.paper_url ? (
                  <a
                    className="ref-link"
                    href={activeEntry.paper_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {activeEntry.paper_title} ↗
                  </a>
                ) : (
                  activeEntry.paper_title
                )}
              </dd>
            </div>
            {activeEntry.website_url && (
              <div className="ref-item">
                <dt>{dict.refSite}</dt>
                <dd>
                  <a
                    className="ref-link"
                    href={activeEntry.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {activeEntry.website_url} ↗
                  </a>
                </dd>
              </div>
            )}
            {activeEntry.repo_url && (
              <div className="ref-item">
                <dt>{dict.refRepo}</dt>
                <dd>
                  <a
                    className="ref-link"
                    href={activeEntry.repo_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {activeEntry.repo_url} ↗
                  </a>
                </dd>
              </div>
            )}
          </dl>

          <div className="article-tags">
            {activeEntry.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                className="tag-pill"
                onClick={() => {
                  setQuery(tag);
                  closeEntry();
                }}
              >
                #{tag}
              </button>
            ))}
          </div>
        </section>

        <nav className="article-pager" aria-label="Article navigation">
          <button
            type="button"
            className="pager-btn pager-prev"
            disabled={!pager.prev}
            onClick={() => pager.prev && openEntry(pager.prev.id)}
          >
            <span className="pager-dir">{dict.prevLabel}</span>
            <span className="pager-title">
              {pager.prev
                ? lang === 'zh'
                  ? pager.prev.title_zh
                  : pager.prev.title_en
                : dict.noneLabel}
            </span>
          </button>

          <button
            type="button"
            className="pager-btn pager-next"
            disabled={!pager.next}
            onClick={() => pager.next && openEntry(pager.next.id)}
          >
            <span className="pager-dir">{dict.nextLabel}</span>
            <span className="pager-title">
              {pager.next
                ? lang === 'zh'
                  ? pager.next.title_zh
                  : pager.next.title_en
                : dict.noneNextLabel}
            </span>
          </button>
        </nav>
      </article>
    );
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
                syncUrl(domain, subtopic, nextSort, '', false);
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
                  syncUrl('agents', 'all', sort, '', false);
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
                      syncUrl('agents', sub.id, sort, '', false);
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

        <div className="catalog-status">
          {dict.showingPrefix} {entries.length} {dict.showingMid} {filtered.length}{' '}
          {dict.showingUnit}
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
              return (
                <article key={entry.id} className="post-item" onClick={() => openEntry(entry.id)}>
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

                  <h2 className="post-title">{lang === 'zh' ? entry.title_zh : entry.title_en}</h2>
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
                          onClick={(e) => e.stopPropagation()}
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
                          onClick={(e) => e.stopPropagation()}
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
                          onClick={(e) => e.stopPropagation()}
                        >
                          {dict.repoLink}
                        </a>
                      )}
                      <span className="post-read-cta">{dict.readMore}</span>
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

#!/usr/bin/env node
/**
 * Fetch primary metadata from a GitHub repository or arXiv paper URL referenced
 * in a GitHub Issue, validate/insert a schema-compliant draft into src/data/,
 * and emit structured metadata for the Draft PR workflow.
 *
 * Usage:
 *   node scripts/ingest-from-issue.mjs --issue-number 42 --out-meta /tmp/ingest-meta.json
 *   node scripts/ingest-from-issue.mjs --test
 */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const projectsPath = resolve(root, 'src/data/projects.json');
const theoriesPath = resolve(root, 'src/data/theories.json');

const DOMAIN_ZH_MAP = {
  foundation: { zh: '基础架构', en: 'Foundations & Architecture' },
  reasoning: { zh: '推理对齐', en: 'Reasoning & Alignment' },
  multimodal: { zh: '多模态', en: 'Multimodal & Embodied' },
  systems: { zh: '系统推理', en: 'AI Systems & Infra' },
  retrieval: { zh: '记忆检索', en: 'Memory & Retrieval' },
  agents: { zh: 'Agent 编排', en: 'Agent Orchestration' },
  applications: { zh: '应用落地', en: 'AI Applications' },
};

export function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--test' || arg === '--dry-run') {
      opts[arg.slice(2)] = true;
    } else if (arg.startsWith('--')) {
      opts[arg.slice(2)] = argv[i + 1] ?? '';
      i += 1;
    }
  }
  return opts;
}

export function extractTarget(text) {
  const src = String(text || '');
  const ghMatch = src.match(/https:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/i);
  if (ghMatch) {
    const owner = ghMatch[1];
    const repoName = ghMatch[2].replace(/\.git$/i, '').replace(/[),.;]+$/, '');
    if (
      owner &&
      repoName &&
      !['orgs', 'topics', 'search', 'settings', 'marketplace'].includes(owner.toLowerCase())
    ) {
      return {
        type: 'github',
        repo: `${owner}/${repoName}`,
        url: `https://github.com/${owner}/${repoName}`,
      };
    }
  }

  const arxivMatch = src.match(
    /https?:\/\/(?:www\.)?arxiv\.org\/(?:abs|pdf)\/([0-9]{4}\.[0-9]{4,5}(?:v\d+)?|[a-z-]+\/\d{7})/i
  );
  if (arxivMatch) {
    const cleanId = arxivMatch[1].replace(/\.pdf$/i, '').replace(/v\d+$/i, '');
    return {
      type: 'arxiv',
      arxivId: cleanId,
      url: `https://arxiv.org/abs/${cleanId}`,
    };
  }

  return null;
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseArxivAtom(xml) {
  const entryMatch = String(xml || '').match(/<entry>([\s\S]*?)<\/entry>/);
  if (!entryMatch) {
    throw new Error('arXiv Atom response does not contain an <entry> element.');
  }
  const entry = entryMatch[1];
  const titleMatch = entry.match(/<title>([\s\S]*?)<\/title>/);
  const summaryMatch = entry.match(/<summary>([\s\S]*?)<\/summary>/);
  const publishedMatch = entry.match(/<published>(\d{4}-\d{2}-\d{2})T/);
  const authorMatches = [...entry.matchAll(/<author>\s*<name>([\s\S]*?)<\/name>/g)];

  const title = decodeXmlEntities(titleMatch?.[1] || '');
  const summary = decodeXmlEntities(summaryMatch?.[1] || '');
  const published = publishedMatch?.[1] || new Date().toISOString().slice(0, 10);
  const year = Number(published.slice(0, 4));
  const authors = authorMatches.map((m) => decodeXmlEntities(m[1])).filter(Boolean);

  if (!title || !summary) {
    throw new Error('arXiv entry missing title or abstract summary.');
  }

  return {
    title,
    summary,
    published,
    year,
    authors: authors.length > 0 ? authors.join(', ') : 'Unknown Authors',
    firstAuthorSurname:
      authors.length > 0 ? slugify(authors[0].split(/\s+/).pop() || 'author') : 'author',
  };
}

export function inferProjectCategoryAndKind(meta, textHint = '') {
  const blob = [
    meta.description || '',
    ...(meta.topics || []),
    meta.full_name || '',
    textHint || '',
  ]
    .join(' ')
    .toLowerCase();

  let category = 'coding-agents';
  let kind = 'agent';

  if (/\bmcp\b|model-context-protocol/.test(blob)) {
    category = 'mcp-plugins';
    kind = 'mcp';
  } else if (/\bskill\b|skills|agents\.md/.test(blob)) {
    category = 'skills';
    kind = 'skill';
  } else if (/sandbox|browser|playwright|container|firecracker|e2b/.test(blob)) {
    category = 'browser-sandbox';
    kind = 'infra';
  } else if (/memory|\brag\b|vector|retrieval|mem0/.test(blob)) {
    category = 'memory-rag';
    kind = 'infra';
  } else if (/eval|benchmark|gateway|proxy|router|observability/.test(blob)) {
    category = 'evals-gateway';
    kind = 'infra';
  } else if (/orchestrat|multi-agent|workflow|langgraph|autogen|crew/.test(blob)) {
    category = 'orchestration';
    kind = 'framework';
  }

  return { category, kind };
}

export function inferTheoryDomain(textHint = '') {
  const lower = String(textHint || '').toLowerCase();
  if (/reasoning|cot|rlhf|dpo|grpo|rlaif|test-time/.test(lower)) return 'reasoning';
  if (/multimodal|vision|vla|diffusion|video|audio/.test(lower)) return 'multimodal';
  if (/attention|cuda|kernel|vllm|kv-cache|quantization|serving|system/.test(lower))
    return 'systems';
  if (/rag|retrieval|memory|memgpt|context/.test(lower)) return 'retrieval';
  if (/transformer|scaling|mamba|moe|lora|foundation/.test(lower)) return 'foundation';
  if (/application|sdk|generative ui/.test(lower)) return 'applications';
  return 'agents';
}

export function buildProjectDraft(dataset, repoMeta, textHint = '') {
  const existing = dataset.projects.find(
    (p) => p.repo.toLowerCase() === String(repoMeta.full_name).toLowerCase()
  );
  if (existing) {
    return { status: 'duplicate', existingId: existing.id, repo: existing.repo };
  }

  const { category, kind } = inferProjectCategoryAndKind(repoMeta, textHint);
  const catMeta = dataset.categories.find((c) => c.id === category) || dataset.categories[0];
  const kindMeta = dataset.kinds.find((k) => k.id === kind) || dataset.kinds[0];
  const [owner, name] = String(repoMeta.full_name).split('/', 2);

  let id = slugify(name) || slugify(repoMeta.full_name);
  if (dataset.projects.some((p) => p.id === id)) {
    id = slugify(`${owner}-${name}`);
  }

  const desc = String(repoMeta.description || `${repoMeta.full_name} repository`).trim();
  const topics = Array.isArray(repoMeta.topics) ? repoMeta.topics.slice(0, 5) : [];
  const tags = topics.length > 0 ? topics : [catMeta.id];
  const spdx = repoMeta.license?.spdx_id;
  const license = spdx && spdx !== 'NOASSERTION' ? spdx : 'See upstream';

  const entry = {
    id,
    repo: repoMeta.full_name,
    url: `https://github.com/${repoMeta.full_name}`,
    category: catMeta.id,
    kind: kindMeta.id,
    stars: Number(repoMeta.stargazers_count ?? 0),
    language: repoMeta.language || '-',
    license,
    pushed_at: String(repoMeta.pushed_at || new Date().toISOString()).slice(0, 10),
    summary_zh: desc,
    summary_en: desc,
    best_for_zh: `${catMeta.zh}场景（待补充中文编辑摘要）`,
    best_for_en: `${catMeta.en} workflows`,
    tags,
    install_cmd: `git clone https://github.com/${repoMeta.full_name}.git`,
    owner,
    name,
    category_zh: catMeta.zh,
    category_en: catMeta.en,
    kind_zh: kindMeta.zh,
    kind_en: kindMeta.en,
  };

  return { status: 'ok', entry };
}

export function buildTheoryDraft(dataset, arxivId, paper, textHint = '') {
  const targetUrl = `https://arxiv.org/abs/${arxivId}`;
  const existing = dataset.entries.find((e) => e.paper_url === targetUrl);
  if (existing) {
    return { status: 'duplicate', existingId: existing.id, url: targetUrl };
  }

  const domainId = inferTheoryDomain(`${paper.title} ${textHint}`);
  const dom = DOMAIN_ZH_MAP[domainId] || DOMAIN_ZH_MAP.agents;

  let id = slugify(paper.title.split(':')[0] || arxivId) || `arxiv-${slugify(arxivId)}`;
  if (dataset.entries.some((e) => e.id === id)) {
    id = `${id}-${slugify(arxivId)}`;
  }

  let citationKey = `${paper.firstAuthorSurname}${paper.year}${slugify(id.split('-')[0] || 'paper')}`;
  if (dataset.entries.some((e) => e.citation_key === citationKey)) {
    citationKey = `${citationKey}${arxivId.replace(/\D/g, '').slice(-4)}`;
  }

  const shortAbstract =
    paper.summary.length > 260 ? `${paper.summary.slice(0, 257).trimEnd()}...` : paper.summary;
  const sections = dataset.mandatory_sections.map((heading, idx) => ({
    heading,
    content:
      idx === 0
        ? paper.summary
        : idx === 1
          ? `围绕 ${paper.title} 提出的核心问题与适用范围（草稿，待补充中文细化）。`
          : idx === 2
            ? `${shortAbstract}`
            : `实验与工程落地的边界条件待审阅补充（原始链接：${targetUrl}）。`,
  }));

  const bodyMarkdown = sections.map((s) => `## ${s.heading}\n\n${s.content}`).join('\n\n');
  const citationMd = `${paper.authors} (${paper.year}). *${paper.title}*. arXiv:${arxivId}. Paper/Article: ${targetUrl}`;
  const citationBibtex = [
    `@article{${citationKey},`,
    `  title = {${paper.title}},`,
    `  author = {${paper.authors}},`,
    `  year = {${paper.year}},`,
    `  organization = {arXiv},`,
    `  url = {${targetUrl}}`,
    '}',
  ].join('\n');

  const entry = {
    id,
    title_zh: `${paper.title}（草稿）`,
    title_en: paper.title,
    domain: domainId,
    domain_zh: dom.zh,
    domain_en: dom.en,
    year: paper.year,
    published: paper.published,
    authors: paper.authors,
    org: 'arXiv',
    summary_zh: shortAbstract,
    summary_en: shortAbstract,
    scope_zh: `${dom.zh}研究与工程实践（待补充中文作用域说明）`,
    scope_en: `${dom.en} research and engineering`,
    impact_zh: `收录自 arXiv:${arxivId}（待人工审阅补充影响评估）`,
    impact_en: `Indexed from arXiv:${arxivId}`,
    paper_title: paper.title,
    paper_url: targetUrl,
    website_url: '',
    repo_url: '',
    tags: [domainId, 'arxiv'],
    citation_key: citationKey,
    subtopic: '',
    subtopic_zh: '',
    subtopic_en: '',
    citation_md: citationMd,
    citation_bibtex: citationBibtex,
    read_minutes: 4,
    source_path: `entries/${domainId}/${id}.md`,
    sections,
    body_markdown: bodyMarkdown,
  };

  return { status: 'ok', entry };
}

async function fetchGitHubRepo(repo, token) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'yuzk-ai-ingest',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`https://api.github.com/repos/${repo}`, { headers });
  if (!res.ok) {
    throw new Error(`GitHub API ${res.status} for ${repo}: ${await res.text()}`);
  }
  return res.json();
}

async function fetchArxivPaper(arxivId) {
  const res = await fetch(
    `https://export.arxiv.org/api/query?id_list=${encodeURIComponent(arxivId)}`,
    {
      headers: { 'User-Agent': 'yuzk-ai-ingest/1.0' },
    }
  );
  if (!res.ok) {
    throw new Error(`arXiv API ${res.status} for ${arxivId}`);
  }
  return parseArxivAtom(await res.text());
}

function runTests() {
  const ghTarget = extractTarget('请收录 https://github.com/modelcontextprotocol/servers.git');
  assert.deepEqual(ghTarget, {
    type: 'github',
    repo: 'modelcontextprotocol/servers',
    url: 'https://github.com/modelcontextprotocol/servers',
  });

  const arxivTarget = extractTarget('Paper: https://arxiv.org/pdf/2205.14135v2.pdf');
  assert.deepEqual(arxivTarget, {
    type: 'arxiv',
    arxivId: '2205.14135',
    url: 'https://arxiv.org/abs/2205.14135',
  });

  const sampleXml = `<feed><entry><title>FlashAttention:\n Fast Attention</title><published>2022-05-27T17:00:00Z</published><summary>IO-aware exact attention.</summary><author><name>Tri Dao</name></author></entry></feed>`;
  const parsedPaper = parseArxivAtom(sampleXml);
  assert.equal(parsedPaper.year, 2022);
  assert.equal(parsedPaper.published, '2022-05-27');
  assert.equal(parsedPaper.authors, 'Tri Dao');

  const mockProjects = {
    count: 0,
    categories: [{ id: 'mcp-plugins', zh: 'MCP 插件', en: 'MCP Servers & Protocols' }],
    kinds: [{ id: 'mcp', zh: 'MCP / 协议', en: 'MCP / Protocol' }],
    projects: [],
  };
  const projDraft = buildProjectDraft(mockProjects, {
    full_name: 'example/mcp-demo',
    description: 'MCP server demo',
    topics: ['mcp'],
    stargazers_count: 100,
    language: 'Rust',
    license: { spdx_id: 'MIT' },
    pushed_at: '2026-12-01T00:00:00Z',
  });
  assert.equal(projDraft.status, 'ok');
  assert.equal(projDraft.entry.category, 'mcp-plugins');

  mockProjects.projects.push(projDraft.entry);
  assert.equal(
    buildProjectDraft(mockProjects, { full_name: 'example/mcp-demo' }).status,
    'duplicate'
  );

  const mockTheories = {
    count: 0,
    mandatory_sections: ['理论简介', '作用域与核心作用', '核心机制', '工程实践与边界'],
    entries: [],
  };
  const theoryDraft = buildTheoryDraft(mockTheories, '2205.14135', parsedPaper);
  assert.equal(theoryDraft.status, 'ok');
  assert.equal(theoryDraft.entry.sections.length, 4);
  assert.ok(theoryDraft.entry.citation_bibtex.includes('@article{'));

  console.log('All ingest-from-issue.mjs tests passed (5 suites).');
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.test) {
    runTests();
    return;
  }

  const issueNumber = Number(opts['issue-number'] || process.env.ISSUE_NUMBER || 0);
  const issueTitle = opts['issue-title'] ?? process.env.ISSUE_TITLE ?? '';
  const issueBody = opts['issue-body'] ?? process.env.ISSUE_BODY ?? '';
  const outMetaPath = opts['out-meta'] || '/tmp/ingest-meta.json';
  const prBodyPath = opts['pr-body'] || '/tmp/ingest-pr-body.md';
  const token = (process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '').trim();

  const combinedText = `${issueTitle}\n${issueBody}`;
  const target = extractTarget(combinedText);

  const writeMeta = (obj) => {
    writeFileSync(outMetaPath, `${JSON.stringify(obj, null, 2)}\n`, 'utf8');
  };

  if (!target) {
    writeMeta({
      status: 'unsupported',
      reason: 'No supported GitHub repository or arXiv URL found in issue.',
    });
    console.log('Unsupported: no GitHub repo or arXiv URL found.');
    return;
  }

  if (target.type === 'github') {
    const dataset = JSON.parse(readFileSync(projectsPath, 'utf8'));
    const repoMeta = await fetchGitHubRepo(target.repo, token);
    const res = buildProjectDraft(dataset, repoMeta, combinedText);
    if (res.status === 'duplicate') {
      writeMeta({
        status: 'duplicate',
        scope: 'projects',
        reason: `Repository \`${res.repo}\` already exists as \`${res.existingId}\` in \`src/data/projects.json\`.`,
      });
      return;
    }

    const categoryOrder = new Map(dataset.categories.map((c, idx) => [c.id, idx]));
    dataset.projects.push(res.entry);
    dataset.projects.sort((a, b) => {
      if (b.stars !== a.stars) return b.stars - a.stars;
      const ca = categoryOrder.get(a.category) ?? 99;
      const cb = categoryOrder.get(b.category) ?? 99;
      if (ca !== cb) return ca - cb;
      return a.repo.toLowerCase().localeCompare(b.repo.toLowerCase());
    });
    dataset.count = dataset.projects.length;

    if (!opts['dry-run']) {
      writeFileSync(projectsPath, `${JSON.stringify(dataset, null, 2)}\n`, 'utf8');
    }

    const prTitle = `content(projects): add ${res.entry.repo}`;
    const prBody = [
      issueNumber > 0 ? `Closes #${issueNumber}` : '',
      '',
      '## Draft Ingest Summary',
      '',
      `- Source: ${res.entry.url}`,
      `- Category / Kind: \`${res.entry.category}\` / \`${res.entry.kind}\``,
      `- Stars: ★ ${res.entry.stars} · Language: ${res.entry.language} · License: ${res.entry.license}`,
      '',
      '> Auto-generated from primary GitHub API metadata via `ai:ingest`. Review bilingual fields (`best_for_zh`, `summary_zh`) and mirror upstream in `ai-ecosystem` if desired before marking Ready for Review.',
    ]
      .filter((line, idx) => idx > 0 || line !== '')
      .join('\n');
    writeFileSync(prBodyPath, `${prBody}\n`, 'utf8');

    writeMeta({
      status: 'ok',
      scope: 'projects',
      id: res.entry.id,
      title: prTitle,
      changed_file: 'src/data/projects.json',
      pr_body_path: prBodyPath,
    });
    console.log(`Prepared draft project PR for ${res.entry.repo}.`);
    return;
  }

  const dataset = JSON.parse(readFileSync(theoriesPath, 'utf8'));
  const paper = await fetchArxivPaper(target.arxivId);
  const res = buildTheoryDraft(dataset, target.arxivId, paper, combinedText);
  if (res.status === 'duplicate') {
    writeMeta({
      status: 'duplicate',
      scope: 'theories',
      reason: `Paper \`${res.url}\` already exists as \`${res.existingId}\` in \`src/data/theories.json\`.`,
    });
    return;
  }

  dataset.entries.unshift(res.entry);
  dataset.count = dataset.entries.length;
  if (!opts['dry-run']) {
    writeFileSync(theoriesPath, `${JSON.stringify(dataset, null, 2)}\n`, 'utf8');
  }

  const prTitle = `content(theories): add ${res.entry.id}`;
  const prBody = [
    issueNumber > 0 ? `Closes #${issueNumber}` : '',
    '',
    '## Draft Ingest Summary',
    '',
    `- Paper: ${res.entry.paper_title}`,
    `- URL: ${res.entry.paper_url}`,
    `- Authors: ${res.entry.authors}`,
    `- Domain: \`${res.entry.domain}\` · Published: ${res.entry.published}`,
    '',
    '> Auto-generated from primary arXiv Atom metadata via `ai:ingest`. Review Chinese translation and 4 mandatory sections before marking Ready for Review.',
  ]
    .filter((line, idx) => idx > 0 || line !== '')
    .join('\n');
  writeFileSync(prBodyPath, `${prBody}\n`, 'utf8');

  writeMeta({
    status: 'ok',
    scope: 'theories',
    id: res.entry.id,
    title: prTitle,
    changed_file: 'src/data/theories.json',
    pr_body_path: prBodyPath,
  });
  console.log(`Prepared draft theory PR for ${res.entry.id}.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

#!/usr/bin/env node
/**
 * Sync broken-link audit results from `yuzk-check links --json-out`
 * into a single deduplicated GitHub Issue titled:
 *   [Link Audit] Broken external links detected
 */
import { appendFileSync, readFileSync } from 'node:fs';

const ISSUE_TITLE = '[Link Audit] Broken external links detected';

function parseArgs(argv) {
  const opts = { report: '' };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--report') {
      opts.report = argv[i + 1] ?? '';
      i += 1;
    }
  }
  return opts;
}

function appendSummary(markdown) {
  const summaryFile = process.env.GITHUB_STEP_SUMMARY;
  if (summaryFile) {
    appendFileSync(summaryFile, `${markdown}\n`, 'utf8');
  }
}

async function ghApi(repo, token, path, init = {}) {
  const res = await fetch(`https://api.github.com/repos/${repo}${path}`, {
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'yuzk-ai-link-audit',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init.headers || {}),
    },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub API ${res.status} on ${path}: ${body}`);
  }
  return res.json();
}

function buildIssueBody(report, brokenItems) {
  const lines = [
    'Automated weekly link audit detected broken external URLs.',
    '',
    `- Checked: ${report.checked}`,
    `- OK: ${report.ok}`,
    `- Warn (rate-limited / bot-protected): ${report.warn}`,
    `- Broken: ${report.broken}`,
    '',
    '| URL | Status / Error | Referenced By |',
    '| --- | --- | --- |',
  ];

  for (const item of brokenItems) {
    const status = item.status ? `HTTP ${item.status}` : item.error || 'Request error';
    const safeStatus = String(status).replace(/\|/g, '\\|').slice(0, 120);
    const refs = (item.refs || []).map((r) => `\`${r}\``).join(', ');
    lines.push(`| ${item.url} | ${safeStatus} | ${refs} |`);
  }

  return `${lines.join('\n')}\n`;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.report) {
    throw new Error('--report <path> is required');
  }

  const report = JSON.parse(readFileSync(opts.report, 'utf8'));
  const brokenItems = (report.results || []).filter((item) => item.outcome === 'broken');
  const warnItems = (report.results || []).filter((item) => item.outcome === 'warn');

  const summaryLines = [
    '### External Link Audit',
    '',
    `- Checked: **${report.checked}** · OK: **${report.ok}** · Warn: **${report.warn}** · Broken: **${report.broken}**`,
  ];
  if (warnItems.length > 0) {
    summaryLines.push('', '<details><summary>Warnings (bot-protected / 429)</summary>', '');
    for (const w of warnItems) {
      summaryLines.push(
        `- ${w.url} (${w.error || `HTTP ${w.status}`}) — ${(w.refs || []).join(', ')}`
      );
    }
    summaryLines.push('', '</details>');
  }
  appendSummary(summaryLines.join('\n'));

  const token = (process.env.GITHUB_TOKEN || '').trim();
  const repo = (process.env.GITHUB_REPOSITORY || '').trim();
  if (!token || !repo) {
    console.log('GITHUB_TOKEN or GITHUB_REPOSITORY unset; skipping issue sync.');
    return;
  }

  const openIssues = await ghApi(repo, token, '/issues?state=open&per_page=100');
  const existing = openIssues.find((issue) => !issue.pull_request && issue.title === ISSUE_TITLE);

  if (brokenItems.length > 0) {
    const body = buildIssueBody(report, brokenItems);
    if (existing) {
      await ghApi(repo, token, `/issues/${existing.number}`, {
        method: 'PATCH',
        body: JSON.stringify({ body }),
      });
      console.log(`Updated existing link audit issue #${existing.number}.`);
    } else {
      const created = await ghApi(repo, token, '/issues', {
        method: 'POST',
        body: JSON.stringify({
          title: ISSUE_TITLE,
          body,
          labels: ['bug'],
        }),
      });
      console.log(`Opened link audit issue #${created.number}.`);
    }
    return;
  }

  if (existing) {
    await ghApi(repo, token, `/issues/${existing.number}/comments`, {
      method: 'POST',
      body: JSON.stringify({
        body: `All ${report.checked} external URLs passed (0 broken). Closing this audit issue.`,
      }),
    });
    await ghApi(repo, token, `/issues/${existing.number}`, {
      method: 'PATCH',
      body: JSON.stringify({ state: 'closed' }),
    });
    console.log(`Closed resolved link audit issue #${existing.number}.`);
  } else {
    console.log('Zero broken links detected; no audit issue needed.');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

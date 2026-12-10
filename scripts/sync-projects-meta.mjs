#!/usr/bin/env node
/**
 * Refresh open-source repository metadata (stars, language, license, pushed_at)
 * in `src/data/projects.json` via GitHub REST API.
 * Usage:
 *   node scripts/sync-projects-meta.mjs [--dry-run] [--report /tmp/meta-report.md]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const projectsPath = resolve(root, 'src/data/projects.json');

function parseArgs(argv) {
  const opts = { dryRun: false, report: '' };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--report') {
      opts.report = argv[i + 1] ?? '';
      i += 1;
    }
  }
  return opts;
}

async function fetchRepoMeta(repo, token) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'yuzk-ai-sync-projects-meta',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`https://api.github.com/repos/${repo}`, { headers });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub API ${res.status} for ${repo}: ${body}`);
  }
  return res.json();
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const token = (process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '').trim();
  const dataset = JSON.parse(readFileSync(projectsPath, 'utf8'));

  const categoryOrder = new Map(dataset.categories.map((cat, index) => [cat.id, index]));
  const changes = [];
  const archivedRepos = [];

  for (const project of dataset.projects) {
    const meta = await fetchRepoMeta(project.repo, token);
    const nextStars = Number(meta.stargazers_count ?? project.stars);
    const nextLanguage = meta.language || '-';
    const spdx = meta.license?.spdx_id;
    const nextLicense = spdx && spdx !== 'NOASSERTION' ? spdx : project.license;
    const nextPushedAt = String(meta.pushed_at || project.pushed_at).slice(0, 10);

    if (meta.archived === true) {
      archivedRepos.push(project.repo);
    }

    const diffs = [];
    if (project.stars !== nextStars) {
      diffs.push(`stars ${project.stars} -> ${nextStars}`);
      project.stars = nextStars;
    }
    if (project.language !== nextLanguage) {
      diffs.push(`language ${project.language} -> ${nextLanguage}`);
      project.language = nextLanguage;
    }
    if (project.license !== nextLicense) {
      diffs.push(`license ${project.license} -> ${nextLicense}`);
      project.license = nextLicense;
    }
    if (project.pushed_at !== nextPushedAt) {
      diffs.push(`pushed_at ${project.pushed_at} -> ${nextPushedAt}`);
      project.pushed_at = nextPushedAt;
    }

    if (diffs.length > 0) {
      changes.push({ repo: project.repo, diffs });
    }
  }

  dataset.projects.sort((a, b) => {
    if (b.stars !== a.stars) return b.stars - a.stars;
    const catA = categoryOrder.get(a.category) ?? 99;
    const catB = categoryOrder.get(b.category) ?? 99;
    if (catA !== catB) return catA - catB;
    return a.repo.toLowerCase().localeCompare(b.repo.toLowerCase());
  });
  dataset.count = dataset.projects.length;

  const lines = [
    `## Open-Source Metadata Refresh`,
    '',
    `- Checked: ${dataset.projects.length} repositories`,
    `- Updated: ${changes.length} repositories`,
  ];
  if (archivedRepos.length > 0) {
    lines.push(`- Archived upstream: ${archivedRepos.map((r) => `\`${r}\``).join(', ')}`);
  }
  if (changes.length > 0) {
    lines.push('', '| Repository | Changes |', '| --- | --- |');
    for (const item of changes.slice(0, 30)) {
      lines.push(`| \`${item.repo}\` | ${item.diffs.join(', ')} |`);
    }
    if (changes.length > 30) {
      lines.push(`| _...and ${changes.length - 30} more_ | |`);
    }
  }
  const reportText = `${lines.join('\n')}\n`;

  if (changes.length > 0 && !opts.dryRun) {
    writeFileSync(projectsPath, `${JSON.stringify(dataset, null, 2)}\n`, 'utf8');
  }

  if (opts.report) {
    writeFileSync(opts.report, reportText, 'utf8');
  }

  console.log(
    `Checked ${dataset.projects.length} repos; ${changes.length} changed${opts.dryRun ? ' (dry-run)' : ''}.`
  );
  if (archivedRepos.length > 0) {
    console.log(`Archived upstream: ${archivedRepos.join(', ')}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

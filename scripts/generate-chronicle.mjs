#!/usr/bin/env node
/**
 * Generate src/data/chronicle.json automatically from Git tags (v*) and
 * conventional milestone commits (feat:, milestone:, release:, or [chronicle]).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const overridesPath = resolve(root, 'src/data/chronicle-overrides.json');
const outPath = resolve(root, 'src/data/chronicle.json');

function git(args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trimEnd();
}

function readJson(path, fallback) {
  if (!existsSync(path)) return fallback;
  return JSON.parse(readFileSync(path, 'utf8'));
}

function parseSemverTuple(tag) {
  const m = /^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?/.exec(tag);
  if (!m) return [0, 0, 0];
  return [Number(m[1] || 0), Number(m[2] || 0), Number(m[3] || 0)];
}

function compareVersionsAsc(a, b) {
  const pa = parseSemverTuple(a.version);
  const pb = parseSemverTuple(b.version);
  for (let i = 0; i < 3; i += 1) {
    if (pa[i] !== pb[i]) return pa[i] - pb[i];
  }
  return a.version.localeCompare(b.version);
}

function cleanCommitTitle(subject) {
  return subject
    .replace(/^(feat|milestone|release)(\([^)]+\))?:\s*/i, '')
    .replace(/\s*\[chronicle\]\s*/gi, ' ')
    .trim();
}

function firstParagraph(body) {
  if (!body) return '';
  const cleaned = body.replace(/\s*\[chronicle\]\s*/gi, ' ').trim();
  const blocks = cleaned.split(/\n\s*\n/).map((b) => b.replace(/\s+/g, ' ').trim());
  return blocks.find(Boolean) || '';
}

function getTags() {
  const raw = git(['tag', '-l', 'v*']);
  if (!raw) return [];
  return raw
    .split('\n')
    .map((t) => t.trim())
    .filter(Boolean)
    .map((version) => {
      const commitSha = git(['rev-list', '-n', '1', version]).trim();
      const subject = git(['for-each-ref', '--format=%(contents:subject)', `refs/tags/${version}`]).trim();
      const body = git(['for-each-ref', '--format=%(contents:body)', `refs/tags/${version}`]).trim();
      return { version, commitSha, subject, body };
    })
    .sort(compareVersionsAsc);
}

function getCommitsInRange(startCommit, nextStartCommit) {
  let hasParent = false;
  try {
    execFileSync('git', ['rev-parse', '--verify', `${startCommit}^`], {
      cwd: root,
      stdio: ['ignore', 'ignore', 'ignore'],
    });
    hasParent = true;
  } catch {
    hasParent = false;
  }

  const upper = nextStartCommit ? `${nextStartCommit}^` : 'HEAD';
  const revSpec = hasParent ? `${startCommit}^..${upper}` : upper;
  const raw = git(['log', '--format=%h%x1f%ad%x1f%s%x1f%b%x1e', '--date=short', revSpec]);

  return raw
    .split('\x1e')
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => {
      const [hash, date, subject, body = ''] = chunk.split('\x1f');
      return {
        hash: (hash || '').trim(),
        date: (date || '').trim(),
        subject: (subject || '').trim(),
        body: (body || '').trim(),
      };
    });
}

function shouldIncludeCommit(commit, includeSet, excludeSet) {
  if (excludeSet.has(commit.hash)) return false;
  if (/\[skip\s+chronicle\]/i.test(`${commit.subject}\n${commit.body}`)) return false;
  if (includeSet.has(commit.hash)) return true;
  if (/^(feat|milestone|release)(\([^)]+\))?:\s*/i.test(commit.subject)) return true;
  if (/\[chronicle\]/i.test(`${commit.subject}\n${commit.body}`)) return true;
  return false;
}

function main() {
  const overrides = readJson(overridesPath, {});
  const includeSet = new Set(overrides.include_commits || []);
  const excludeSet = new Set(overrides.exclude_commits || []);
  const releaseOverrides = overrides.release_overrides || {};
  const commitOverrides = overrides.commit_overrides || {};

  const theoriesCount = (readJson(resolve(root, 'src/data/theories.json'), { entries: [] }).entries || []).length;
  const projectsCount = (readJson(resolve(root, 'src/data/projects.json'), { projects: [] }).projects || []).length;
  const rolesCount = (readJson(resolve(root, 'src/data/roles.json'), { roles: [] }).roles || []).length;

  const tags = getTags();
  if (tags.length === 0) {
    throw new Error('No v* git tags found. Create at least one annotated tag (e.g. v1.0).');
  }

  const releases = tags.map((tag, idx) => {
    const nextTag = tags[idx + 1];
    const isCurrent = idx === tags.length - 1;
    const allCommits = getCommitsInRange(tag.commitSha, nextTag?.commitSha);

    const earliestDate = allCommits.length > 0 ? allCommits[allCommits.length - 1].date : '';
    const latestDate = allCommits.length > 0 ? allCommits[0].date : earliestDate;
    const ro = releaseOverrides[tag.version] || {};

    let milestones;
    if (Array.isArray(ro.pinned_milestones)) {
      milestones = ro.pinned_milestones;
    } else {
      milestones = allCommits
        .filter((c) => shouldIncludeCommit(c, includeSet, excludeSet))
        .map((c) => {
          const co = commitOverrides[c.hash] || {};
          const cleanTitle = cleanCommitTitle(c.subject);
          const noteFromBody = firstParagraph(c.body);
          return {
            date: c.date,
            title_zh: co.title_zh || cleanTitle,
            title_en: co.title_en || co.title_zh || cleanTitle,
            note_zh: co.note_zh ?? noteFromBody,
            note_en: co.note_en ?? co.note_zh ?? noteFromBody,
            commit: c.hash,
            ...(co.href ? { href: co.href } : {}),
            ...(co.link_label_zh ? { link_label_zh: co.link_label_zh } : {}),
            ...(co.link_label_en ? { link_label_en: co.link_label_en } : {}),
          };
        });
    }

    const baseSnapZh = Array.isArray(ro.snapshot_zh) ? [...ro.snapshot_zh] : ['Astro 5 + React + TypeScript'];
    const baseSnapEn = Array.isArray(ro.snapshot_en) ? [...ro.snapshot_en] : ['Astro 5 + React + TypeScript'];
    if (isCurrent) {
      baseSnapZh.push(`${theoriesCount} 篇理论 · ${projectsCount} 个开源项目 · ${rolesCount} 个角色`);
      baseSnapEn.push(`${theoriesCount} theories · ${projectsCount} repos · ${rolesCount} roles`);
    }

    return {
      version: tag.version,
      current: isCurrent,
      date_range: isCurrent ? `${earliestDate} —` : `${earliestDate} — ${latestDate}`,
      title_zh: ro.title_zh || tag.subject || tag.version,
      title_en: ro.title_en || ro.title_zh || tag.subject || tag.version,
      summary_zh: ro.summary_zh || firstParagraph(tag.body) || '',
      summary_en: ro.summary_en || ro.summary_zh || firstParagraph(tag.body) || '',
      snapshot_zh: baseSnapZh,
      snapshot_en: baseSnapEn,
      milestones,
    };
  });

  // Order newest release first
  releases.reverse();

  const output = {
    current_version: releases[0].version,
    releases,
  };

  writeFileSync(outPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
  const totalMilestones = releases.reduce((sum, r) => sum + r.milestones.length, 0);
  console.log(`Generated chronicle.json: ${releases.length} releases (${output.current_version}), ${totalMilestones} entries`);
}

main();

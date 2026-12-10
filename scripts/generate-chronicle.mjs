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

const SEMVER_RE = /^v(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/;

function parseSemver(tag) {
  const m = SEMVER_RE.exec(tag);
  if (!m) return null;
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    prerelease: m[4] || '',
  };
}

function compareVersionsAsc(a, b) {
  const pa = parseSemver(a.version);
  const pb = parseSemver(b.version);
  if (!pa || !pb) return a.version.localeCompare(b.version);
  if (pa.major !== pb.major) return pa.major - pb.major;
  if (pa.minor !== pb.minor) return pa.minor - pb.minor;
  if (pa.patch !== pb.patch) return pa.patch - pb.patch;
  if (pa.prerelease === pb.prerelease) return 0;
  if (!pa.prerelease) return 1;
  if (!pb.prerelease) return -1;
  return pa.prerelease.localeCompare(pb.prerelease);
}

const REPO_BASE = 'https://github.com/YUZKxAI/YUZKxAI.github.io';

function cleanCommitTitle(subject) {
  return subject
    .replace(/^(feat|milestone|release|fix|perf|refactor|style|content)(\([^)]+\))?!?:\s*/i, '')
    .replace(/\s*\(#\d+\)\s*$/, '')
    .replace(/\s*\[chronicle\]\s*/gi, ' ')
    .trim();
}

function firstParagraph(body) {
  if (!body) return '';
  const filteredLines = body
    .split('\n')
    .filter((line) => !/^\s*(PR|URL|Bump|Issues|Co-authored-by|Signed-off-by):\s*/i.test(line));
  const cleaned = filteredLines
    .join('\n')
    .replace(/\s*\[chronicle\]\s*/gi, ' ')
    .trim();
  const blocks = cleaned.split(/\n\s*\n/).map((b) => b.replace(/\s+/g, ' ').trim());
  return blocks.find(Boolean) || '';
}

function parsePrInfo(text, repoBase = REPO_BASE) {
  if (!text) return {};
  let prNumber;
  let prUrl;
  const tagPrMatch = /^\s*PR:\s*#(\d+)/im.exec(text);
  const tagUrlMatch = /^\s*URL:\s*(https:\/\/\S+)/im.exec(text);
  const subjectPrMatch = /\(#(\d+)\)(?:\s|$)/.exec(text);
  const mergePrMatch = /Merge pull request #(\d+)/i.exec(text);

  if (tagPrMatch) prNumber = Number(tagPrMatch[1]);
  else if (subjectPrMatch) prNumber = Number(subjectPrMatch[1]);
  else if (mergePrMatch) prNumber = Number(mergePrMatch[1]);

  if (tagUrlMatch) prUrl = tagUrlMatch[1].trim();
  else if (prNumber) prUrl = `${repoBase}/pull/${prNumber}`;

  return prNumber ? { pr_number: prNumber, pr_url: prUrl } : {};
}

function parseIssues(text) {
  if (!text) return [];
  const nums = new Set();
  const issuesLineMatch = /^\s*Issues:\s*(.+)$/gim;
  let m;
  while ((m = issuesLineMatch.exec(text)) !== null) {
    const hashRe = /#(\d+)/g;
    let hm;
    while ((hm = hashRe.exec(m[1])) !== null) {
      nums.add(Number(hm[1]));
    }
  }
  const refRe = /(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s+#(\d+)/gi;
  while ((m = refRe.exec(text)) !== null) {
    nums.add(Number(m[1]));
  }
  return [...nums].sort((a, b) => a - b);
}

function getTags() {
  const raw = git(['tag', '-l', 'v*']);
  if (!raw) return [];
  return raw
    .split('\n')
    .map((t) => t.trim())
    .filter((t) => Boolean(t) && parseSemver(t) !== null)
    .map((version) => {
      const commitSha = git(['rev-list', '-n', '1', version]).trim();
      const subject = git([
        'for-each-ref',
        '--format=%(contents:subject)',
        `refs/tags/${version}`,
      ]).trim();
      const body = git([
        'for-each-ref',
        '--format=%(contents:body)',
        `refs/tags/${version}`,
      ]).trim();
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

  const theoriesCount = (
    readJson(resolve(root, 'src/data/theories.json'), { entries: [] }).entries || []
  ).length;
  const projectsCount = (
    readJson(resolve(root, 'src/data/projects.json'), { projects: [] }).projects || []
  ).length;
  const rolesCount = (readJson(resolve(root, 'src/data/roles.json'), { roles: [] }).roles || [])
    .length;

  const tags = getTags();
  if (tags.length === 0) {
    throw new Error('No v* git tags found. Create at least one annotated tag (e.g. v1.0).');
  }

  const tagBuckets = tags.map((tag, idx) => {
    const nextTag = tags[idx + 1];
    const parsed = parseSemver(tag.version);
    const bump =
      parsed && parsed.minor === 0 && parsed.patch === 0
        ? 'major'
        : parsed && parsed.patch === 0
          ? 'minor'
          : 'patch';

    const allCommits = getCommitsInRange(tag.commitSha, nextTag?.commitSha);
    const earliestDate = allCommits.length > 0 ? allCommits[allCommits.length - 1].date : '';
    const latestDate = allCommits.length > 0 ? allCommits[0].date : earliestDate;
    const ro = releaseOverrides[tag.version] || {};
    const tagPr = parsePrInfo(tag.body);
    const tagIssues = parseIssues(tag.body);

    let rawMilestones;
    if (Array.isArray(ro.pinned_milestones)) {
      rawMilestones = ro.pinned_milestones;
    } else {
      let selectedCommits = allCommits.filter((c) =>
        shouldIncludeCommit(c, includeSet, excludeSet)
      );
      if (selectedCommits.length === 0 && allCommits.length > 0 && tagPr.pr_number) {
        const tagCommit =
          allCommits.find((c) => c.hash && tag.commitSha.startsWith(c.hash)) ||
          allCommits[allCommits.length - 1];
        if (tagCommit && !excludeSet.has(tagCommit.hash)) {
          selectedCommits = [tagCommit];
        }
      }

      rawMilestones = selectedCommits.map((c) => {
        const co = commitOverrides[c.hash] || {};
        const cleanTitle = cleanCommitTitle(c.subject);
        const noteFromBody = firstParagraph(c.body);
        const commitPr = parsePrInfo(`${c.subject}\n${c.body}`);
        const prInfo = commitPr.pr_number
          ? commitPr
          : tagPr.pr_number && tag.commitSha.startsWith(c.hash)
            ? tagPr
            : {};
        const commitIssues = parseIssues(`${c.subject}\n${c.body}`);
        const issues =
          commitIssues.length > 0
            ? commitIssues
            : tagIssues.length > 0 && tag.commitSha.startsWith(c.hash)
              ? tagIssues
              : [];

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
          ...(prInfo.pr_number ? prInfo : {}),
          ...(issues.length > 0 ? { issues } : {}),
        };
      });
    }

    const milestones = rawMilestones.map((m, mIdx) => ({
      ...m,
      version: tag.version,
      bump,
      ...(mIdx === 0 ? { is_release_head: true } : {}),
      ...(mIdx === 0 && !m.pr_number && tagPr.pr_number ? tagPr : {}),
      ...(mIdx === 0 && (!m.issues || m.issues.length === 0) && tagIssues.length > 0
        ? { issues: tagIssues }
        : {}),
    }));

    return {
      version: tag.version,
      major: parsed ? parsed.major : 0,
      bump,
      subject: tag.subject,
      body: tag.body,
      earliestDate,
      latestDate,
      tagPr,
      tagIssues,
      milestones,
    };
  });

  // Group tags into Major Eras (v2.x, v1.x) ordered newest-first
  const eraMap = new Map();
  for (const bucket of tagBuckets) {
    if (!eraMap.has(bucket.major)) {
      eraMap.set(bucket.major, []);
    }
    eraMap.get(bucket.major).push(bucket);
  }

  const majorsDesc = [...eraMap.keys()].sort((a, b) => b - a);
  const newestGlobalVersion = tagBuckets[tagBuckets.length - 1].version;

  const releases = majorsDesc.map((major, eraIdx) => {
    const bucketsAsc = eraMap.get(major);
    const bucketsDesc = [...bucketsAsc].reverse();
    const baseTag = bucketsAsc[0];
    const latestTag = bucketsDesc[0];
    const series = `v${major}.x`;
    const isCurrent = eraIdx === 0;

    const ro = releaseOverrides[series] || releaseOverrides[baseTag.version] || {};
    const earliestDate = bucketsAsc.map((b) => b.earliestDate).filter(Boolean)[0] || '';
    const latestDate = bucketsDesc.map((b) => b.latestDate).filter(Boolean)[0] || earliestDate;

    const baseSnapZh = Array.isArray(ro.snapshot_zh)
      ? [...ro.snapshot_zh]
      : ['Astro 5 + React + TypeScript'];
    const baseSnapEn = Array.isArray(ro.snapshot_en)
      ? [...ro.snapshot_en]
      : ['Astro 5 + React + TypeScript'];
    if (isCurrent) {
      baseSnapZh.push(
        `${theoriesCount} 篇理论 · ${projectsCount} 个开源项目 · ${rolesCount} 个角色`
      );
      baseSnapEn.push(`${theoriesCount} theories · ${projectsCount} repos · ${rolesCount} roles`);
    }

    const milestones = bucketsDesc.flatMap((b) => b.milestones);

    return {
      version: latestTag.version,
      major,
      series,
      versions: bucketsDesc.map((b) => b.version),
      current: isCurrent,
      date_range: isCurrent ? `${earliestDate} —` : `${earliestDate} — ${latestDate}`,
      title_zh: ro.title_zh || baseTag.subject || series,
      title_en: ro.title_en || ro.title_zh || baseTag.subject || series,
      summary_zh: ro.summary_zh || firstParagraph(baseTag.body) || '',
      summary_en: ro.summary_en || ro.summary_zh || firstParagraph(baseTag.body) || '',
      snapshot_zh: baseSnapZh,
      snapshot_en: baseSnapEn,
      milestones,
    };
  });

  const output = {
    current_version: newestGlobalVersion,
    total_tags: tagBuckets.length,
    releases,
  };

  writeFileSync(outPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
  const totalMilestones = releases.reduce((sum, r) => sum + r.milestones.length, 0);
  console.log(
    `Generated chronicle.json: ${releases.length} major eras (${output.current_version}, ${output.total_tags} tags), ${totalMilestones} entries`
  );
}

main();

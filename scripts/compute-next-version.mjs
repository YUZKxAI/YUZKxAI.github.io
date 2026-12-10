#!/usr/bin/env node
/**
 * Compute next SemVer tag (vMAJOR.MINOR.PATCH) from PR labels + Conventional title/body.
 * Priority:
 *   1. Labels: release:skip -> none; else max(release:major, release:minor, release:patch)
 *   2. Title/Body fallback:
 *      - `type!:` or `BREAKING CHANGE:` -> major
 *      - `feat:` / `milestone:` -> minor
 *      - `fix:` / `perf:` / `refactor:` / `style:` / `content:` -> patch
 *      - everything else (chore:, docs:, ci:, test:, etc.) -> none
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SEMVER_RE = /^v(\d+)\.(\d+)\.(\d+)$/;

export function parseSemver(tag) {
  const m = SEMVER_RE.exec(String(tag || '').trim());
  if (!m) return null;
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
  };
}

export function compareSemverAsc(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return String(a).localeCompare(String(b));
  if (pa.major !== pb.major) return pa.major - pb.major;
  if (pa.minor !== pb.minor) return pa.minor - pb.minor;
  return pa.patch - pb.patch;
}

export function getLatestTagFromGit() {
  try {
    const raw = execFileSync('git', ['tag', '-l', 'v*'], { cwd: root, encoding: 'utf8' }).trim();
    if (!raw) return 'v0.0.0';
    const valid = raw
      .split('\n')
      .map((t) => t.trim())
      .filter((t) => parseSemver(t) !== null)
      .sort(compareSemverAsc);
    return valid.length > 0 ? valid[valid.length - 1] : 'v0.0.0';
  } catch {
    return 'v0.0.0';
  }
}

export function extractLinkedIssues(text) {
  if (!text) return [];
  const nums = new Set();
  const re = /(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s+#(\d+)/gi;
  let m;
  while ((m = re.exec(text)) !== null) {
    nums.add(Number(m[1]));
  }
  return [...nums].sort((a, b) => a - b);
}

export function cleanPrTitle(title) {
  return String(title || '')
    .replace(/^[a-z]+(\([^)]+\))?!?:\s*/i, '')
    .replace(/\s*\(#\d+\)\s*$/, '')
    .trim();
}

export function resolveBump({ labels = [], title = '', body = '' }) {
  const normLabels = (Array.isArray(labels) ? labels : String(labels).split(','))
    .map((l) => l.trim().toLowerCase())
    .filter(Boolean);

  if (normLabels.includes('release:skip')) {
    return { bump: 'none', reason: 'label:release:skip' };
  }
  if (normLabels.includes('release:major')) {
    return { bump: 'major', reason: 'label:release:major' };
  }
  if (normLabels.includes('release:minor')) {
    return { bump: 'minor', reason: 'label:release:minor' };
  }
  if (normLabels.includes('release:patch')) {
    return { bump: 'patch', reason: 'label:release:patch' };
  }

  const trimmedTitle = String(title || '').trim();
  const trimmedBody = String(body || '');

  if (/^[a-z]+(\([^)]+\))?!:/i.test(trimmedTitle) || /^BREAKING[ -]CHANGE:/im.test(trimmedBody)) {
    return { bump: 'major', reason: 'breaking-change' };
  }
  if (/^(feat|milestone)(\([^)]+\))?:/i.test(trimmedTitle)) {
    return { bump: 'minor', reason: 'conventional:feat' };
  }
  if (/^(fix|perf|refactor|style|content)(\([^)]+\))?:/i.test(trimmedTitle)) {
    return { bump: 'patch', reason: 'conventional:patch' };
  }

  return { bump: 'none', reason: 'no-release-trigger' };
}

export function computeNextVersion({
  current,
  labels = [],
  title = '',
  body = '',
} = {}) {
  const baseTag = current || getLatestTagFromGit();
  const parsed = parseSemver(baseTag);
  if (!parsed) {
    throw new Error(`Invalid current SemVer tag "${baseTag}". Expected vMAJOR.MINOR.PATCH.`);
  }

  const { bump, reason } = resolveBump({ labels, title, body });
  let next = baseTag;
  if (bump === 'major') {
    next = `v${parsed.major + 1}.0.0`;
  } else if (bump === 'minor') {
    next = `v${parsed.major}.${parsed.minor + 1}.0`;
  } else if (bump === 'patch') {
    next = `v${parsed.major}.${parsed.minor}.${parsed.patch + 1}`;
  }

  return {
    current: baseTag,
    bump,
    reason,
    next,
    should_release: bump !== 'none',
    clean_title: cleanPrTitle(title) || String(title || '').trim(),
    linked_issues: extractLinkedIssues(`${title}\n${body}`),
  };
}

function parseCliArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--json') {
      opts.json = true;
    } else if (arg === '--test') {
      opts.test = true;
    } else if (arg.startsWith('--')) {
      const key = arg.slice(2);
      opts[key] = argv[i + 1] ?? '';
      i += 1;
    }
  }
  return opts;
}

function runTests() {
  // 1. Label precedence over title
  let res = computeNextVersion({
    current: 'v2.0.0',
    labels: 'release:skip,feat',
    title: 'feat!: rewrite everything',
  });
  assert.equal(res.bump, 'none');
  assert.equal(res.next, 'v2.0.0');
  assert.equal(res.should_release, false);
  assert.equal(res.reason, 'label:release:skip');

  // 2. release:major overrides fix title
  res = computeNextVersion({
    current: 'v2.3.4',
    labels: ['release:major', 'release:minor'],
    title: 'fix: minor CSS tweak',
  });
  assert.equal(res.bump, 'major');
  assert.equal(res.next, 'v3.0.0');
  assert.equal(res.should_release, true);

  // 3. release:minor overrides fix title
  res = computeNextVersion({
    current: 'v2.0.5',
    labels: 'release:minor',
    title: 'fix(theories): update citations',
  });
  assert.equal(res.bump, 'minor');
  assert.equal(res.next, 'v2.1.0');

  // 4. release:patch overrides feat title
  res = computeNextVersion({
    current: 'v2.1.0',
    labels: 'release:patch',
    title: 'feat: small layout tweak',
  });
  assert.equal(res.bump, 'patch');
  assert.equal(res.next, 'v2.1.1');

  // 5. Breaking change in title (`!:`) and body (`BREAKING CHANGE:`)
  res = computeNextVersion({
    current: 'v2.1.9',
    title: 'refactor(routing)!: rename routes',
  });
  assert.equal(res.bump, 'major');
  assert.equal(res.next, 'v3.0.0');

  res = computeNextVersion({
    current: 'v2.1.9',
    title: 'feat: migrate schema',
    body: 'Closes #12\n\nBREAKING CHANGE: removes legacy JSON format',
  });
  assert.equal(res.bump, 'major');
  assert.equal(res.next, 'v3.0.0');
  assert.deepEqual(res.linked_issues, [12]);

  // 6. feat: / milestone: -> minor
  res = computeNextVersion({
    current: 'v2.0.0',
    title: 'feat(workflow): 建立闭环 (#1)',
  });
  assert.equal(res.bump, 'minor');
  assert.equal(res.next, 'v2.1.0');
  assert.equal(res.clean_title, '建立闭环');

  // 7. fix: / content: / refactor: -> patch
  for (const title of ['fix: align header', 'content: add MCP paper', 'perf(build): speed up']) {
    res = computeNextVersion({ current: 'v2.0.0', title });
    assert.equal(res.bump, 'patch', title);
    assert.equal(res.next, 'v2.0.1', title);
  }

  // 8. chore: / docs: / ci: -> none
  for (const title of ['chore: update deps', 'docs: fix typo in README', 'ci: tweak cache']) {
    res = computeNextVersion({ current: 'v2.0.0', title });
    assert.equal(res.bump, 'none', title);
    assert.equal(res.should_release, false, title);
  }

  // 9. Linked issue extraction deduplication & sort
  res = computeNextVersion({
    current: 'v2.0.0',
    title: 'fix: close issues',
    body: 'Closes #42, fixes #7, resolves #42, and Fixes #18.',
  });
  assert.deepEqual(res.linked_issues, [7, 18, 42]);

  console.log('All compute-next-version.mjs tests passed (9 suites).');
}

function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  if (opts.test) {
    runTests();
    return;
  }

  const result = computeNextVersion({
    current: opts.current ?? process.env.CURRENT_VERSION ?? '',
    labels: opts.labels ?? process.env.PR_LABELS ?? '',
    title: opts.title ?? process.env.PR_TITLE ?? '',
    body: opts.body ?? process.env.PR_BODY ?? '',
  });

  if (opts.json) {
    process.stdout.write(`${JSON.stringify(result)}\n`);
  } else {
    console.log(
      `${result.current} -> ${result.next} (${result.bump}, ${result.reason}, release=${result.should_release})`,
    );
  }
}

main();

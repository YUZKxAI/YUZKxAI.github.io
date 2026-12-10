#!/usr/bin/env node
/**
 * Sync Issues & Pull Requests with GitHub Organization Project #1 (YUZK.AI).
 * Uses `PROJECT_TOKEN` env var (Fine-grained or classic PAT with `project` scope).
 * When `PROJECT_TOKEN` is unset, exits 0 cleanly with an informational summary
 * so CI never fails before the optional token is configured.
 */
import { appendFileSync } from 'node:fs';

const PROJECT_ID = 'PVT_kwDOFU64384Br5js';
const STATUS_FIELD_ID = 'PVTSSF_lADOFU64384Br5jszhqKF80';
const VERSION_FIELD_ID = 'PVTF_lADOFU64384Br5jszhtTdkY';

const STATUS_OPTIONS = {
  todo: 'f75ad846',
  inProgress: '47fc9ee4',
  done: '98236657',
};

function appendSummary(markdown) {
  const summaryFile = process.env.GITHUB_STEP_SUMMARY;
  if (summaryFile) {
    appendFileSync(summaryFile, `${markdown}\n`, 'utf8');
  }
}

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) {
      opts[argv[i].slice(2)] = argv[i + 1] ?? '';
      i += 1;
    }
  }
  return opts;
}

function extractClosingIssueNumbers(text) {
  if (!text) return [];
  const nums = new Set();
  const re = /(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s+#(\d+)/gi;
  let m;
  while ((m = re.exec(text)) !== null) {
    nums.add(Number(m[1]));
  }
  return [...nums].sort((a, b) => a - b);
}

async function graphql(token, query, variables = {}) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'yuzk-ai-project-sync',
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub GraphQL HTTP ${res.status}: ${body}`);
  }

  const json = await res.json();
  if (json.errors && json.errors.length > 0) {
    throw new Error(`GitHub GraphQL errors: ${JSON.stringify(json.errors)}`);
  }
  return json.data;
}

async function ensureItemInProject(token, contentId) {
  const data = await graphql(
    token,
    `
      mutation($projectId: ID!, $contentId: ID!) {
        addProjectV2ItemById(input: { projectId: $projectId, contentId: $contentId }) {
          item {
            id
          }
        }
      }
    `,
    { projectId: PROJECT_ID, contentId },
  );
  return data.addProjectV2ItemById.item.id;
}

async function setStatus(token, itemId, optionId) {
  await graphql(
    token,
    `
      mutation($projectId: ID!, $itemId: ID!, $fieldId: ID!, $optionId: String!) {
        updateProjectV2ItemFieldValue(
          input: {
            projectId: $projectId
            itemId: $itemId
            fieldId: $fieldId
            value: { singleSelectOptionId: $optionId }
          }
        ) {
          projectV2Item {
            id
          }
        }
      }
    `,
    {
      projectId: PROJECT_ID,
      itemId,
      fieldId: STATUS_FIELD_ID,
      optionId,
    },
  );
}

async function setVersionText(token, itemId, versionText) {
  await graphql(
    token,
    `
      mutation($projectId: ID!, $itemId: ID!, $fieldId: ID!, $text: String!) {
        updateProjectV2ItemFieldValue(
          input: {
            projectId: $projectId
            itemId: $itemId
            fieldId: $fieldId
            value: { text: $text }
          }
        ) {
          projectV2Item {
            id
          }
        }
      }
    `,
    {
      projectId: PROJECT_ID,
      itemId,
      fieldId: VERSION_FIELD_ID,
      text: versionText,
    },
  );
}

async function getLinkedIssues(token, owner, name, prNumber, prBody) {
  const byId = new Map();

  // 1. Official GitHub closingIssuesReferences on the PR
  if (prNumber > 0) {
    const prData = await graphql(
      token,
      `
        query($owner: String!, $name: String!, $number: Int!) {
          repository(owner: $owner, name: $name) {
            pullRequest(number: $number) {
              closingIssuesReferences(first: 20) {
                nodes {
                  id
                  number
                }
              }
            }
          }
        }
      `,
      { owner, name, number: prNumber },
    );
    const nodes = prData?.repository?.pullRequest?.closingIssuesReferences?.nodes || [];
    for (const node of nodes) {
      if (node?.id) byId.set(node.number, node.id);
    }
  }

  // 2. Fallback regex from PR body for issues not yet parsed into closingIssuesReferences
  for (const num of extractClosingIssueNumbers(prBody)) {
    if (byId.has(num)) continue;
    try {
      const issueData = await graphql(
        token,
        `
          query($owner: String!, $name: String!, $number: Int!) {
            repository(owner: $owner, name: $name) {
              issue(number: $number) {
                id
                number
              }
            }
          }
        `,
        { owner, name, number: num },
      );
      const issue = issueData?.repository?.issue;
      if (issue?.id) byId.set(issue.number, issue.id);
    } catch {
      // Ignore non-existent issue references in PR descriptions
    }
  }

  return [...byId.entries()].map(([number, id]) => ({ number, id }));
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const mode = opts.mode || process.env.SYNC_MODE || '';
  const token = (process.env.PROJECT_TOKEN || '').trim();

  if (!token) {
    const msg = [
      'Project #1 sync skipped: `secrets.PROJECT_TOKEN` is not configured yet.',
      'To enable automatic Project #1 status moves and Version field stamping, add an Org/Repo Actions secret `PROJECT_TOKEN` (PAT with `project` scope).',
    ].join('\n');
    console.log(msg);
    appendSummary(`### Project #1 Sync\n\n${msg}`);
    return;
  }

  const repo = process.env.REPO || process.env.GITHUB_REPOSITORY || 'YUZKxAI/YUZKxAI.github.io';
  const [owner, name] = repo.split('/');
  const contentNodeId = (process.env.CONTENT_NODE_ID || '').trim();
  const prNodeId = (process.env.PR_NODE_ID || '').trim();
  const prNumber = Number(process.env.PR_NUMBER || 0);
  const prBody = process.env.PR_BODY || '';
  const releaseVersion = (process.env.RELEASE_VERSION || '').trim();

  if (mode === 'issue-opened' || mode === 'issue-reopened') {
    if (!contentNodeId) throw new Error('CONTENT_NODE_ID is required for issue sync.');
    const itemId = await ensureItemInProject(token, contentNodeId);
    await setStatus(token, itemId, STATUS_OPTIONS.todo);
    console.log(`Synced issue to Project #1 (${mode}) -> Todo`);
    appendSummary(`- Project #1: Issue added/updated → **Todo**`);
    return;
  }

  if (mode === 'issue-closed') {
    if (!contentNodeId) throw new Error('CONTENT_NODE_ID is required for issue sync.');
    const itemId = await ensureItemInProject(token, contentNodeId);
    await setStatus(token, itemId, STATUS_OPTIONS.done);
    console.log('Synced closed issue to Project #1 -> Done');
    appendSummary(`- Project #1: Issue → **Done**`);
    return;
  }

  if (mode === 'pr-active') {
    const issues = await getLinkedIssues(token, owner, name, prNumber, prBody);
    if (issues.length === 0) {
      console.log(`PR #${prNumber}: no linked issues found.`);
      return;
    }
    for (const issue of issues) {
      const itemId = await ensureItemInProject(token, issue.id);
      await setStatus(token, itemId, STATUS_OPTIONS.inProgress);
      console.log(`Issue #${issue.number} -> In Progress`);
    }
    appendSummary(
      `- Project #1: Linked issues (${issues.map((i) => `#${i.number}`).join(', ')}) → **In Progress**`,
    );
    return;
  }

  if (mode === 'pr-merged') {
    const issues = await getLinkedIssues(token, owner, name, prNumber, prBody);
    const updated = [];
    for (const issue of issues) {
      const itemId = await ensureItemInProject(token, issue.id);
      await setStatus(token, itemId, STATUS_OPTIONS.done);
      if (releaseVersion) {
        await setVersionText(token, itemId, releaseVersion);
      }
      updated.push(`#${issue.number}`);
    }

    if (releaseVersion && prNodeId) {
      const prItemId = await ensureItemInProject(token, prNodeId);
      await setStatus(token, prItemId, STATUS_OPTIONS.done);
      await setVersionText(token, prItemId, releaseVersion);
    }

    const summaryNote = [
      `PR #${prNumber} synced to Project #1 → **Done**`,
      updated.length > 0 ? `Issues: ${updated.join(', ')}` : 'Issues: none',
      releaseVersion ? `Version: \`${releaseVersion}\`` : null,
    ]
      .filter(Boolean)
      .join(' · ');
    console.log(summaryNote);
    appendSummary(`- ${summaryNote}`);
    return;
  }

  throw new Error(`Unsupported --mode "${mode}".`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

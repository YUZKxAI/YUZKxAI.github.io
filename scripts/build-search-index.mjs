#!/usr/bin/env node
/**
 * Build a static Pagefind search index into `dist/pagefind/` from canonical datasets.
 * Enables instant client-side Cmd+K search across theories, projects, roles, and chronicle.
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as pagefind from 'pagefind';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = resolve(root, 'src/data');
const outDir = resolve(root, 'dist/pagefind');

function readJson(filename) {
  return JSON.parse(readFileSync(resolve(dataDir, filename), 'utf8'));
}

async function main() {
  const theories = readJson('theories.json');
  const projects = readJson('projects.json');
  const roles = readJson('roles.json');
  const tracks = readJson('tracks.json');
  const chronicle = readJson('chronicle.json');

  const { index, errors: createErrors } = await pagefind.createIndex();
  if (!index || (createErrors && createErrors.length > 0)) {
    throw new Error(`Failed to create Pagefind index: ${JSON.stringify(createErrors)}`);
  }

  let count = 0;

  async function addRecord(record) {
    const { errors } = await index.addCustomRecord(record);
    if (errors && errors.length > 0) {
      throw new Error(`Pagefind addCustomRecord error (${record.url}): ${JSON.stringify(errors)}`);
    }
    count += 1;
  }

  for (const entry of theories.entries) {
    const subParts = [entry.domain_en, entry.org, String(entry.year)].filter(Boolean);
    await addRecord({
      url: `/theories/${encodeURIComponent(entry.id)}/`,
      language: 'zh',
      content: [
        entry.title_zh,
        entry.title_en,
        entry.paper_title,
        entry.authors,
        entry.org,
        entry.domain_zh,
        entry.domain_en,
        entry.subtopic_zh,
        entry.subtopic_en,
        ...(entry.tags || []),
        entry.summary_zh,
        entry.summary_en,
        entry.scope_zh,
        entry.scope_en,
        entry.impact_zh,
        entry.impact_en,
        entry.body_markdown,
      ]
        .filter(Boolean)
        .join('\n'),
      meta: {
        title: `${entry.title_zh} ${entry.title_en}`,
        title_zh: entry.title_zh,
        title_en: entry.title_en || entry.title_zh,
        section: 'theories',
        badge_zh: '理论集',
        badge_en: 'Theories',
        sub: subParts.join(' · '),
      },
    });
  }

  for (const project of projects.projects) {
    const subParts = [project.category_en, project.language, `★ ${project.stars}`].filter(Boolean);
    await addRecord({
      url: `/projects/?q=${encodeURIComponent(project.repo)}`,
      language: 'zh',
      content: [
        project.repo,
        project.owner,
        project.name,
        project.category_zh,
        project.category_en,
        project.kind_zh,
        project.kind_en,
        project.language,
        project.license,
        ...(project.tags || []),
        project.summary_zh,
        project.summary_en,
        project.best_for_zh,
        project.best_for_en,
        project.install_cmd,
      ]
        .filter(Boolean)
        .join('\n'),
      meta: {
        title: project.repo,
        title_zh: project.repo,
        title_en: project.repo,
        section: 'projects',
        badge_zh: '开源库',
        badge_en: 'Open Source',
        sub: subParts.join(' · '),
      },
    });
  }

  for (const role of roles.roles) {
    const subParts = [role.category_en, role.model_tier, role.version].filter(Boolean);
    await addRecord({
      url: `/agents/?role=${encodeURIComponent(role.id)}`,
      language: 'zh',
      content: [
        role.id,
        role.name_zh,
        role.name_en,
        role.category_zh,
        role.category_en,
        ...(role.tags || []),
        role.summary_zh,
        role.summary_en,
        role.prompt_markdown,
      ]
        .filter(Boolean)
        .join('\n'),
      meta: {
        title: `${role.name_zh} ${role.name_en}`,
        title_zh: role.name_zh,
        title_en: role.name_en || role.name_zh,
        section: 'agents',
        badge_zh: '角色库',
        badge_en: 'Roles',
        sub: subParts.join(' · '),
      },
    });
  }

  for (const track of tracks.tracks || []) {
    const subParts = [
      `${track.steps.length} essays`,
      `${track.projects.length} repos`,
      `${track.roles.length} roles`,
    ];
    await addRecord({
      url: `/tracks/#${encodeURIComponent(track.id)}`,
      language: 'zh',
      content: [
        track.id,
        track.title_zh,
        track.title_en,
        track.summary_zh,
        track.summary_en,
        track.audience_zh,
        track.audience_en,
        ...track.steps.flatMap((s) => [s.theory_id, s.note_zh, s.note_en]),
        ...(track.projects || []),
        ...(track.roles || []),
      ]
        .filter(Boolean)
        .join('\n'),
      meta: {
        title: `${track.title_zh} ${track.title_en}`,
        title_zh: track.title_zh,
        title_en: track.title_en || track.title_zh,
        section: 'tracks',
        badge_zh: '专题路径',
        badge_en: 'Tracks',
        sub: subParts.join(' · '),
      },
    });
  }

  for (const era of chronicle.releases || []) {
    for (const item of era.milestones || []) {
      const anchor = item.version || era.series || era.version;
      const subParts = [item.version || era.series, item.date].filter(Boolean);
      await addRecord({
        url: `/chronicle/#${encodeURIComponent(anchor)}`,
        language: 'zh',
        content: [
          era.series,
          item.version,
          item.date,
          item.title_zh,
          item.title_en,
          item.note_zh,
          item.note_en,
        ]
          .filter(Boolean)
          .join('\n'),
        meta: {
          title: `${item.title_zh} ${item.title_en}`,
          title_zh: item.title_zh,
          title_en: item.title_en || item.title_zh,
          section: 'chronicle',
          badge_zh: '编年史',
          badge_en: 'Chronicle',
          sub: subParts.join(' · '),
        },
      });
    }
  }

  const { errors: writeErrors } = await index.writeFiles({ outputPath: outDir });
  await pagefind.close();

  if (writeErrors && writeErrors.length > 0) {
    throw new Error(`Failed to write Pagefind files: ${JSON.stringify(writeErrors)}`);
  }

  console.log(`Built Pagefind index at dist/pagefind (${count} records).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

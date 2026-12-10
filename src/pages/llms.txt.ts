import type { APIRoute } from 'astro';
import chronicleRaw from '../data/chronicle.json';
import projectsRaw from '../data/projects.json';
import rolesRaw from '../data/roles.json';
import theoriesRaw from '../data/theories.json';
import tracksRaw from '../data/tracks.json';
import type {
  ChronicleDataset,
  ProjectsDataset,
  RolesDataset,
  TheoriesDataset,
  TracksDataset,
} from '../types/content';

export const GET: APIRoute = () => {
  const theories = theoriesRaw as TheoriesDataset;
  const projects = projectsRaw as ProjectsDataset;
  const roles = rolesRaw as RolesDataset;
  const tracks = tracksRaw as TracksDataset;
  const chronicle = chronicleRaw as ChronicleDataset;

  const lines: string[] = [
    '# YUZK.AI',
    '',
    `> Structured index of AI theory papers & engineering notes (${theories.entries.length}), open-source AI agent repositories (${projects.projects.length}), and agent role prompt specs (${roles.roles.length}). Current release: ${chronicle.current_version}.`,
    '',
    '## Machine-Readable Endpoints',
    '',
    '- [Full Corpus (llms-full.txt)](https://yuzk.ai/llms-full.txt): Complete plain-text anthology, directory, and agent system prompts',
    `- [Theories JSON](/api/theories.json): https://yuzk.ai/api/theories.json (${theories.entries.length} entries)`,
    `- [Projects JSON](/api/projects.json): https://yuzk.ai/api/projects.json (${projects.projects.length} repositories)`,
    `- [Roles JSON](/api/roles.json): https://yuzk.ai/api/roles.json (${roles.roles.length} roles)`,
    `- [Curated Tracks JSON](/api/tracks.json): https://yuzk.ai/api/tracks.json (${tracks.tracks.length} tracks)`,
    '- [Raw Theory Markdown](/theories/flashattention-io-aware.md): Individual theory essays at `https://yuzk.ai/theories/<id>.md` (HTML at `/theories/<id>/`)',
    '- [BibTeX Bibliography](/theories.bib): Full BibTeX bundle at `https://yuzk.ai/theories.bib`',
    '- [RSS Feed](/rss.xml): Theory anthology syndication feed at `https://yuzk.ai/rss.xml`',
    '- [Raw Role Markdown](/roles/code-reviewer.md): Individual raw prompt specs at `https://yuzk.ai/roles/<id>.md`',
    '- [Agent Skill Bundles](/skills/code-reviewer/SKILL.md): Portable Agent Skills `SKILL.md` specs at `https://yuzk.ai/skills/<id>/SKILL.md`',
    '',
    '## Sections',
    '',
    `- [Home](https://yuzk.ai/): Directory overview, latest theories, and top open-source repositories`,
    `- [AI Theory Anthology](https://yuzk.ai/theories/): ${theories.entries.length} entries across ${theories.domains.length} domains with citations`,
    `- [Curated Tracks](https://yuzk.ai/tracks/): ${tracks.tracks.length} ordered reading & engineering paths linking theories, repos, and roles`,
    `- [AI Agent Open Source Directory](https://yuzk.ai/projects/): ${projects.projects.length} repositories across ${projects.categories.length} categories`,
    `- [Agent Role Library](https://yuzk.ai/agents/): ${roles.roles.length} structured agent system prompts exportable as Markdown, SKILL.md, AGENTS.md, .mdc, JSON, and YAML`,
    `- [Chronicle](https://yuzk.ai/chronicle/): SemVer release timeline starting from v1.0.0`,
    '',
    '## Theory Domains',
    '',
    ...theories.domains.map((d) => {
      const count = theories.entries.filter((e) => e.domain === d.id).length;
      return `- [${d.en} / ${d.zh}](https://yuzk.ai/theories/?domain=${encodeURIComponent(d.id)}): ${count} entries`;
    }),
    '',
    '## Open Source Categories',
    '',
    ...projects.categories.map((c) => {
      const count = projects.projects.filter((p) => p.category === c.id).length;
      return `- [${c.en} / ${c.zh}](https://yuzk.ai/projects/?category=${encodeURIComponent(c.id)}): ${count} repos`;
    }),
    '',
    '## Curated Tracks',
    '',
    ...tracks.tracks.map(
      (t) =>
        `- [${t.title_en} / ${t.title_zh}](https://yuzk.ai/tracks/#${encodeURIComponent(t.id)}): ${t.steps.length} essays, ${t.projects.length} repos, ${t.roles.length} roles — ${t.summary_en}`
    ),
    '',
    '## Agent Roles',
    '',
    ...roles.roles.map(
      (r) =>
        `- [${r.name_en} (${r.name_zh})](https://yuzk.ai/agents/?role=${encodeURIComponent(r.id)}) ([raw .md](https://yuzk.ai/roles/${encodeURIComponent(r.id)}.md), [SKILL.md](https://yuzk.ai/skills/${encodeURIComponent(r.id)}/SKILL.md)): ${r.summary_en}`
    ),
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};

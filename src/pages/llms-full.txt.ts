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

  const parts: string[] = [
    '# YUZK.AI — Full Static Corpus',
    '',
    `> Release: ${chronicle.current_version} | Theories: ${theories.entries.length} | Open-Source Repos: ${projects.projects.length} | Agent Roles: ${roles.roles.length} | Curated Tracks: ${tracks.tracks.length}`,
    '',
    '## Endpoints',
    '',
    '- Summary Index: https://yuzk.ai/llms.txt',
    '- Theories JSON: https://yuzk.ai/api/theories.json',
    '- Projects JSON: https://yuzk.ai/api/projects.json',
    '- Roles JSON: https://yuzk.ai/api/roles.json',
    '- Tracks JSON: https://yuzk.ai/api/tracks.json',
    '- Raw Theory Markdown: https://yuzk.ai/theories/<id>.md',
    '- BibTeX Bibliography: https://yuzk.ai/theories.bib',
    '- RSS Feed: https://yuzk.ai/rss.xml',
    '- Raw Role Markdown: https://yuzk.ai/roles/<id>.md',
    '- Agent Skill Bundle: https://yuzk.ai/skills/<id>/SKILL.md',
    '',
    '---',
    '',
    `## Part 1: AI Theory Anthology (${theories.entries.length} Entries)`,
    '',
  ];

  for (const entry of theories.entries) {
    parts.push(`### ${entry.title_en} / ${entry.title_zh}`);
    parts.push('');
    parts.push(`- ID: \`${entry.id}\``);
    parts.push(`- URL: https://yuzk.ai/theories/${encodeURIComponent(entry.id)}/`);
    parts.push(`- Raw Markdown: https://yuzk.ai/theories/${encodeURIComponent(entry.id)}.md`);
    parts.push(
      `- Domain: ${entry.domain_en} (${entry.domain_zh})${entry.subtopic ? ` · ${entry.subtopic_en || entry.subtopic}` : ''}`
    );
    parts.push(`- Published: ${entry.published} (${entry.year})`);
    parts.push(`- Authors / Org: ${entry.authors} (${entry.org})`);
    parts.push(`- Paper URL: ${entry.paper_url}`);
    if (entry.website_url && entry.website_url !== entry.paper_url) {
      parts.push(`- Website URL: ${entry.website_url}`);
    }
    if (entry.repo_url) {
      parts.push(`- Repo URL: ${entry.repo_url}`);
    }
    parts.push(`- Tags: ${entry.tags.join(', ')}`);
    parts.push(`- Summary (EN): ${entry.summary_en}`);
    parts.push(`- Summary (ZH): ${entry.summary_zh}`);
    parts.push(`- Scope (EN): ${entry.scope_en}`);
    parts.push(`- Scope (ZH): ${entry.scope_zh}`);
    parts.push(`- Impact (EN): ${entry.impact_en}`);
    parts.push(`- Impact (ZH): ${entry.impact_zh}`);
    parts.push('');
    parts.push(entry.body_markdown.trim());
    parts.push('');
    parts.push('```bibtex');
    parts.push(entry.citation_bibtex.trim());
    parts.push('```');
    parts.push('');
  }

  parts.push('---');
  parts.push('');
  parts.push(`## Part 2: AI Agent Open Source Directory (${projects.projects.length} Repos)`);
  parts.push('');

  for (const p of projects.projects) {
    parts.push(`### ${p.repo}`);
    parts.push('');
    parts.push(`- URL: ${p.url}`);
    parts.push(`- Directory Link: https://yuzk.ai/projects/?q=${encodeURIComponent(p.repo)}`);
    parts.push(
      `- Category: ${p.category_en} (${p.category_zh}) · Kind: ${p.kind_en} (${p.kind_zh})`
    );
    parts.push(
      `- Stats: ★ ${p.stars} · Language: ${p.language} · License: ${p.license} · Pushed: ${p.pushed_at}`
    );
    parts.push(`- Summary (EN): ${p.summary_en}`);
    parts.push(`- Summary (ZH): ${p.summary_zh}`);
    parts.push(`- Best For (EN): ${p.best_for_en}`);
    parts.push(`- Best For (ZH): ${p.best_for_zh}`);
    parts.push(`- Install: \`${p.install_cmd}\``);
    parts.push(`- Tags: ${p.tags.join(', ')}`);
    parts.push('');
  }

  parts.push('---');
  parts.push('');
  parts.push(`## Part 3: Agent Role Library (${roles.roles.length} Roles)`);
  parts.push('');

  for (const r of roles.roles) {
    parts.push(`### ${r.name_en} / ${r.name_zh} (\`${r.id}\`)`);
    parts.push('');
    parts.push(`- Raw Markdown: https://yuzk.ai/roles/${encodeURIComponent(r.id)}.md`);
    parts.push(`- SKILL.md: https://yuzk.ai/skills/${encodeURIComponent(r.id)}/SKILL.md`);
    parts.push(`- Web View: https://yuzk.ai/agents/?role=${encodeURIComponent(r.id)}`);
    parts.push(
      `- Category: ${r.category_en} (${r.category_zh}) · Tier: ${r.model_tier} · Version: ${r.version} · Updated: ${r.updated}`
    );
    parts.push(`- Tags: ${r.tags.join(', ')}`);
    parts.push(`- Summary (EN): ${r.summary_en}`);
    parts.push(`- Summary (ZH): ${r.summary_zh}`);
    parts.push('');
    parts.push(r.prompt_markdown.trim());
    parts.push('');
  }

  parts.push('---');
  parts.push('');
  parts.push(`## Part 4: Curated Tracks (${tracks.tracks.length} Tracks)`);
  parts.push('');

  for (const t of tracks.tracks) {
    parts.push(`### ${t.title_en} / ${t.title_zh} (\`${t.id}\`)`);
    parts.push('');
    parts.push(`- URL: https://yuzk.ai/tracks/#${encodeURIComponent(t.id)}`);
    parts.push(`- Summary (EN): ${t.summary_en}`);
    parts.push(`- Summary (ZH): ${t.summary_zh}`);
    parts.push(`- Ordered Theories: ${t.steps.map((s) => s.theory_id).join(' -> ')}`);
    parts.push(`- Reference Projects: ${t.projects.join(', ')}`);
    parts.push(`- Paired Roles: ${t.roles.join(', ')}`);
    parts.push('');
  }

  return new Response(`${parts.join('\n')}\n`, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};

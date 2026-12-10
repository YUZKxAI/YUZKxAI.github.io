import type { APIRoute, GetStaticPaths } from 'astro';
import theoriesRaw from '../../data/theories.json';
import type { TheoriesDataset, TheoryEntry } from '../../types/content';

export const getStaticPaths: GetStaticPaths = () => {
  const dataset = theoriesRaw as TheoriesDataset;
  return dataset.entries.map((entry) => ({
    params: { id: entry.id },
    props: { entry },
  }));
};

export const GET: APIRoute = ({ props }) => {
  const entry = props.entry as TheoryEntry;
  const canonicalUrl = `https://yuzk.ai/theories/${encodeURIComponent(entry.id)}/`;

  const frontmatterLines = [
    '---',
    `id: ${entry.id}`,
    `title_zh: ${JSON.stringify(entry.title_zh)}`,
    `title_en: ${JSON.stringify(entry.title_en)}`,
    `domain: ${entry.domain}`,
    ...(entry.subtopic ? [`subtopic: ${entry.subtopic}`] : []),
    `year: ${entry.year}`,
    `published: ${JSON.stringify(entry.published)}`,
    `authors: ${JSON.stringify(entry.authors)}`,
    `org: ${JSON.stringify(entry.org)}`,
    `paper_title: ${JSON.stringify(entry.paper_title)}`,
    ...(entry.paper_url ? [`paper_url: ${JSON.stringify(entry.paper_url)}`] : []),
    ...(entry.website_url ? [`website_url: ${JSON.stringify(entry.website_url)}`] : []),
    ...(entry.repo_url ? [`repo_url: ${JSON.stringify(entry.repo_url)}`] : []),
    `tags: [${entry.tags.map((t) => JSON.stringify(t)).join(', ')}]`,
    `citation_key: ${JSON.stringify(entry.citation_key)}`,
    `read_minutes: ${entry.read_minutes}`,
    `url: ${canonicalUrl}`,
    '---',
  ];

  const bodyLines = [
    ...frontmatterLines,
    '',
    `# ${entry.title_zh}`,
    '',
    `> ${entry.title_en}`,
    '',
    `- **Authors / Org**: ${entry.authors} (${entry.org})`,
    `- **Published**: ${entry.published || entry.year}`,
    `- **Scope**: ${entry.scope_zh}`,
    `- **Impact**: ${entry.impact_zh}`,
    ...(entry.paper_url ? [`- **Paper**: ${entry.paper_url}`] : []),
    ...(entry.website_url && entry.website_url !== entry.paper_url
      ? [`- **Website**: ${entry.website_url}`]
      : []),
    ...(entry.repo_url ? [`- **Repository**: ${entry.repo_url}`] : []),
    '',
    entry.body_markdown.trim(),
    '',
    '## Citation',
    '',
    entry.citation_md.trim(),
    '',
    '```bibtex',
    entry.citation_bibtex.trim(),
    '```',
    '',
  ];

  return new Response(bodyLines.join('\n'), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
    },
  });
};

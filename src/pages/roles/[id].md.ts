import type { APIRoute, GetStaticPaths } from 'astro';
import rolesRaw from '../../data/roles.json';
import type { AgentRole, RolesDataset } from '../../types/content';

export const getStaticPaths: GetStaticPaths = () => {
  const dataset = rolesRaw as RolesDataset;
  return dataset.roles.map((role) => ({
    params: { id: role.id },
    props: { role },
  }));
};

export const GET: APIRoute = ({ props }) => {
  const role = props.role as AgentRole;
  const frontmatter = [
    '---',
    `id: ${role.id}`,
    `name_zh: ${JSON.stringify(role.name_zh)}`,
    `name_en: ${JSON.stringify(role.name_en)}`,
    `category: ${role.category}`,
    `model_tier: ${role.model_tier}`,
    `version: ${JSON.stringify(role.version)}`,
    `updated: ${role.updated}`,
    `tags: [${role.tags.map((t) => JSON.stringify(t)).join(', ')}]`,
    `url: https://yuzk.ai/agents/?role=${encodeURIComponent(role.id)}`,
    '---',
    '',
    role.prompt_markdown.trim(),
    '',
  ].join('\n');

  return new Response(frontmatter, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
    },
  });
};

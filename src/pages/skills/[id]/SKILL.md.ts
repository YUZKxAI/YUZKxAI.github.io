import type { APIRoute, GetStaticPaths } from 'astro';
import rolesRaw from '../../../data/roles.json';
import { buildSkillMarkdown } from '../../../lib/role-export';
import type { AgentRole, RolesDataset } from '../../../types/content';

export const getStaticPaths: GetStaticPaths = () => {
  const dataset = rolesRaw as RolesDataset;
  return dataset.roles.map((role) => ({
    params: { id: role.id },
    props: { role },
  }));
};

export const GET: APIRoute = ({ props }) => {
  const role = props.role as AgentRole;
  return new Response(buildSkillMarkdown(role), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
    },
  });
};

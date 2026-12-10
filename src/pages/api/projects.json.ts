import type { APIRoute } from 'astro';
import projectsRaw from '../../data/projects.json';

export const GET: APIRoute = () =>
  new Response(`${JSON.stringify(projectsRaw, null, 2)}\n`, {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });

import type { APIRoute } from 'astro';
import rolesRaw from '../../data/roles.json';

export const GET: APIRoute = () =>
  new Response(`${JSON.stringify(rolesRaw, null, 2)}\n`, {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });

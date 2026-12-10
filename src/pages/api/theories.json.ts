import type { APIRoute } from 'astro';
import theoriesRaw from '../../data/theories.json';

export const GET: APIRoute = () =>
  new Response(`${JSON.stringify(theoriesRaw, null, 2)}\n`, {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });

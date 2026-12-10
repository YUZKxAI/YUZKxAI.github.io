import type { APIRoute } from 'astro';
import tracksRaw from '../../data/tracks.json';

export const GET: APIRoute = () =>
  new Response(`${JSON.stringify(tracksRaw, null, 2)}\n`, {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });

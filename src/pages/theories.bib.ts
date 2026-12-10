import type { APIRoute } from 'astro';
import chronicleRaw from '../data/chronicle.json';
import theoriesRaw from '../data/theories.json';
import type { ChronicleDataset, TheoriesDataset } from '../types/content';

export const GET: APIRoute = () => {
  const theories = theoriesRaw as TheoriesDataset;
  const chronicle = chronicleRaw as ChronicleDataset;

  const sorted = [...theories.entries].sort((a, b) => {
    const cmp = String(b.published || b.year || '').localeCompare(
      String(a.published || a.year || '')
    );
    return cmp !== 0 ? cmp : a.id.localeCompare(b.id);
  });

  const header = [
    '% YUZK.AI — AI Theory Anthology BibTeX Bibliography',
    `% Source: https://yuzk.ai/theories/ (${sorted.length} entries, release ${chronicle.current_version})`,
    '% Generated automatically at build time.',
    '',
  ].join('\n');

  const body = sorted.map((entry) => entry.citation_bibtex.trim()).join('\n\n');

  return new Response(`${header}\n${body}\n`, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};

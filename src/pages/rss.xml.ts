import type { APIRoute } from 'astro';
import theoriesRaw from '../data/theories.json';
import type { TheoriesDataset } from '../types/content';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toRfc822Date(raw: string | undefined, year: number): string {
  const value = String(raw || year || '').trim();
  let iso = `${year || 2026}-01-01T00:00:00Z`;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    iso = `${value}T00:00:00Z`;
  } else if (/^\d{4}-\d{2}$/.test(value)) {
    iso = `${value}-01T00:00:00Z`;
  } else if (/^\d{4}$/.test(value)) {
    iso = `${value}-01-01T00:00:00Z`;
  }
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime())
    ? new Date('2026-01-01T00:00:00Z').toUTCString()
    : parsed.toUTCString();
}

export const GET: APIRoute = () => {
  const theories = theoriesRaw as TheoriesDataset;

  const sorted = [...theories.entries].sort((a, b) => {
    const cmp = String(b.published || b.year || '').localeCompare(
      String(a.published || a.year || '')
    );
    return cmp !== 0 ? cmp : a.id.localeCompare(b.id);
  });

  const latestDate =
    sorted.length > 0
      ? toRfc822Date(sorted[0].published, sorted[0].year)
      : new Date('2026-01-01T00:00:00Z').toUTCString();

  const items = sorted
    .map((entry) => {
      const link = `https://yuzk.ai/theories/${encodeURIComponent(entry.id)}/`;
      const title =
        entry.title_en && entry.title_en !== entry.title_zh
          ? `${entry.title_zh} — ${entry.title_en}`
          : entry.title_zh;
      const summary = [entry.summary_zh, entry.summary_en].filter(Boolean).join('\n\n');
      const pubDate = toRfc822Date(entry.published, entry.year);
      const categories = [entry.domain_en, entry.subtopic_en, ...entry.tags]
        .filter((v): v is string => Boolean(v))
        .map((c) => `      <category>${escapeXml(c)}</category>`)
        .join('\n');

      return [
        '    <item>',
        `      <title>${escapeXml(title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${pubDate}</pubDate>`,
        `      <description>${escapeXml(summary)}</description>`,
        categories,
        '    </item>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>YUZK.AI — AI Theory Anthology</title>
    <link>https://yuzk.ai/theories/</link>
    <description>AI papers, engineering essays, and primary citations indexed by YUZK.AI.</description>
    <language>zh-CN</language>
    <lastBuildDate>${latestDate}</lastBuildDate>
    <atom:link href="https://yuzk.ai/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
    },
  });
};

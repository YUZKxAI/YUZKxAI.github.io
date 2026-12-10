function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isSafeHref(url: string): boolean {
  return /^https?:\/\//i.test(url.trim());
}

export function renderInlineHtml(text: string): string {
  const parts: string[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(escapeHtml(text.slice(lastIndex, match.index)));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(`<strong>${escapeHtml(token.slice(2, -2))}</strong>`);
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(`<code>${escapeHtml(token.slice(1, -1))}</code>`);
    } else if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch && isSafeHref(linkMatch[2])) {
        parts.push(
          `<a href="${escapeHtml(linkMatch[2].trim())}" target="_blank" rel="noopener noreferrer">${escapeHtml(linkMatch[1])}</a>`
        );
      } else {
        parts.push(escapeHtml(token));
      }
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(escapeHtml(text.slice(lastIndex)));
  }

  return parts.join('');
}

export function renderMarkdownHtml(markdown: string, skipHeading = false): string {
  const lines = markdown.split('\n');
  const blocks: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (trimmed.startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      blocks.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
      continue;
    }

    if (/^##\s+/.test(line)) {
      const heading = line.replace(/^##\s+/, '');
      i += 1;
      if (!skipHeading) {
        blocks.push(`<h2>${renderInlineHtml(heading)}</h2>`);
      }
      continue;
    }

    if (/^#{3,4}\s+/.test(line)) {
      const heading = line.replace(/^#{3,4}\s+/, '');
      i += 1;
      blocks.push(`<h3>${renderInlineHtml(heading)}</h3>`);
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        const text = lines[i].replace(/^\s*[-*]\s+/, '');
        items.push(`<li>${renderInlineHtml(text)}</li>`);
        i += 1;
      }
      blocks.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      interface OrderedItem {
        main: string;
        subs: string[];
      }
      const items: OrderedItem[] = [];
      while (
        i < lines.length &&
        (/^\s*\d+\.\s+/.test(lines[i]) || /^\s{2,}[-*]\s+/.test(lines[i]))
      ) {
        if (/^\s*\d+\.\s+/.test(lines[i])) {
          items.push({ main: lines[i].replace(/^\s*\d+\.\s+/, ''), subs: [] });
        } else if (items.length > 0) {
          items[items.length - 1].subs.push(lines[i].replace(/^\s+[-*]\s+/, ''));
        }
        i += 1;
      }
      const rendered = items
        .map((item) => {
          const subs = item.subs.map((sub) => `<br />· ${renderInlineHtml(sub)}`).join('');
          return `<li>${renderInlineHtml(item.main)}${subs}</li>`;
        })
        .join('');
      blocks.push(`<ol>${rendered}</ol>`);
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('```') &&
      !/^#{2,4}\s+/.test(lines[i]) &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push(`<p>${renderInlineHtml(paraLines.join(' '))}</p>`);
  }

  return blocks.join('\n');
}

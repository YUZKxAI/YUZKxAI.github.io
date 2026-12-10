import React, { Fragment } from 'react';

function isSafeHref(url: string): boolean {
  return /^https?:\/\//i.test(url.trim());
}

export function renderInline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(<strong key={`b-${key++}`}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(<code key={`c-${key++}`}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch && isSafeHref(linkMatch[2])) {
        nodes.push(
          <a key={`a-${key++}`} href={linkMatch[2]} target="_blank" rel="noopener noreferrer">
            {linkMatch[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function MarkdownBlocks({
  markdown,
  skipHeading,
}: {
  markdown: string;
  skipHeading?: boolean;
}) {
  const lines = markdown.split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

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
      blocks.push(
        <pre key={`pre-${key++}`}>
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      continue;
    }

    if (/^##\s+/.test(line)) {
      const heading = line.replace(/^##\s+/, '');
      i += 1;
      if (!skipHeading) {
        blocks.push(<h2 key={`h2-${key++}`}>{renderInline(heading)}</h2>);
      }
      continue;
    }

    if (/^#{3,4}\s+/.test(line)) {
      const heading = line.replace(/^#{3,4}\s+/, '');
      i += 1;
      blocks.push(<h3 key={`h3-${key++}`}>{renderInline(heading)}</h3>);
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items: React.ReactNode[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        const text = lines[i].replace(/^\s*[-*]\s+/, '');
        items.push(<li key={`ul-${key}-${items.length}`}>{renderInline(text)}</li>);
        i += 1;
      }
      blocks.push(<ul key={`ul-${key++}`}>{items}</ul>);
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
      blocks.push(
        <ol key={`ol-${key++}`}>
          {items.map((item, idx) => (
            <li key={`ol-${key}-${idx}`}>
              {renderInline(item.main)}
              {item.subs.map((sub, subIdx) => (
                <Fragment key={`sub-${subIdx}`}>
                  <br />· {renderInline(sub)}
                </Fragment>
              ))}
            </li>
          ))}
        </ol>
      );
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
    blocks.push(<p key={`p-${key++}`}>{renderInline(paraLines.join(' '))}</p>);
  }

  return <>{blocks}</>;
}

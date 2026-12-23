import { Fragment } from 'react';

/**
 * Safely renders a small Markdown subset (headings, bold, italic, inline code, bullet & numbered lists)
 * purely as React elements — never uses dangerouslySetInnerHTML.
 */
const parseInline = (text, keyPrefix) => {
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  const parts = String(text).split(tokenRegex);

  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={key}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={key}>{part.slice(1, -1)}</code>;
    }
    return <Fragment key={key}>{part}</Fragment>;
  });
};

export const SafeMarkdown = ({ content = '' }) => {
  const lines = String(content).replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let listType = null;
  let listItems = [];

  const flushList = (idx) => {
    if (!listType || listItems.length === 0) return;
    const Tag = listType === 'ol' ? 'ol' : 'ul';
    blocks.push(
      <Tag key={`list-${idx}`}>
        {listItems.map((item, i) => (
          <li key={`li-${idx}-${i}`}>{parseInline(item, `li-${idx}-${i}`)}</li>
        ))}
      </Tag>
    );
    listType = null;
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trimEnd();
    const bulletMatch = /^\s*[-*]\s+(.*)/.exec(line);
    const orderedMatch = /^\s*\d+\.\s+(.*)/.exec(line);

    if (bulletMatch) {
      if (listType !== 'ul') flushList(idx);
      listType = 'ul';
      listItems.push(bulletMatch[1]);
      return;
    }
    if (orderedMatch) {
      if (listType !== 'ol') flushList(idx);
      listType = 'ol';
      listItems.push(orderedMatch[1]);
      return;
    }

    flushList(idx);

    if (!line.trim()) {
      return;
    }
    if (line.startsWith('### ')) {
      blocks.push(<h3 key={`h3-${idx}`}>{parseInline(line.slice(4), `h3-${idx}`)}</h3>);
    } else if (line.startsWith('## ')) {
      blocks.push(<h2 key={`h2-${idx}`}>{parseInline(line.slice(3), `h2-${idx}`)}</h2>);
    } else if (line.startsWith('# ')) {
      blocks.push(<h1 key={`h1-${idx}`}>{parseInline(line.slice(2), `h1-${idx}`)}</h1>);
    } else {
      blocks.push(<p key={`p-${idx}`}>{parseInline(line, `p-${idx}`)}</p>);
    }
  });

  flushList(lines.length);

  if (blocks.length === 0) {
    return <p style={{ color: 'var(--text-subtle)', fontStyle: 'italic' }}>No content yet.</p>;
  }

  return <div className="note-preview">{blocks}</div>;
};

export default SafeMarkdown;

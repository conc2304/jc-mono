import { ReactNode } from 'react';

const SPECIAL = /[.*+?^${}()|[\]\\]/g;

export function highlightSearchText(text: string, query: string): ReactNode {
  const terms = query
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((term) => term.replace(SPECIAL, '\\$&'));
  if (!terms.length) return text;

  const pattern = new RegExp(`(${terms.join('|')})`, 'ig');
  const parts = text.split(pattern);
  return parts.map((part, index) => {
    const matched = terms.some(
      (term) => part.toLowerCase() === term.replace(/\\/g, '').toLowerCase()
    );
    if (!matched) return part;
    return (
      <mark
        key={`${part}-${index}`}
        style={{ background: 'transparent', color: 'inherit', fontWeight: 700 }}
      >
        {part}
      </mark>
    );
  });
}

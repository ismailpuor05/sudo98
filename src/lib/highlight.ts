export interface HighlightPart {
  text: string;
  match: boolean;
}

/**
 * Split a label into matched/unmatched parts for the sidebar tag search.
 * Matching is case-insensitive and does not change the original text.
 */
export function highlightParts(text: string, query: string): HighlightPart[] {
  const needle = query.trim().toLocaleLowerCase('fa');
  if (!needle) return [{ text, match: false }];

  const haystack = text.toLocaleLowerCase('fa');
  const parts: HighlightPart[] = [];
  let cursor = 0;

  while (cursor < text.length) {
    const index = haystack.indexOf(needle, cursor);
    if (index === -1) {
      parts.push({ text: text.slice(cursor), match: false });
      break;
    }

    if (index > cursor) parts.push({ text: text.slice(cursor, index), match: false });
    parts.push({ text: text.slice(index, index + needle.length), match: true });
    cursor = index + needle.length;
  }

  return parts.length > 0 ? parts : [{ text, match: false }];
}

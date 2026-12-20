import { normalizePersianChars, normalizeSearchText } from './url-state';

export interface HighlightPart {
  text: string;
  match: boolean;
}

/**
 * Split a label into matched/unmatched parts for tag search highlighting.
 * Uses the shared normalization (case + Arabic/Persian letter variants) while
 * keeping original characters in the output.
 */
export function highlightParts(text: string, query: string): HighlightPart[] {
  const needle = normalizeSearchText(query);
  if (!needle) return [{ text, match: false }];

  const haystack = normalizePersianChars(text);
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

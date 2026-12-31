// Saved open/closed state for /tags directory sections. Every storage access
// is wrapped in try/catch so private mode or blocked storage never breaks the
// directory. The pure parser/resolver stay DOM-free for Node tests.

import {
  DIRECTORY_SECTION_IDS,
  type DirectorySection,
  type DirectorySectionId,
  type TagsDirectoryScope,
} from './tags-directory.ts';

export const TAGS_OPEN_SECTIONS_KEY = 'sudo98-tags-open-sections';

export const DEFAULT_OPEN_TAG_SECTIONS: readonly DirectorySectionId[] = ['usage', 'system'];

const KNOWN_SECTION_IDS: ReadonlySet<string> = new Set(DIRECTORY_SECTION_IDS);

/**
 * Parse stored open section ids. Returns null for missing/malformed storage so
 * callers can fall back to defaults; a valid empty array means all closed.
 */
export function parseOpenTagSections(raw: string | null): DirectorySectionId[] | null {
  if (raw === null || raw.trim() === '') return null;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;

    const ids: DirectorySectionId[] = [];
    for (const item of parsed) {
      if (typeof item !== 'string' || !KNOWN_SECTION_IDS.has(item)) continue;
      const id = item as DirectorySectionId;
      if (!ids.includes(id)) ids.push(id);
    }
    return ids;
  } catch {
    return null;
  }
}

export function loadOpenTagSections(): DirectorySectionId[] {
  try {
    const stored = parseOpenTagSections(localStorage.getItem(TAGS_OPEN_SECTIONS_KEY));
    return stored ?? [...DEFAULT_OPEN_TAG_SECTIONS];
  } catch {
    return [...DEFAULT_OPEN_TAG_SECTIONS];
  }
}

export function saveOpenTagSections(ids: readonly DirectorySectionId[]): void {
  try {
    localStorage.setItem(TAGS_OPEN_SECTIONS_KEY, JSON.stringify(ids));
  } catch {
    /* storage may be unavailable */
  }
}

/**
 * Temporary expanded state while searching or scoped to one section. Saved
 * preferences are preserved underneath: matching sections auto-open during a
 * search and the selected scope section always starts open.
 */
export function resolveOpenTagSections(
  sections: readonly DirectorySection[],
  savedOpen: readonly DirectorySectionId[],
  options: { hasQuery: boolean; scope: TagsDirectoryScope },
): DirectorySectionId[] {
  const open = new Set<DirectorySectionId>(savedOpen);

  if (options.hasQuery) {
    for (const section of sections) open.add(section.id);
  }
  if (options.scope !== 'all') open.add(options.scope);

  return [...open];
}

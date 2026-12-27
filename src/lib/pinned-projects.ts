// Pinned sidebar projects, stored separately from recently visited projects.
// Storage access is wrapped in try/catch so private mode or blocked storage
// never breaks the UI.

export const PINNED_PROJECTS_KEY = 'sudo98-pinned-projects';

/** Add a pinned project slug to the front, dropping duplicates. */
export function addPinnedProject(list: readonly string[], slug: string): string[] {
  const trimmed = slug.trim();
  if (!trimmed) return [...list];
  return [trimmed, ...list.filter((item) => item !== trimmed)];
}

export function removePinnedProject(list: readonly string[], slug: string): string[] {
  const trimmed = slug.trim();
  if (!trimmed) return [...list];
  return list.filter((item) => item !== trimmed);
}

/** Pin when absent, unpin when already pinned. */
export function togglePinnedProject(list: readonly string[], slug: string): string[] {
  const trimmed = slug.trim();
  if (!trimmed) return [...list];
  return list.includes(trimmed)
    ? removePinnedProject(list, trimmed)
    : addPinnedProject(list, trimmed);
}

/**
 * Split pinned and recent projects for the sidebar: pinned projects stay
 * pinned and are never repeated in Recents.
 */
export function partitionPinnedProjects(
  pinned: readonly string[],
  recents: readonly string[],
): { pinned: string[]; recents: string[] } {
  const pinnedSet = new Set(pinned);
  return {
    pinned: [...pinned],
    recents: recents.filter((slug) => !pinnedSet.has(slug)),
  };
}

/** Validate raw JSON from storage; malformed/duplicate entries are dropped. */
export function parsePinnedProjects(raw: string | null): string[] {
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const slugs: string[] = [];
    for (const item of parsed) {
      if (typeof item !== 'string') continue;
      const slug = item.trim();
      if (slug && !slugs.includes(slug)) slugs.push(slug);
    }
    return slugs;
  } catch {
    return [];
  }
}

export function loadPinnedProjects(): string[] {
  try {
    return parsePinnedProjects(localStorage.getItem(PINNED_PROJECTS_KEY));
  } catch {
    return [];
  }
}

export function savePinnedProjects(slugs: readonly string[]): void {
  try {
    localStorage.setItem(PINNED_PROJECTS_KEY, JSON.stringify(slugs));
  } catch {
    /* storage may be unavailable */
  }
}

// Recently opened projects, stored in localStorage. Every storage access is
// wrapped in try/catch so private mode or blocked storage never breaks the UI.

import {
  notifySidebarCollectionsChanged,
  touchRecentOrder,
} from './sidebar-collections.ts';

export const RECENT_PROJECTS_KEY = 'sudo98-recent-projects';
export const MAX_RECENT_PROJECTS = 5;

/** Put the slug first, de-duplicate and keep at most `max` entries. */
export function addRecentProject(
  list: readonly string[],
  slug: string,
  max: number = MAX_RECENT_PROJECTS,
): string[] {
  const trimmed = slug.trim();
  if (!trimmed) return [...list];
  return [trimmed, ...list.filter((item) => item !== trimmed)].slice(0, max);
}

/** Validate raw JSON from storage; malformed entries are dropped. */
export function parseRecentProjects(raw: string | null): string[] {
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const slugs: string[] = [];
    for (const item of parsed) {
      if (typeof item !== 'string') continue;
      const slug = item.trim();
      if (slug && !slugs.includes(slug)) slugs.push(slug);
      if (slugs.length >= MAX_RECENT_PROJECTS) break;
    }
    return slugs;
  } catch {
    return [];
  }
}

export function loadRecentProjects(): string[] {
  try {
    return parseRecentProjects(localStorage.getItem(RECENT_PROJECTS_KEY));
  } catch {
    return [];
  }
}

export function saveRecentProjects(slugs: readonly string[]): void {
  try {
    localStorage.setItem(RECENT_PROJECTS_KEY, JSON.stringify(slugs.slice(0, MAX_RECENT_PROJECTS)));
  } catch {
    /* storage may be unavailable */
  }
}

export function removeRecentProject(list: readonly string[], slug: string): string[] {
  const trimmed = slug.trim();
  if (!trimmed) return [...list];
  return list.filter((item) => item !== trimmed);
}

/** Record one project visit without throwing when storage is unavailable. */
export function recordRecentProject(slug: string): string[] {
  const trimmed = slug.trim();
  const next = addRecentProject(loadRecentProjects(), trimmed);
  if (!trimmed) return next;
  saveRecentProjects(next);
  touchRecentOrder({ kind: 'project', slug: trimmed });
  notifySidebarCollectionsChanged();
  return next;
}

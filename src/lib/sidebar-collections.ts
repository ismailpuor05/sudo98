// Shared sidebar collections: pinned/recent projects alongside recent tags.
// The order log remembers which project or tag was touched last so the mixed
// «اخیرها» list stays newest-first across both item types.

import type { FacetTagRef } from './filters.ts';

export interface SidebarProjectRef {
  slug: string;
  name: string;
}

export type SidebarCollectionEntry =
  | { kind: 'project'; project: SidebarProjectRef }
  | { kind: 'tag'; tag: FacetTagRef };

export type RecentOrderEntry =
  | { kind: 'project'; slug: string }
  | { kind: 'tag'; groupId: string; nodeId: string };

export const RECENT_ORDER_KEY = 'sudo98-recent-order';
export const MAX_RECENT_ORDER = 20;
export const SIDEBAR_COLLECTIONS_EVENT = 'sudo98:sidebar-collections-changed';

function orderKey(entry: RecentOrderEntry): string {
  return entry.kind === 'project'
    ? `project:${entry.slug}`
    : `tag:${entry.groupId}:${entry.nodeId}`;
}

function normalizeOrderEntry(entry: unknown): RecentOrderEntry | null {
  if (!entry || typeof entry !== 'object') return null;
  if ((entry as RecentOrderEntry).kind === 'project') {
    const slug = (entry as { slug?: unknown }).slug;
    if (typeof slug !== 'string') return null;
    const trimmed = slug.trim();
    return trimmed ? { kind: 'project', slug: trimmed } : null;
  }
  if ((entry as RecentOrderEntry).kind === 'tag') {
    const groupId = (entry as { groupId?: unknown }).groupId;
    const nodeId = (entry as { nodeId?: unknown }).nodeId;
    if (typeof groupId !== 'string' || typeof nodeId !== 'string') return null;
    const group = groupId.trim();
    const node = nodeId.trim();
    return group && node ? { kind: 'tag', groupId: group, nodeId: node } : null;
  }
  return null;
}

/** Put one touched item first, de-duplicate and keep at most `max` entries. */
export function addRecentOrder(
  list: readonly RecentOrderEntry[],
  entry: RecentOrderEntry,
  max: number = MAX_RECENT_ORDER,
): RecentOrderEntry[] {
  const normalized = normalizeOrderEntry(entry);
  if (!normalized) return [...list];
  const key = orderKey(normalized);
  return [normalized, ...list.filter((item) => orderKey(item) !== key)].slice(0, max);
}

/** Validate raw JSON from storage; malformed and duplicate entries are dropped. */
export function parseRecentOrder(raw: string | null): RecentOrderEntry[] {
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const entries: RecentOrderEntry[] = [];
    for (const item of parsed) {
      const entry = normalizeOrderEntry(item);
      if (!entry) continue;
      const key = orderKey(entry);
      if (entries.some((existing) => orderKey(existing) === key)) continue;
      entries.push(entry);
      if (entries.length >= MAX_RECENT_ORDER) break;
    }
    return entries;
  } catch {
    return [];
  }
}

export function loadRecentOrder(): RecentOrderEntry[] {
  try {
    return parseRecentOrder(localStorage.getItem(RECENT_ORDER_KEY));
  } catch {
    return [];
  }
}

export function saveRecentOrder(entries: readonly RecentOrderEntry[]): void {
  try {
    localStorage.setItem(RECENT_ORDER_KEY, JSON.stringify(entries));
  } catch {
    /* storage may be unavailable */
  }
}

/** Record that a project or tag was just shown/applied. */
export function touchRecentOrder(entry: RecentOrderEntry): void {
  const normalized = normalizeOrderEntry(entry);
  if (!normalized) return;
  saveRecentOrder(addRecentOrder(loadRecentOrder(), normalized));
}

/** Let every mounted sidebar/header island refresh from storage. */
export function notifySidebarCollectionsChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(SIDEBAR_COLLECTIONS_EVENT));
  }
}

/** Resolve stored project slugs against the current catalog, dropping stale ones. */
export function resolveProjectRefs(
  slugs: readonly string[],
  projects: readonly SidebarProjectRef[],
): SidebarProjectRef[] {
  const lookup = new Map(projects.map((project) => [project.slug, project]));
  const resolved: SidebarProjectRef[] = [];
  for (const slug of slugs) {
    const project = lookup.get(slug);
    if (project && !resolved.some((item) => item.slug === project.slug)) {
      resolved.push(project);
    }
  }
  return resolved;
}

/**
 * Merge recent projects and tags into one newest-first list using the shared
 * order log. Legacy entries missing from the log keep projects then tags in
 * their existing newest-first order.
 */
export function mergeRecentCollections(
  projects: readonly SidebarProjectRef[],
  tags: readonly FacetTagRef[],
  order: readonly RecentOrderEntry[],
): SidebarCollectionEntry[] {
  const projectLookup = new Map(projects.map((project) => [project.slug, project]));
  const tagLookup = new Map(tags.map((tag) => [`${tag.groupId}:${tag.nodeId}`, tag]));
  const result: SidebarCollectionEntry[] = [];
  const seen = new Set<string>();

  const addProject = (slug: string): void => {
    const key = `project:${slug}`;
    if (seen.has(key)) return;
    const project = projectLookup.get(slug);
    if (!project) return;
    seen.add(key);
    result.push({ kind: 'project', project });
  };

  const addTag = (groupId: string, nodeId: string): void => {
    const key = `tag:${groupId}:${nodeId}`;
    if (seen.has(key)) return;
    const tag = tagLookup.get(`${groupId}:${nodeId}`);
    if (!tag) return;
    seen.add(key);
    result.push({ kind: 'tag', tag });
  };

  for (const entry of order) {
    if (entry.kind === 'project') addProject(entry.slug);
    else addTag(entry.groupId, entry.nodeId);
  }

  for (const project of projects) addProject(project.slug);
  for (const tag of tags) addTag(tag.groupId, tag.nodeId);

  return result;
}

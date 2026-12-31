// Pure helpers for the Command Palette modal. Kept free of DOM/Preact code so
// scoped matching can be tested with Node's built-in test runner.

import { normalizeSearchText } from './url-state.ts';
import type { FacetGroupView, FacetNodeView } from './filters';
import type { Project } from './types';

export type PaletteTab =
  | 'all'
  | 'projects'
  | 'topics'
  | 'categories'
  | 'alternatives'
  | 'developers';

export const PALETTE_TABS: readonly { id: PaletteTab; label: string }[] = [
  { id: 'all', label: 'همه' },
  { id: 'projects', label: 'پروژه‌ها' },
  { id: 'topics', label: 'تگ‌ها' },
  { id: 'categories', label: 'دسته‌ها' },
  { id: 'alternatives', label: 'جایگزین‌ها' },
  { id: 'developers', label: 'توسعه‌دهنده‌ها' },
];

/** Move across the tabs in order, wrapping at both ends. */
export function adjacentPaletteTab(current: PaletteTab, delta: -1 | 1): PaletteTab {
  const index = PALETTE_TABS.findIndex((item) => item.id === current);
  const start = index < 0 ? 0 : index;
  return PALETTE_TABS[(start + delta + PALETTE_TABS.length) % PALETTE_TABS.length].id;
}

export interface PaletteTag {
  groupId: string;
  groupLabel: string;
  nodeId: string;
  label: string;
  count: number;
}

/** Flatten every taxonomy tag (including children) with its group and count. */
export function flattenPaletteTags(groups: FacetGroupView[]): PaletteTag[] {
  const tags: PaletteTag[] = [];

  function walk(groupId: string, groupLabel: string, nodes: FacetNodeView[]): void {
    for (const nodeView of nodes) {
      tags.push({
        groupId,
        groupLabel,
        nodeId: nodeView.node.id,
        label: nodeView.node.label,
        count: nodeView.count,
      });
      walk(groupId, groupLabel, nodeView.children);
    }
  }

  for (const group of groups) walk(group.group.id, group.group.label, group.nodes);
  return tags;
}

/** True for the dynamic `tags` taxonomy group (shown as «تگ‌ها»). */
export function isTopicTag(tag: PaletteTag): boolean {
  return tag.groupId === 'tags';
}

/** True for the dynamic `developer` taxonomy group (shown as «توسعه‌دهنده‌ها»). */
export function isDeveloperTag(tag: PaletteTag): boolean {
  return tag.groupId === 'developer';
}

/**
 * Split palette tags into topic tags vs every other facet/group. Developers
 * have their own tab, so they are omitted from «دسته‌ها».
 */
export function filterPaletteTagsByTab(
  tags: readonly PaletteTag[],
  tab: 'topics' | 'categories',
): PaletteTag[] {
  return tags.filter((tag) =>
    tab === 'topics' ? isTopicTag(tag) : !isTopicTag(tag) && !isDeveloperTag(tag),
  );
}

/** Filter tags by Persian label, raw English id or parent group label. */
export function filterPaletteTags(tags: readonly PaletteTag[], query: string): PaletteTag[] {
  const needle = normalizeSearchText(query);
  if (!needle) return [...tags];

  return tags.filter((tag) => {
    const label = normalizeSearchText(tag.label);
    const id = normalizeSearchText(tag.nodeId);
    const group = normalizeSearchText(tag.groupLabel);
    return label.includes(needle) || id.includes(needle) || group.includes(needle);
  });
}

function textMatchScore(value: string, needle: string): number | null {
  const normalized = normalizeSearchText(value);
  if (!normalized) return null;
  if (normalized === needle) return 0;
  if (normalized.startsWith(needle)) return 1;
  if (normalized.split(' ').some((word) => word.startsWith(needle))) return 2;
  if (normalized.includes(needle)) return 3;
  return null;
}

function sortByScore<T>(
  items: Array<{ item: T; score: number; name: string }>,
): T[] {
  return items
    .sort((a, b) => a.score - b.score || a.name.localeCompare(b.name, 'fa'))
    .map(({ item }) => item);
}

/**
 * Project-tab name matches, ranked exact → prefix → word-prefix → substring.
 * Uses the shared Persian normalization so ي/ك, ZWNJ and digits match.
 */
export function matchProjectNames(projects: readonly Project[], query: string): Project[] {
  const needle = normalizeSearchText(query);
  if (!needle) return [];

  const matches: Array<{ item: Project; score: number; name: string }> = [];
  for (const project of projects) {
    const score = textMatchScore(project.name, needle);
    if (score !== null) matches.push({ item: project, score, name: project.name });
  }

  return sortByScore(matches);
}

export interface PaletteDeveloper {
  /** Repository owner name used as the `?developer=` filter id. */
  name: string;
  githubUsername: string | null;
  count: number;
}

/** Distinct developers across the catalog with their project counts. */
export function collectPaletteDevelopers(projects: readonly Project[]): PaletteDeveloper[] {
  const developers = new Map<string, PaletteDeveloper>();

  for (const project of projects) {
    const name = project.developer?.trim();
    if (!name) continue;
    const existing = developers.get(name);
    if (existing) {
      existing.count += 1;
      existing.githubUsername ??= project.github_username ?? null;
    } else {
      developers.set(name, {
        name,
        githubUsername: project.github_username ?? null,
        count: 1,
      });
    }
  }

  return [...developers.values()].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name, 'fa'),
  );
}

/**
 * Developers matching a developer name or GitHub username, ranked exact →
 * prefix → word-prefix → substring, then by project count.
 */
export function matchPaletteDevelopers(
  developers: readonly PaletteDeveloper[],
  query: string,
): PaletteDeveloper[] {
  const needle = normalizeSearchText(query);
  if (!needle) return [];

  const matches: Array<{ item: PaletteDeveloper; score: number; name: string }> = [];
  for (const developer of developers) {
    let best: number | null = null;
    for (const candidate of [developer.name, developer.githubUsername]) {
      if (!candidate) continue;
      const score = textMatchScore(candidate, needle);
      if (score !== null && (best === null || score < best)) best = score;
    }
    if (best !== null) {
      matches.push({ item: developer, score: best, name: developer.name });
    }
  }

  return matches
    .sort(
      (a, b) =>
        a.score - b.score ||
        b.item.count - a.item.count ||
        a.name.localeCompare(b.name, 'fa'),
    )
    .map(({ item }) => item);
}

/**
 * Rows for the developer tab: search matches by name/username when a query is
 * present; otherwise recent developers first, falling back to all developers.
 */
export function resolvePaletteDevelopers(
  developers: readonly PaletteDeveloper[],
  recentDeveloperNames: readonly string[],
  query: string,
): { items: PaletteDeveloper[]; usingRecent: boolean } {
  if (query.trim()) {
    return { items: matchPaletteDevelopers(developers, query), usingRecent: false };
  }

  const byName = new Map(developers.map((developer) => [developer.name, developer]));
  const recent: PaletteDeveloper[] = [];
  const seen = new Set<string>();
  for (const name of recentDeveloperNames) {
    if (seen.has(name)) continue;
    seen.add(name);
    const developer = byName.get(name);
    if (developer) recent.push(developer);
  }
  if (recent.length > 0) return { items: recent, usingRecent: true };

  return { items: [...developers], usingRecent: false };
}

/**
 * Projects whose `alternative_to` values match the query (e.g. "notion").
 * Each project gets the best score among its alternative names.
 */
export function matchAlternativeProjects(
  projects: readonly Project[],
  query: string,
): Project[] {
  const needle = normalizeSearchText(query);
  if (!needle) return [];

  const matches: Array<{ item: Project; score: number; name: string }> = [];
  for (const project of projects) {
    let best: number | null = null;
    for (const alternative of project.alternative_to) {
      const score = textMatchScore(alternative, needle);
      if (score !== null && (best === null || score < best)) best = score;
    }
    if (best !== null) matches.push({ item: project, score: best, name: project.name });
  }

  return sortByScore(matches);
}

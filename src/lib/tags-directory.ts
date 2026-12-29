import { projectMatchesNode } from './facets.ts';
import { buildFacetView, type FacetNodeView } from './filters.ts';
import { normalizeSearchText } from './url-state.ts';
import type { Project, Taxonomy } from './types.ts';

// Presentation order for the two card rows on /tags. The card helper keeps the
// order stable even when a search query hides some items.
export const CATEGORY_ORDER = [
  'dev-tools',
  'terminal',
  'libraries',
  'farsi',
  'network-security',
  'apps',
  'games',
  'learning-data',
] as const;

export const PLATFORM_ORDER = ['linux', 'windows', 'macos', 'android', 'ios', 'web'] as const;

// Synthetic first card in the «کاربرد» row; links to the dynamic `gui` tag.
export const GUI_CARD_ID = 'gui';
export const GUI_CARD_LABEL = 'برنامه‌های گرافیکی';

// Only these taxonomy groups appear as compact chips under «بیشتر».
export const MORE_GROUP_IDS = ['tags', 'package-managers', 'license'] as const;

export interface DirectoryCard {
  id: string;
  label: string;
  count: number;
  param: string;
  /** Up to two real project names, most stars first. */
  projects: string[];
}

export interface DirectoryChip {
  id: string;
  label: string;
  count: number;
}

export interface DirectoryChipGroup {
  id: string;
  label: string;
  param: string;
  chips: DirectoryChip[];
}

export interface TagsDirectory {
  categories: DirectoryCard[];
  platforms: DirectoryCard[];
  more: DirectoryChipGroup[];
}

function orderedCards(
  groups: ReturnType<typeof buildFacetView>,
  groupId: string,
  order: readonly string[],
  projectNames: Record<string, string[]>,
): DirectoryCard[] {
  const group = groups.find((candidate) => candidate.group.id === groupId);
  if (!group) return [];

  return order.flatMap((id) => {
    const node = group.nodes.find((candidate) => candidate.node.id === id);
    if (!node) return [];
    return [{
      id: node.node.id,
      label: node.node.label,
      count: node.count,
      param: group.group.param,
      projects: projectNames[`${groupId}:${node.node.id}`] ?? [],
    }];
  });
}

function compareByStars(a: Project, b: Project): number {
  return (
    (b.stats?.stars ?? -1) - (a.stats?.stars ?? -1) ||
    a.name.localeCompare(b.name, 'fa')
  );
}

function matchesGuiQuery(query: string): boolean {
  const needle = normalizeSearchText(query);
  if (!needle) return true;
  return [GUI_CARD_ID, GUI_CARD_LABEL].some((value) =>
    normalizeSearchText(value).includes(needle),
  );
}

/**
 * Pick up to two real project names per category/platform/gui card, ordered by
 * stars descending. Within each row, names already used by an earlier card
 * are avoided when another matching project exists.
 */
export function topProjectNamesByFacet(
  projects: Project[],
  taxonomy: Taxonomy,
  limit = 2,
): Record<string, string[]> {
  const names: Record<string, string[]> = {};

  for (const group of taxonomy.groups) {
    if (group.id !== 'category' && group.id !== 'platform' && group.id !== 'tags') continue;
    const order =
      group.id === 'category'
        ? CATEGORY_ORDER
        : group.id === 'platform'
          ? PLATFORM_ORDER
          : [GUI_CARD_ID];
    const used = new Set<string>();

    for (const id of order) {
      const node = group.nodes.find((candidate) => candidate.id === id);
      if (!node) continue;

      const candidates = projects
        .filter((project) => projectMatchesNode(project, node))
        .sort(compareByStars);
      const picked: Project[] = [];

      for (const project of candidates) {
        if (picked.length >= limit) break;
        if (used.has(project.name)) continue;
        picked.push(project);
        used.add(project.name);
      }
      // If the row has fewer distinct projects than requested, fill the rest
      // with the highest-starred matches even if another card already shows them.
      for (const project of candidates) {
        if (picked.length >= limit) break;
        if (picked.includes(project)) continue;
        picked.push(project);
      }

      names[`${group.id}:${node.id}`] = picked.sort(compareByStars).map((project) => project.name);
    }
  }

  return names;
}

/** Flatten non-empty nodes; the three chip groups have no visible hierarchy. */
function nonEmptyChips(nodes: FacetNodeView[]): DirectoryChip[] {
  return nodes
    .filter((node) => node.count > 0)
    .flatMap((node) => [
      { id: node.node.id, label: node.node.label, count: node.count },
      ...nonEmptyChips(node.children),
    ]);
}

/**
 * Build the /tags directory view. Categories and platforms keep all nodes in
 * their display order; chip groups drop zero-count nodes and empty groups.
 */
export function buildTagsDirectory(
  taxonomy: Taxonomy,
  counts: Record<string, Record<string, number>>,
  query = '',
  projectNames: Record<string, string[]> = {},
): TagsDirectory {
  const groups = buildFacetView(taxonomy, counts, query);

  const tagParam =
    taxonomy.groups.find((candidate) => candidate.id === 'tags')?.param ?? 'tag';
  const guiCard: DirectoryCard = {
    id: GUI_CARD_ID,
    label: GUI_CARD_LABEL,
    count: counts.tags?.[GUI_CARD_ID] ?? 0,
    param: tagParam,
    projects: projectNames[`tags:${GUI_CARD_ID}`] ?? [],
  };
  const categoryCards = orderedCards(groups, 'category', CATEGORY_ORDER, projectNames);

  const more = MORE_GROUP_IDS.flatMap((groupId) => {
    const group = groups.find((candidate) => candidate.group.id === groupId);
    if (!group) return [];
    const chips = nonEmptyChips(group.nodes);
    if (chips.length === 0) return [];
    return [{
      id: group.group.id,
      label: group.group.label,
      param: group.group.param,
      chips,
    }];
  });

  return {
    categories: matchesGuiQuery(query) ? [guiCard, ...categoryCards] : categoryCards,
    platforms: orderedCards(groups, 'platform', PLATFORM_ORDER, projectNames),
    more,
  };
}

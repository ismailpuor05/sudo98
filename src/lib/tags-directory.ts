import { buildFacetView, type FacetNodeView } from './filters.ts';
import type { Taxonomy } from './types.ts';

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

export const PLATFORM_ORDER = ['windows', 'linux', 'macos', 'android', 'ios', 'web'] as const;

// Only these taxonomy groups appear as compact chips under «بیشتر».
export const MORE_GROUP_IDS = ['tags', 'package-managers', 'license'] as const;

export interface DirectoryCard {
  id: string;
  label: string;
  count: number;
  param: string;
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
    }];
  });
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
): TagsDirectory {
  const groups = buildFacetView(taxonomy, counts, query);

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
    categories: orderedCards(groups, 'category', CATEGORY_ORDER),
    platforms: orderedCards(groups, 'platform', PLATFORM_ORDER),
    more,
  };
}

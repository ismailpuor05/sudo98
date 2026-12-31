import { projectMatchesNode } from './facets.ts';
import { normalizeSearchText } from './url-state.ts';
import type { Project, Taxonomy, TaxonomyGroup, TaxonomyNode } from './types';

export type SortKey = 'updated' | 'added' | 'stars' | 'name';

/** groupId -> selected node ids (OR within a group, AND across groups). */
export type SelectedFacets = Record<string, string[]>;

export interface SelectedFacetChip {
  groupId: string;
  groupLabel: string;
  nodeId: string;
  nodeLabel: string;
}

function flattenNodes(nodes: TaxonomyNode[]): TaxonomyNode[] {
  return nodes.flatMap((node) => [node, ...flattenNodes(node.children ?? [])]);
}

function findNode(nodes: TaxonomyNode[], id: string): TaxonomyNode | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    const child = findNode(node.children ?? [], id);
    if (child) return child;
  }
  return null;
}

function projectMatchesGroup(
  project: Project,
  group: TaxonomyGroup,
  selectedIds: string[],
): boolean {
  if (selectedIds.length === 0) return true;

  return selectedIds.some((id) => {
    const node = findNode(group.nodes, id);
    return node ? projectMatchesNode(project, node) : false;
  });
}

/**
 * Apply the project search set (already intersected by the caller) and every
 * selected facet group. `selected` is OR within each group and AND across
 * groups.
 */
export function filterProjects(
  projects: Project[],
  taxonomy: Taxonomy,
  selected: SelectedFacets,
  searchIds: Set<string> | null = null,
): Project[] {
  return projects.filter(
    (project) =>
      (!searchIds || searchIds.has(project.slug)) &&
      taxonomy.groups.every((group) =>
        projectMatchesGroup(project, group, selected[group.id] ?? []),
      ),
  );
}

/**
 * Counts use project search + every selected group except the facet's own
 * group. Parent counts include descendant matches.
 */
export function computeFacetCounts(
  projects: Project[],
  taxonomy: Taxonomy,
  selected: SelectedFacets,
  searchIds: Set<string> | null = null,
): Record<string, Record<string, number>> {
  const counts: Record<string, Record<string, number>> = {};

  for (const group of taxonomy.groups) {
    const withoutOwnGroup: SelectedFacets = { ...selected, [group.id]: [] };
    const base = filterProjects(projects, taxonomy, withoutOwnGroup, searchIds);
    const groupCounts: Record<string, number> = {};

    for (const node of flattenNodes(group.nodes)) {
      groupCounts[node.id] = base.reduce(
        (count, project) => count + (projectMatchesNode(project, node) ? 1 : 0),
        0,
      );
    }

    counts[group.id] = groupCounts;
  }

  return counts;
}

/** Chips for the active filter bar, in taxonomy order. */
export function selectedFacetChips(
  taxonomy: Taxonomy,
  selected: SelectedFacets,
): SelectedFacetChip[] {
  const chips: SelectedFacetChip[] = [];

  for (const group of taxonomy.groups) {
    for (const node of flattenNodes(group.nodes)) {
      if ((selected[group.id] ?? []).includes(node.id)) {
        chips.push({
          groupId: group.id,
          groupLabel: group.label,
          nodeId: node.id,
          nodeLabel: node.label,
        });
      }
    }
  }

  return chips;
}

/**
 * Filter sidebar labels for tags/all search. When a parent label matches, its
 * children stay visible so the parent remains selectable.
 */
export function filterNodesByLabel(nodes: TaxonomyNode[], query: string): TaxonomyNode[] {
  const normalized = normalizeSearchText(query);
  if (!normalized) return nodes;

  const result: TaxonomyNode[] = [];

  for (const node of nodes) {
    const labelMatches = normalizeSearchText(node.label).includes(normalized);
    const matchingChildren = filterNodesByLabel(node.children ?? [], query);

    if (!labelMatches && matchingChildren.length === 0) continue;

    result.push({
      ...node,
      children: labelMatches ? node.children : matchingChildren,
    });
  }

  return result;
}

export interface FacetNodeView {
  node: TaxonomyNode;
  count: number;
  children: FacetNodeView[];
}

export interface FacetGroupView {
  group: TaxonomyGroup;
  nodes: FacetNodeView[];
}

/**
 * Combine taxonomy, computed counts and an optional label query into the view
 * model rendered by the sidebar. Groups with no matching labels disappear only
 * while a tag label query is active; zero-count nodes stay visible.
 */
export function buildFacetView(
  taxonomy: Taxonomy,
  counts: Record<string, Record<string, number>>,
  labelQuery = '',
): FacetGroupView[] {
  const filteringLabels = labelQuery.trim().length > 0;

  return taxonomy.groups.flatMap((group) => {
    const sourceNodes = filteringLabels
      ? filterNodesByLabel(group.nodes, labelQuery)
      : group.nodes;

    if (filteringLabels && sourceNodes.length === 0) return [];

    function mapNode(node: TaxonomyNode): FacetNodeView {
      return {
        node,
        count: counts[group.id]?.[node.id] ?? 0,
        children: (node.children ?? []).map((child) => mapNode(child)),
      };
    }

    return [{ group, nodes: sourceNodes.map((node) => mapNode(node)) }];
  });
}

export interface FacetTagMatch {
  groupId: string;
  groupLabel: string;
  param: string;
  node: TaxonomyNode;
  count: number;
}

/**
 * Flat list of tags whose label matches the query (shared Persian
 * normalization). Used by the compact sidebar's inline tag search.
 */
export function matchingFacetTags(groups: FacetGroupView[], query: string): FacetTagMatch[] {
  const needle = normalizeSearchText(query);
  if (!needle) return [];

  const matches: FacetTagMatch[] = [];

  function walk(group: FacetGroupView, nodes: FacetNodeView[]): void {
    for (const nodeView of nodes) {
      if (normalizeSearchText(nodeView.node.label).includes(needle)) {
        matches.push({
          groupId: group.group.id,
          groupLabel: group.group.label,
          param: group.group.param,
          node: nodeView.node,
          count: nodeView.count,
        });
      }
      walk(group, nodeView.children);
    }
  }

  for (const group of groups) walk(group, group.nodes);
  return matches;
}

export interface FacetTagRef {
  groupId: string;
  nodeId: string;
  label: string;
  count: number;
}

/** Top tags by project count (stable taxonomy order for ties, never random). */
export function topFacetTags(groups: FacetGroupView[], limit = 5): FacetTagRef[] {
  const all: FacetTagRef[] = [];

  function walk(groupId: string, nodes: FacetNodeView[]): void {
    for (const nodeView of nodes) {
      all.push({
        groupId,
        nodeId: nodeView.node.id,
        label: nodeView.node.label,
        count: nodeView.count,
      });
      walk(groupId, nodeView.children);
    }
  }

  for (const group of groups) walk(group.group.id, group.nodes);

  return all
    .map((tag, index) => ({ tag, index }))
    .filter(({ tag }) => tag.count > 0)
    .sort((a, b) => b.tag.count - a.tag.count || a.index - b.index)
    .slice(0, limit)
    .map(({ tag }) => tag);
}

function statValue(project: Project, sort: SortKey): number | string | null {
  if (sort === 'stars') return project.stats?.stars ?? null;
  if (sort === 'updated') return project.stats?.pushed_at ?? null;
  if (sort === 'added') return project.added_at ?? null;
  return project.stats ? 0 : null;
}

function dateValue(value: number | string | null): number | null {
  if (value === null) return null;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? null : time;
}

/**
 * Updated (default), recently added, stars, or name. Projects with unknown
 * dates/stats always sort last; name is the stable tie-breaker.
 */
export function sortProjects(projects: Project[], sort: SortKey): Project[] {
  return [...projects].sort((a, b) => {
    const nameOrder = a.name.localeCompare(b.name, 'fa');
    if (sort === 'name') {
      const aKnown = statValue(a, 'name') !== null;
      const bKnown = statValue(b, 'name') !== null;
      if (aKnown !== bKnown) return aKnown ? -1 : 1;
      return nameOrder;
    }

    if (sort === 'added') {
      const aTime = dateValue(statValue(a, 'added'));
      const bTime = dateValue(statValue(b, 'added'));
      if (aTime === null && bTime === null) return nameOrder;
      if (aTime === null) return 1;
      if (bTime === null) return -1;
      return bTime - aTime || nameOrder;
    }

    const aValue = statValue(a, sort);
    const bValue = statValue(b, sort);

    if (aValue === null && bValue === null) return nameOrder;
    if (aValue === null) return 1;
    if (bValue === null) return -1;

    if (sort === 'stars') {
      return (bValue as number) - (aValue as number) || nameOrder;
    }

    const aTime = dateValue(aValue);
    const bTime = dateValue(bValue);
    if (aTime === null && bTime === null) return nameOrder;
    if (aTime === null) return 1;
    if (bTime === null) return -1;
    return bTime - aTime || nameOrder;
  });
}

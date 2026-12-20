import type { FacetMatch, Project, Taxonomy, TaxonomyNode } from './types';

// Pure helpers for facet matching and counts. They take plain catalog data so
// the same logic can be reused by the Step 2b client-side filtering island.

export interface FacetNodeWithCounts {
  id: string;
  label: string;
  count: number;
  children: FacetNodeWithCounts[];
}

export interface FacetGroupWithCounts {
  id: string;
  label: string;
  param: string;
  kind: 'tree' | 'dynamic';
  nodes: FacetNodeWithCounts[];
}

function valuesFor(project: Project, key: keyof FacetMatch): string[] {
  const raw = (project as unknown as Record<string, unknown>)[key];
  if (Array.isArray(raw)) return raw.filter((value): value is string => typeof value === 'string');
  if (typeof raw === 'string') return [raw];
  return [];
}

/** True when the project satisfies every field in the facet match object. */
export function projectMatchesFacet(project: Project, match: FacetMatch): boolean {
  const keys = Object.keys(match) as (keyof FacetMatch)[];
  return keys.every((key) => {
    const allowed = match[key] as readonly string[] | undefined;
    if (!allowed || allowed.length === 0) return true;
    const values = valuesFor(project, key);
    return values.some((value) => allowed.includes(value));
  });
}

export function countProjectsForMatch(projects: Project[], match: FacetMatch): number {
  return projects.reduce(
    (count, project) => (projectMatchesFacet(project, match) ? count + 1 : count),
    0,
  );
}

/** Build sidebar facet groups with direct-match counts for every node. */
export function buildFacetGroups(taxonomy: Taxonomy, projects: Project[]): FacetGroupWithCounts[] {
  function mapNode(node: TaxonomyNode): FacetNodeWithCounts {
    return {
      id: node.id,
      label: node.label,
      count: countProjectsForMatch(projects, node.match),
      children: (node.children ?? []).map((child) => mapNode(child)),
    };
  }

  return taxonomy.groups.map((group) => ({
    id: group.id,
    label: group.label,
    param: group.param,
    kind: group.kind,
    nodes: group.nodes.map((node) => mapNode(node)),
  }));
}

/**
 * Flat id -> Persian label map for a taxonomy group. Merges group-level labels
 * (used by dynamic topic groups) with node labels.
 */
export function taxonomyGroupLabels(taxonomy: Taxonomy, groupId: string): Record<string, string> {
  const group = taxonomy.groups.find((candidate) => candidate.id === groupId);
  if (!group) return {};

  const labels: Record<string, string> = { ...(group.labels ?? {}) };

  function collect(nodes: TaxonomyNode[]): void {
    for (const node of nodes) {
      labels[node.id] = node.label;
      if (node.children) collect(node.children);
    }
  }

  collect(group.nodes);
  return labels;
}

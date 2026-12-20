import MiniSearch from 'minisearch';
import type { Project } from './types';

export type SearchScope = 'all' | 'projects' | 'tags';

interface SearchDoc {
  slug: string;
  name: string;
  summary: string;
  description: string;
  alternative_to: string;
}

function toSearchDoc(project: Project): SearchDoc {
  return {
    slug: project.slug,
    name: project.name,
    summary: project.summary,
    description: project.description ?? '',
    alternative_to: project.alternative_to.join(' '),
  };
}

/** Build the MiniSearch index used by the home explorer. */
export function createProjectSearch(projects: Project[]): MiniSearch<SearchDoc> {
  const index = new MiniSearch<SearchDoc>({
    idField: 'slug',
    fields: ['name', 'summary', 'description', 'alternative_to'],
  });

  index.addAll(projects.map(toSearchDoc));
  return index;
}

/**
 * Return matching project slugs, or null when the query is empty.
 * Callers intersect this set with the current facet-filtered projects, so the
 * query always searches inside the currently filtered set.
 */
export function searchProjectSlugs(
  index: MiniSearch<SearchDoc>,
  query: string,
): Set<string> | null {
  const trimmed = query.trim();
  if (!trimmed) return null;

  const results = index.search(trimmed, {
    prefix: true,
    fuzzy: 0.2,
    boost: { name: 2 },
  });

  return new Set(results.map((result) => String(result.id)));
}

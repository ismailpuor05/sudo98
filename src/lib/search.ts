import MiniSearch from 'minisearch';
// Explicit .ts extension so Node's test runner can load this module directly
// (Astro allows it via allowImportingTsExtensions).
import { normalizeSearchText } from './url-state.ts';
import type { Project } from './types';

export type SearchScope = 'all' | 'projects' | 'tags';

interface SearchDoc {
  slug: string;
  name: string;
  tags: string;
  summary: string;
  description: string;
  alternative_to: string;
}

/** Field order is irrelevant; SEARCH_BOOST carries the weights. */
export const SEARCH_FIELDS = [
  'name',
  'tags',
  'alternative_to',
  'summary',
  'description',
] as const;

/** name highest, tags/alternative_to high, summary/description lower. */
export const SEARCH_BOOST = {
  name: 4,
  tags: 2,
  alternative_to: 2,
  summary: 1,
  description: 1,
} as const;

/** Shared search-time options (prefix + light fuzzy matching). */
export const SEARCH_OPTIONS = {
  prefix: true,
  fuzzy: 0.2,
  boost: SEARCH_BOOST,
} as const;

const TOKEN_SPLIT = /[\s\p{P}]+/u;

/**
 * Normalize before splitting. ZWNJ becomes a space, so «جعبه‌ابزار» indexes
 * as two tokens and matches both «جعبه ابزار» and «جعبه‌ابزار».
 */
export function tokenizeSearchText(text: string): string[] {
  return normalizeSearchText(text).split(TOKEN_SPLIT).filter(Boolean);
}

/**
 * `tags` contains both the raw topic ids and their Persian taxonomy labels,
 * so searching `persian` and «فارسی» both work.
 */
function toSearchDoc(project: Project, topicLabels: Record<string, string>): SearchDoc {
  const tags = new Set<string>();

  for (const topic of project.topics) {
    tags.add(topic);
    const label = topicLabels[topic];
    if (label) tags.add(label);
  }

  return {
    slug: project.slug,
    name: project.name,
    tags: [...tags].join(' '),
    summary: project.summary,
    description: project.long_description?.text ?? '',
    alternative_to: project.alternative_to.join(' '),
  };
}

/** Build the MiniSearch index used by the home explorer. */
export function createProjectSearch(
  projects: Project[],
  topicLabels: Record<string, string> = {},
): MiniSearch<SearchDoc> {
  const index = new MiniSearch<SearchDoc>({
    idField: 'slug',
    fields: [...SEARCH_FIELDS],
    tokenize: tokenizeSearchText,
    processTerm: (term) => normalizeSearchText(term),
  });

  index.addAll(projects.map((project) => toSearchDoc(project, topicLabels)));
  return index;
}

/**
 * Ordered matching slugs (best first). Uses the shared Persian normalization
 * for the query, so ي/ك, ZWNJ and Persian digits match their variants.
 */
export function searchProjectResults(
  index: MiniSearch<SearchDoc>,
  query: string,
): string[] {
  const normalized = normalizeSearchText(query);
  if (!normalized) return [];

  return index.search(normalized, SEARCH_OPTIONS).map((result) => String(result.id));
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
  if (!normalizeSearchText(query)) return null;
  return new Set(searchProjectResults(index, query));
}

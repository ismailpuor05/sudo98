// URL-state and Persian text-normalization helpers shared by the /tags page,
// the home explorer and the sidebar tag search.
// Kept dependency-free so it can be tested with Node's native test runner.

/**
 * Lowercase, unify Arabic/Persian letter variants, turn zero-width/format
 * characters (ZWNJ, ZWJ, LRM/RLM, BOM) into spaces and map Persian/Arabic
 * digits to ASCII. Every replacement is 1:1, so the string length is preserved
 * and callers can map matches back to the original text (highlighting).
 */
export function normalizePersianChars(value: string): string {
  return value
    .toLocaleLowerCase('fa')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g, ' ')
    .replace(/[\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
}

/**
 * Shared normalization for tag/search comparisons: the letter/digit/zero-width
 * mapping above plus whitespace collapse, so a ZWNJ and a normal space behave
 * the same way.
 */
export function normalizeSearchText(value: string): string {
  return normalizePersianChars(value).replace(/\s+/g, ' ').trim();
}

function normalizeBase(base: string): string {
  const trimmed = base.trim();
  if (!trimmed || trimmed === '/') return '/';
  return `/${trimmed.replace(/^\/+|\/+$/g, '')}/`;
}

function defaultBase(): string {
  try {
    // Vite/Astro replace import.meta.env.BASE_URL at build time.
    return import.meta.env.BASE_URL || '/';
  } catch {
    // Plain Node (tests) has no import.meta.env.
    return '/';
  }
}

/**
 * BASE_URL-aware link to the home explorer filtered by one tag, e.g.
 * `/sudo98/?topic=persian`.
 */
export function buildTagHref(param: string, id: string, base?: string): string {
  const params = new URLSearchParams();
  params.append(param, id);
  return `${normalizeBase(base ?? defaultBase())}?${params.toString()}`;
}

export interface ParamNodeLike {
  id: string;
  children?: ParamNodeLike[];
}

export interface ParamGroupLike {
  id: string;
  param: string;
  nodes: ParamNodeLike[];
}

function collectNodeIds(nodes: ParamNodeLike[]): string[] {
  return nodes.flatMap((node) => [node.id, ...collectNodeIds(node.children ?? [])]);
}

/**
 * Read facet selections from a query string. Supports both repeated params
 * (`?topic=persian&topic=font`) and comma-separated values (`?topic=persian,font`).
 * Unknown group params and unknown node ids are ignored.
 */
export function parseFacetParams(
  search: string,
  groups: ParamGroupLike[],
): Record<string, string[]> {
  const params = new URLSearchParams(search);
  const selected: Record<string, string[]> = {};

  for (const group of groups) {
    const validIds = new Set(collectNodeIds(group.nodes));
    const values = params
      .getAll(group.param)
      .flatMap((value) => value.split(','))
      .map((value) => value.trim())
      .filter((value) => validIds.has(value));

    const unique = [...new Set(values)];
    if (unique.length > 0) selected[group.id] = unique;
  }

  return selected;
}

// ── Catalog URL state ──────────────────────────────────────────────────────
// The home explorer keeps q/scope/sort/view, one param per taxonomy group and
// the quick filters in the URL. Defaults are omitted, unknown values are
// dropped, and the same helpers run in the browser (replaceState/popstate) and
// in tests (plain Node, no DOM).

export const CATALOG_SCOPES = ['all', 'projects', 'tags'] as const;
export type CatalogScope = (typeof CATALOG_SCOPES)[number];

export const CATALOG_SORTS = ['updated', 'added', 'stars', 'name'] as const;
export type CatalogSort = (typeof CATALOG_SORTS)[number];

export const CATALOG_VIEWS = ['grid', 'list'] as const;
export type CatalogView = (typeof CATALOG_VIEWS)[number];

/**
 * Short, readable URL values for the quick filters. The internal ids live in
 * src/lib/quick-filters.ts; both forms are accepted when parsing, and the
 * short value is what gets written back (`qf=updated,help`).
 */
export const QUICK_FILTER_URL_VALUES = {
  recent: 'updated',
  'needs-support': 'help',
  'iranian-made': 'iranian',
  'full-persian': 'persian',
} as const;

export type CatalogQuickFilterId = keyof typeof QUICK_FILTER_URL_VALUES;

export interface CatalogUrlState {
  q: string;
  scope: CatalogScope;
  sort: CatalogSort;
  view: CatalogView;
  /** Selected curated collection id, or null when showing the whole catalog. */
  collection: string | null;
  facets: Record<string, string[]>;
  quickFilters: CatalogQuickFilterId[];
}

export interface ParsedCatalogUrl extends CatalogUrlState {
  /** True when `?view=` was present with a valid value, so it beats saved prefs. */
  hasView: boolean;
}

function pickOne<T extends string>(raw: string | null, allowed: readonly T[], fallback: T): T {
  return raw !== null && (allowed as readonly string[]).includes(raw) ? (raw as T) : fallback;
}

const QUICK_FILTER_ALIASES: Record<string, CatalogQuickFilterId> = (() => {
  const map: Record<string, CatalogQuickFilterId> = {};
  for (const id of Object.keys(QUICK_FILTER_URL_VALUES) as CatalogQuickFilterId[]) {
    map[id] = id;
    map[QUICK_FILTER_URL_VALUES[id]] = id;
  }
  return map;
})();

function parseQuickFilters(params: URLSearchParams): CatalogQuickFilterId[] {
  const found: CatalogQuickFilterId[] = [];

  for (const raw of params.getAll('qf')) {
    for (const part of raw.split(',')) {
      const id = QUICK_FILTER_ALIASES[part.trim().toLowerCase()];
      if (id && !found.includes(id)) found.push(id);
    }
  }

  return found;
}

/** Read the full explorer state from a query string; invalid values fall back. */
export function parseCatalogUrl(
  search: string,
  groups: ParamGroupLike[],
  collectionIds: readonly string[] = [],
): ParsedCatalogUrl {
  const params = new URLSearchParams(search);
  const rawView = params.get('view');
  const hasView = rawView !== null && (CATALOG_VIEWS as readonly string[]).includes(rawView);
  const rawCollection = params.get('collection')?.trim() ?? '';

  return {
    q: (params.get('q') ?? '').trim(),
    scope: pickOne(params.get('scope'), CATALOG_SCOPES, 'all'),
    sort: pickOne(params.get('sort'), CATALOG_SORTS, 'updated'),
    view: hasView ? (rawView as CatalogView) : 'grid',
    hasView,
    collection:
      rawCollection && collectionIds.includes(rawCollection) ? rawCollection : null,
    facets: parseFacetParams(search, groups),
    quickFilters: parseQuickFilters(params),
  };
}

function serializeFacetValues(ids: readonly string[], validIds: Set<string>): string {
  const seen = new Set<string>();
  const values: string[] = [];

  for (const id of ids) {
    if (validIds.has(id) && !seen.has(id)) {
      seen.add(id);
      values.push(id);
    }
  }

  return values.join(',');
}

function serializeQuickFilters(ids: readonly string[]): string {
  const seen = new Set<string>();
  const values: string[] = [];

  for (const id of ids) {
    if (id in QUICK_FILTER_URL_VALUES && !seen.has(id)) {
      seen.add(id);
      values.push(QUICK_FILTER_URL_VALUES[id as CatalogQuickFilterId]);
    }
  }

  return values.join(',');
}

/**
 * Canonical query string (without `?`) for the explorer state. Defaults are
 * omitted and unknown facet/quick-filter ids are dropped.
 */
export function serializeCatalogUrl(
  state: CatalogUrlState,
  groups: ParamGroupLike[],
  collectionIds: readonly string[] = [],
): string {
  const params = new URLSearchParams();
  const q = state.q.trim();

  if (q) params.set('q', q);
  if (state.scope !== 'all') params.set('scope', state.scope);
  if (state.sort !== 'updated') params.set('sort', state.sort);
  if (state.view !== 'grid') params.set('view', state.view);
  if (state.collection && collectionIds.includes(state.collection)) {
    params.set('collection', state.collection);
  }

  for (const group of groups) {
    const value = serializeFacetValues(
      state.facets[group.id] ?? [],
      new Set(collectNodeIds(group.nodes)),
    );
    if (value) params.set(group.param, value);
  }

  const quickFilters = serializeQuickFilters(state.quickFilters);
  if (quickFilters) params.set('qf', quickFilters);

  return params.toString();
}

/**
 * BASE_URL-aware home URL for a catalog state, e.g.
 * `/sudo98/?q=font&topic=persian`.
 */
export function buildCatalogHref(
  state: CatalogUrlState,
  groups: ParamGroupLike[],
  base?: string,
  collectionIds: readonly string[] = [],
): string {
  const root = normalizeBase(base ?? defaultBase());
  const query = serializeCatalogUrl(state, groups, collectionIds);
  return query ? `${root}?${query}` : root;
}

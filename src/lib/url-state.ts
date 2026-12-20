// URL-state and Persian text-normalization helpers shared by the /tags page,
// the home explorer and the sidebar tag search.
// Kept dependency-free so it can be tested with Node's native test runner.

/**
 * Lowercase and unify Arabic/Persian letter variants while preserving string
 * length, so callers can map matches back to the original text (highlighting).
 */
export function normalizePersianChars(value: string): string {
  return value.toLocaleLowerCase('fa').replace(/ي/g, 'ی').replace(/ك/g, 'ک');
}

/** Shared normalization for tag/search comparisons. */
export function normalizeSearchText(value: string): string {
  return normalizePersianChars(value).trim();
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

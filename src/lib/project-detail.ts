// Pure helpers for the static project detail page (/p/<slug>). Kept free of
// Astro/Preact imports so they can be unit-tested with Node's native runner.

// Explicit .ts extension so Node's test runner can load this module directly.
import { buildTagHref } from './url-state.ts';
import type { Install, Interface, Project, Taxonomy, TaxonomyNode } from './types';

/** Persian labels for interfaces (interfaces have no standalone taxonomy group). */
export const interfaceLabels: Record<Interface, string> = {
  cli: 'CLI',
  tui: 'TUI',
  gui: 'GUI',
  web: 'وب',
  library: 'کتابخانه',
};

export interface PrimaryBadge {
  text: string;
  help: boolean;
}

/**
 * Cards and the detail hero show at most one calm badge. Priority: needs
 * support, then the Iranian link, then Persian support. Unknown values never
 * become badges.
 */
export function pickPrimaryBadge(
  project: Project,
  iranLinkLabels: Record<string, string>,
  persianSupportLabels: Record<string, string>,
): PrimaryBadge | null {
  if (project.needs_support) {
    return { text: 'نیاز به حمایت', help: true };
  }

  if (project.iran_link === 'iranian_made') {
    return { text: iranLinkLabels.iranian_made ?? 'ساخته‌شده در ایران', help: false };
  }

  if (project.iran_link === 'serves_iranians') {
    return { text: iranLinkLabels.serves_iranians ?? 'برای کاربران ایرانی', help: false };
  }

  if (project.iran_link === 'iranian_contributors') {
    return {
      text: iranLinkLabels.iranian_contributors ?? 'مشارکت‌کنندگان ایرانی',
      help: false,
    };
  }

  if (project.persian_support === 'full') {
    return { text: 'فارسی کامل', help: false };
  }

  if (project.persian_support === 'partial') {
    return { text: persianSupportLabels.partial ?? 'فارسی نسبی', help: false };
  }

  return null;
}

/**
 * Info rows hide only unknown or empty values. Known negative values such as
 * works_in_iran "no" and persian_support "none" stay visible as useful warnings.
 */
export function hasKnownInfoValue(value: string | null | undefined): boolean {
  const trimmed = value?.trim();
  return Boolean(trimmed) && trimmed !== 'unknown';
}

function collectNodeIds(nodes: TaxonomyNode[], into: Set<string>): void {
  for (const node of nodes) {
    into.add(node.id);
    if (node.children) collectNodeIds(node.children, into);
  }
}

/**
 * BASE_URL-aware link to the catalog filtered by one taxonomy node. Returns
 * null when the group/node does not exist, so callers render a plain chip
 * instead of linking to a filter the explorer would silently ignore.
 */
export function resolveTagHref(
  taxonomy: Taxonomy,
  groupId: string,
  nodeId: string,
  base?: string,
): string | null {
  const group = taxonomy.groups.find((candidate) => candidate.id === groupId);
  if (!group) return null;

  const ids = new Set<string>();
  collectNodeIds(group.nodes, ids);
  if (!ids.has(nodeId)) return null;

  return buildTagHref(group.param, nodeId, base);
}


/**
 * GitHub primary language for the header chip. Font projects hide the chip
 * because their repository language (TypeScript tooling) is not what users
 * install or use.
 */
export function projectLanguage(project: Project): string | null {
  if (project.topics.includes('fonts')) return null;
  const language = project.stats?.language?.trim();
  return language || null;
}

/** Primary install first, then secondary commands in their authored order. */
export function orderInstalls(installs: readonly Install[]): Install[] {
  return [...installs].sort((a, b) => Number(b.primary) - Number(a.primary));
}

export interface RelatedProject {
  project: Project;
  score: number;
}

/**
 * Deterministic related projects: shared topics weigh most, then shared
 * alternatives, then a known shared iran_link. Ties break by name/slug.
 */
export function getRelatedProjects(
  projects: readonly Project[],
  current: Project,
  limit = 4,
): Project[] {
  const scored: RelatedProject[] = [];

  for (const candidate of projects) {
    if (candidate.slug === current.slug) continue;

    const sharedTopics = current.topics.filter((topic) =>
      candidate.topics.includes(topic),
    ).length;
    const sharedAlternatives = current.alternative_to.filter((alt) =>
      candidate.alternative_to.includes(alt),
    ).length;
    const sameIranLink =
      current.iran_link !== 'unknown' && candidate.iran_link === current.iran_link ? 1 : 0;

    const score = sharedTopics * 3 + sharedAlternatives * 2 + sameIranLink;
    if (score > 0) scored.push({ project: candidate, score });
  }

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      a.project.name.localeCompare(b.project.name, 'fa') ||
      a.project.slug.localeCompare(b.project.slug),
  );

  return scored.slice(0, Math.max(0, limit)).map((entry) => entry.project);
}

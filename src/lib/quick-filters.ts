// "Main five" quick filters for the compact sidebar. They are defined here as
// a small typed config derived from existing catalog data, so they can later
// be swapped for curated collections without touching the sidebar shell.
// Dependency-free so it can be tested with Node's native test runner.

export interface QuickFilterProject {
  needs_support: boolean;
  iran_link: string;
  persian_support: string;
  stats?: { pushed_at: string | null } | null;
}

export type QuickFilterId =
  | 'all'
  | 'recent'
  | 'needs-support'
  | 'iranian-made'
  | 'full-persian';

export type ActiveQuickFilterId = Exclude<QuickFilterId, 'all'>;

export interface QuickFilterDef {
  id: QuickFilterId;
  label: string;
  /** `all` resets the quick filters, `recent` uses stats dates, `match` checks one field. */
  kind: 'all' | 'recent' | 'match';
  field?: 'needs_support' | 'iran_link' | 'persian_support';
  value?: string | boolean;
  /** Window for the `recent` filter, in days. */
  days?: number;
}

export const RECENT_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

export const QUICK_FILTERS: readonly QuickFilterDef[] = [
  { id: 'all', label: 'همه پروژه‌ها', kind: 'all' },
  { id: 'recent', label: 'تازه آپدیت‌شده', kind: 'recent', days: RECENT_DAYS },
  {
    id: 'needs-support',
    label: 'نیاز به حمایت',
    kind: 'match',
    field: 'needs_support',
    value: true,
  },
  {
    id: 'iranian-made',
    label: 'ایرانی‌ساخت',
    kind: 'match',
    field: 'iran_link',
    value: 'iranian_made',
  },
  {
    id: 'full-persian',
    label: 'پشتیبانی کامل فارسی',
    kind: 'match',
    field: 'persian_support',
    value: 'full',
  },
];

export function quickFilterById(id: string): QuickFilterDef | undefined {
  return QUICK_FILTERS.find((filter) => filter.id === id);
}

/**
 * True when the project satisfies a quick filter. `now` is injectable so tests
 * and builds are deterministic; unknown stats never count as recently updated.
 */
export function projectMatchesQuickFilter(
  project: QuickFilterProject,
  def: QuickFilterDef,
  now: number = Date.now(),
): boolean {
  if (def.kind === 'all') return true;

  if (def.kind === 'recent') {
    const pushedAt = project.stats?.pushed_at;
    if (!pushedAt) return false;
    const time = new Date(pushedAt).getTime();
    if (Number.isNaN(time)) return false;
    return now - time <= (def.days ?? RECENT_DAYS) * DAY_MS;
  }

  if (def.field === 'needs_support') return project.needs_support === true;
  if (def.field === 'iran_link') return project.iran_link === def.value;
  if (def.field === 'persian_support') return project.persian_support === def.value;
  return true;
}

/** Active quick filters are ANDed together; `all` is ignored here. */
export function applyQuickFilters<T extends QuickFilterProject>(
  projects: T[],
  activeIds: readonly string[],
  now: number = Date.now(),
): T[] {
  const defs = activeIds
    .map((id) => quickFilterById(id))
    .filter((def): def is QuickFilterDef => def !== undefined && def.kind !== 'all');

  if (defs.length === 0) return projects;

  return projects.filter((project) =>
    defs.every((def) => projectMatchesQuickFilter(project, def, now)),
  );
}

/**
 * Counts for the quick filter rows. `projects` is the base set (search +
 * facet-filtered). Each count includes the other active quick filters but not
 * its own row, mirroring the facet count rule.
 */
export function computeQuickFilterCounts<T extends QuickFilterProject>(
  projects: T[],
  activeIds: readonly string[],
  now: number = Date.now(),
): Record<QuickFilterId, number> {
  const active = activeIds.filter((id) => id !== 'all');
  const counts = { all: projects.length } as Record<QuickFilterId, number>;

  for (const def of QUICK_FILTERS) {
    if (def.kind === 'all') continue;
    const others = active.filter((id) => id !== def.id);
    const base = applyQuickFilters(projects, others, now);
    counts[def.id] = base.filter((project) =>
      projectMatchesQuickFilter(project, def, now),
    ).length;
  }

  return counts;
}

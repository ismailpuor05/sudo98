import test from 'node:test';
import assert from 'node:assert/strict';
import {
  QUICK_FILTERS,
  RECENT_DAYS,
  applyQuickFilters,
  computeQuickFilterCounts,
  projectMatchesQuickFilter,
  quickFilterById,
} from '../src/lib/quick-filters.ts';

const NOW = Date.UTC(2026, 11, 20, 12, 0, 0);
const DAY = 24 * 60 * 60 * 1000;
const iso = (ms: number) => new Date(ms).toISOString();

function makeProject(overrides: Record<string, unknown> = {}) {
  return {
    needs_support: false,
    iran_link: 'general',
    persian_support: 'none',
    stats: null as { pushed_at: string | null } | null,
    ...overrides,
  };
}

const projects = [
  // recent, needs support, Iranian-made, full Persian
  makeProject({
    needs_support: true,
    iran_link: 'iranian_made',
    persian_support: 'full',
    stats: { pushed_at: iso(NOW - 2 * DAY) },
  }),
  // recent only
  makeProject({ stats: { pushed_at: iso(NOW - 10 * DAY) } }),
  // old, needs support, Iranian-made
  makeProject({
    needs_support: true,
    iran_link: 'iranian_made',
    persian_support: 'partial',
    stats: { pushed_at: iso(NOW - 40 * DAY) },
  }),
  // unknown stats, full Persian, Iranian contributors
  makeProject({
    iran_link: 'iranian_contributors',
    persian_support: 'full',
    stats: null,
  }),
];

test('quick filter definitions: the agreed main five in order', () => {
  assert.deepEqual(
    QUICK_FILTERS.map((filter) => filter.id),
    ['all', 'recent', 'needs-support', 'iranian-made', 'full-persian'],
  );
  assert.deepEqual(
    QUICK_FILTERS.map((filter) => filter.label),
    ['همه پروژه‌ها', 'تازه آپدیت‌شده', 'نیاز به حمایت', 'ایرانی‌ساخت', 'پشتیبانی کامل فارسی'],
  );
  assert.equal(quickFilterById('recent')?.days, RECENT_DAYS);
  assert.equal(RECENT_DAYS, 14);
  assert.equal(quickFilterById('missing'), undefined);
});

test('recent filter uses stats dates and a 14-day window', () => {
  const recent = quickFilterById('recent')!;
  const at = (pushed_at: string | null) => makeProject({ stats: { pushed_at } });

  assert.equal(projectMatchesQuickFilter(at(iso(NOW - 13 * DAY)), recent, NOW), true);
  assert.equal(projectMatchesQuickFilter(at(iso(NOW - 14 * DAY)), recent, NOW), true);
  assert.equal(projectMatchesQuickFilter(at(iso(NOW - 14 * DAY - 1)), recent, NOW), false);
  assert.equal(projectMatchesQuickFilter(at(null), recent, NOW), false);
  assert.equal(projectMatchesQuickFilter(makeProject({ stats: null }), recent, NOW), false);
  assert.equal(projectMatchesQuickFilter(at('not-a-date'), recent, NOW), false);
});

test('match filters check needs_support, iran_link and persian_support', () => {
  const needs = quickFilterById('needs-support')!;
  const iranian = quickFilterById('iranian-made')!;
  const full = quickFilterById('full-persian')!;

  assert.equal(projectMatchesQuickFilter(makeProject({ needs_support: true }), needs, NOW), true);
  assert.equal(projectMatchesQuickFilter(makeProject({ needs_support: false }), needs, NOW), false);

  assert.equal(
    projectMatchesQuickFilter(makeProject({ iran_link: 'iranian_made' }), iranian, NOW),
    true,
  );
  assert.equal(
    projectMatchesQuickFilter(makeProject({ iran_link: 'iranian_contributors' }), iranian, NOW),
    false,
  );

  assert.equal(
    projectMatchesQuickFilter(makeProject({ persian_support: 'full' }), full, NOW),
    true,
  );
  assert.equal(
    projectMatchesQuickFilter(makeProject({ persian_support: 'partial' }), full, NOW),
    false,
  );
});

test('applyQuickFilters ANDs active filters and ignores all', () => {
  assert.equal(applyQuickFilters(projects, [], NOW).length, 4);
  assert.equal(applyQuickFilters(projects, ['all'], NOW).length, 4);
  assert.equal(applyQuickFilters(projects, ['recent'], NOW).length, 2);
  assert.equal(applyQuickFilters(projects, ['recent', 'needs-support'], NOW).length, 1);
  assert.equal(applyQuickFilters(projects, ['recent', 'full-persian'], NOW).length, 1);
  assert.equal(applyQuickFilters(projects, ['recent', 'iranian-made'], NOW).length, 1);
  assert.equal(applyQuickFilters(projects, ['recent', 'needs-support', 'full-persian'], NOW).length, 1);
  assert.equal(
    applyQuickFilters(projects, ['recent', 'full-persian', 'iranian-made', 'needs-support'], NOW)
      .length,
    1,
  );
});

test('quick filter counts include other active quick filters but not their own row', () => {
  const baseline = computeQuickFilterCounts(projects, [], NOW);
  assert.deepEqual(baseline, {
    all: 4,
    recent: 2,
    'needs-support': 2,
    'iranian-made': 2,
    'full-persian': 2,
  });

  const withNeeds = computeQuickFilterCounts(projects, ['needs-support'], NOW);
  assert.equal(withNeeds.all, 4);
  assert.equal(withNeeds.recent, 1, 'recent count narrows by needs-support');
  assert.equal(withNeeds['needs-support'], 2, 'own row ignores its own selection');
  assert.equal(withNeeds['iranian-made'], 2);
  assert.equal(withNeeds['full-persian'], 1);

  const withBoth = computeQuickFilterCounts(projects, ['recent', 'needs-support'], NOW);
  assert.equal(withBoth.recent, 1, 'own row still respects the other active filter');
  assert.equal(withBoth['needs-support'], 1);
  assert.equal(withBoth['iranian-made'], 1);
  assert.equal(withBoth['full-persian'], 1);
});

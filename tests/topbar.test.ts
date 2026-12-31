import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tagVisualKey } from '../src/lib/tag-presentation.ts';

function src(path: string): string {
  return readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
}

test('active filter chips use matching filter glyphs and hide clear-all below two filters', () => {
  const filters = src('components/explorer/ActiveFilters.tsx');
  const tagVisual = src('components/TagVisual.tsx');

  assert.equal(tagVisualKey('platform', 'android'), 'badge:android');
  assert.ok(filters.includes('<TagVisual'));
  assert.ok(filters.includes('compact'));
  assert.ok(filters.includes('chips.length >= 2'));
  assert.ok(filters.includes('پاک کردن همه'));
  assert.ok(filters.includes('حذف فیلتر'));
  assert.ok(!filters.includes('overflow-x-auto'));
  assert.ok(!filters.includes('filter-rail'));
  assert.ok(tagVisual.includes('compact?: boolean'));
  assert.ok(tagVisual.includes("compact ? 'h-4 w-4' : 'h-6 w-6'"));
});

test('catalog topbar is merged, sticky, wrapping and keeps right-side controls', () => {
  const topbar = src('components/explorer/Topbar.tsx');
  const explorer = src('components/explorer/Explorer.tsx');

  assert.ok(topbar.includes('sticky top-0'));
  assert.ok(topbar.includes('flex-wrap'));
  assert.ok(topbar.includes('{title}'));
  assert.ok(topbar.includes('resultCount'));
  assert.ok(topbar.includes('ActiveFilters'));
  assert.ok(topbar.includes('SortKey'));
  assert.ok(topbar.includes('title="پروژه تصادفی"'));
  assert.ok(topbar.includes('aria-label="پروژه تصادفی"'));
  assert.ok(topbar.includes('me-auto flex min-h-9 min-w-0 max-w-full flex-wrap'));
  assert.ok(topbar.includes('h-8 w-auto min-w-0 max-w-full'));
  assert.ok(!topbar.includes('shrink-0 items-center justify-start'));
  assert.ok(!topbar.includes('border-t border-border px-4'));
  assert.ok(explorer.includes("title={activeCollection?.title ?? 'همه پروژه‌ها'}"));
  assert.ok(explorer.includes('resultCount={filtered.length}'));
  assert.ok(!explorer.includes('fixed bottom-4 start-4'));
});

test('search dialog wires the developers tab to recents, search and developer selection', () => {
  const palette = src('components/explorer/CommandPalette.tsx');

  assert.ok(palette.includes('isDeveloperTab'));
  assert.ok(palette.includes('resolvePaletteDevelopers'));
  assert.ok(palette.includes('usingRecentDevelopers'));
  assert.ok(palette.includes('renderDeveloperTabRow'));
  assert.ok(palette.includes("onSelectTag('developer', developer.name)"));
  assert.ok(palette.includes('visibleDevelopers.length'));
  assert.ok(palette.includes('visibleDevelopers[activeResult]'));
  assert.ok(palette.includes('!isTopicTag(tag) && !isDeveloperTag(tag)'));
});

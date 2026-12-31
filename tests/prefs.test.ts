import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SIDEBAR_WIDTH_DEFAULT,
  SIDEBAR_WIDTH_MAX,
  SIDEBAR_WIDTH_MIN,
  SORT_STORAGE_KEY,
  clampSidebarWidth,
  parseSidebarWidth,
  readStoredSort,
  saveStoredSort,
} from '../src/lib/prefs.ts';
import {
  addPinnedTag,
  parsePinnedTags,
  partitionPinnedTags,
  removeTagEverywhere,
  togglePinnedTag,
} from '../src/lib/pinned-tags.ts';
import type { RecentTag } from '../src/lib/recent-tags.ts';

test('clampSidebarWidth clamps to 234..500 and defaults invalid values to 256', () => {
  assert.equal(clampSidebarWidth(200), SIDEBAR_WIDTH_MIN);
  assert.equal(clampSidebarWidth(233), 234);
  assert.equal(clampSidebarWidth(234), 234);
  assert.equal(clampSidebarWidth(333), 333);
  assert.equal(clampSidebarWidth(500), 500);
  assert.equal(clampSidebarWidth(900), SIDEBAR_WIDTH_MAX);
  assert.equal(clampSidebarWidth(Number.NaN), SIDEBAR_WIDTH_DEFAULT);
  assert.equal(clampSidebarWidth(Number.POSITIVE_INFINITY), SIDEBAR_WIDTH_DEFAULT);
  assert.equal(clampSidebarWidth(Number.NEGATIVE_INFINITY), SIDEBAR_WIDTH_DEFAULT);
});

test('parseSidebarWidth handles empty, malformed and out-of-range stored strings', () => {
  assert.equal(parseSidebarWidth(null), 256);
  assert.equal(parseSidebarWidth(''), 256);
  assert.equal(parseSidebarWidth('   '), 256);
  assert.equal(parseSidebarWidth('not-a-number'), 256);
  assert.equal(parseSidebarWidth('NaN'), 256);
  assert.equal(parseSidebarWidth('180'), 234);
  assert.equal(parseSidebarWidth('640'), 500);
  assert.equal(parseSidebarWidth('320'), 320);
});

test('stored sort accepts added and rejects unknown values', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
    },
  });

  try {
    saveStoredSort('added');
    assert.equal(readStoredSort(), 'added');
    store.set(SORT_STORAGE_KEY, 'bogus');
    assert.equal(readStoredSort(), null);
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete (globalThis as { localStorage?: unknown }).localStorage;
  }
});

const tag = (groupId: string, nodeId: string): RecentTag => ({ groupId, nodeId });
const keys = (items: readonly RecentTag[]): string[] =>
  items.map((item) => `${item.groupId}:${item.nodeId}`);

test('pin/unpin moves a tag between pinned and recents without duplication', () => {
  const font = tag('topics', 'font');
  const cli = tag('interfaces', 'cli');
  const linux = tag('platforms', 'linux');
  const recents = [font, cli, linux];

  let pinned: RecentTag[] = [];
  pinned = togglePinnedTag(pinned, cli);
  assert.deepEqual(keys(pinned), ['interfaces:cli']);

  // The same tag cannot be added to pinned twice.
  pinned = addPinnedTag(pinned, cli);
  assert.deepEqual(keys(pinned), ['interfaces:cli']);

  let split = partitionPinnedTags(pinned, recents);
  assert.deepEqual(keys(split.pinned), ['interfaces:cli']);
  assert.deepEqual(keys(split.recents), ['topics:font', 'platforms:linux']);

  // Unpinning restores the tag to recents (still backed by recent history).
  pinned = togglePinnedTag(pinned, cli);
  split = partitionPinnedTags(pinned, recents);
  assert.deepEqual(keys(split.pinned), []);
  assert.deepEqual(keys(split.recents), ['topics:font', 'interfaces:cli', 'platforms:linux']);

  // Pinning a tag and deleting it removes it from both lists.
  pinned = togglePinnedTag(pinned, font);
  const removed = removeTagEverywhere(pinned, recents, 'topics', 'font');
  assert.deepEqual(keys(removed.pinned), []);
  assert.deepEqual(keys(removed.recents), ['interfaces:cli', 'platforms:linux']);
});

test('parsePinnedTags drops malformed and duplicate entries', () => {
  assert.deepEqual(parsePinnedTags(null), []);
  assert.deepEqual(parsePinnedTags('not-json'), []);
  assert.deepEqual(parsePinnedTags('{"a":1}'), []);
  assert.deepEqual(
    parsePinnedTags(
      JSON.stringify([
        { groupId: 'topics', nodeId: 'font' },
        { groupId: 'topics', nodeId: 'font' },
        { groupId: 'topics' },
        'bad',
      ]),
    ),
    [{ groupId: 'topics', nodeId: 'font' }],
  );
});

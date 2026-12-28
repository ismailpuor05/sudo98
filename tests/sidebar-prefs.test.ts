import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SIDEBAR_HIDDEN_STORAGE_KEY,
  collectionSidebarItemId,
  isSidebarItemVisible,
  loadHiddenSidebarItems,
  parseHiddenSidebarItems,
  resetHiddenSidebarItems,
  saveHiddenSidebarItems,
  setSidebarItemVisible,
} from '../src/lib/sidebar-prefs.ts';

class MemoryStorage {
  private values = new Map<string, string>();
  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
  removeItem(key: string): void {
    this.values.delete(key);
  }
}

test('parseHiddenSidebarItems validates, trims and dedupes malformed storage', () => {
  assert.deepEqual(parseHiddenSidebarItems(null), []);
  assert.deepEqual(parseHiddenSidebarItems(''), []);
  assert.deepEqual(parseHiddenSidebarItems('not-json'), []);
  assert.deepEqual(parseHiddenSidebarItems('{"a":1}'), []);
  assert.deepEqual(
    parseHiddenSidebarItems(
      JSON.stringify(['hot', ' hot ', '', 42, null, 'collection:games', 'hot']),
    ),
    ['hot', 'collection:games'],
  );
});

test('new optional items default to visible and can be toggled independently', () => {
  const fresh = parseHiddenSidebarItems(null);
  assert.equal(isSidebarItemVisible(fresh, 'persian'), true);
  assert.equal(isSidebarItemVisible(fresh, collectionSidebarItemId('future')), true);

  const hiddenHot = setSidebarItemVisible(fresh, 'hot', false);
  assert.equal(isSidebarItemVisible(hiddenHot, 'hot'), false);
  assert.equal(isSidebarItemVisible(hiddenHot, 'persian'), true);

  const hiddenGame = setSidebarItemVisible(hiddenHot, collectionSidebarItemId('games'), false);
  assert.equal(isSidebarItemVisible(hiddenGame, collectionSidebarItemId('games')), false);
  assert.equal(isSidebarItemVisible(hiddenGame, 'hot'), false);

  const shownAgain = setSidebarItemVisible(hiddenGame, 'hot', true);
  assert.deepEqual(shownAgain, [collectionSidebarItemId('games')]);
});

test('hidden sidebar items persist, reload and reset safely', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: new MemoryStorage(),
    });

    assert.deepEqual(loadHiddenSidebarItems(), []);
    saveHiddenSidebarItems(['hot', 'collection:games']);
    assert.equal(
      localStorage.getItem(SIDEBAR_HIDDEN_STORAGE_KEY),
      JSON.stringify(['hot', 'collection:games']),
    );
    assert.deepEqual(loadHiddenSidebarItems(), ['hot', 'collection:games']);

    resetHiddenSidebarItems();
    assert.equal(localStorage.getItem(SIDEBAR_HIDDEN_STORAGE_KEY), null);
    assert.deepEqual(loadHiddenSidebarItems(), []);

    // Blocked storage never throws.
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem() {
          throw new Error('blocked');
        },
        setItem() {
          throw new Error('blocked');
        },
        removeItem() {
          throw new Error('blocked');
        },
      },
    });
    assert.deepEqual(loadHiddenSidebarItems(), []);
    // Calling these against throwing storage must not propagate errors.
    saveHiddenSidebarItems(['hot']);
    resetHiddenSidebarItems();
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete (globalThis as { localStorage?: unknown }).localStorage;
  }
});

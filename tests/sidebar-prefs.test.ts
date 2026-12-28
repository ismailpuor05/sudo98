import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SIDEBAR_HIDDEN_STORAGE_KEY,
  SIDEBAR_ORDER_STORAGE_KEY,
  collectionSidebarItemId,
  isSidebarItemVisible,
  loadHiddenSidebarItems,
  loadSidebarOrder,
  moveSidebarItem,
  moveSidebarItemByOffset,
  normalizeSidebarOrder,
  parseHiddenSidebarItems,
  parseSidebarOrder,
  resetHiddenSidebarItems,
  resetSidebarOrder,
  saveHiddenSidebarItems,
  saveSidebarOrder,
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

test('every sidebar item defaults visible, can be hidden independently and toggled back', () => {
  const fresh = parseHiddenSidebarItems(null);
  assert.equal(isSidebarItemVisible(fresh, 'search'), true);
  assert.equal(isSidebarItemVisible(fresh, 'persian'), true);
  assert.equal(isSidebarItemVisible(fresh, collectionSidebarItemId('future')), true);

  const hiddenSearch = setSidebarItemVisible(fresh, 'search', false);
  assert.equal(isSidebarItemVisible(hiddenSearch, 'search'), false);
  assert.equal(isSidebarItemVisible(hiddenSearch, 'persian'), true);

  const hiddenHot = setSidebarItemVisible(hiddenSearch, 'hot', false);
  assert.equal(isSidebarItemVisible(hiddenHot, 'hot'), false);
  assert.equal(isSidebarItemVisible(hiddenHot, 'search'), false);
  assert.equal(isSidebarItemVisible(hiddenHot, 'persian'), true);

  const hiddenGame = setSidebarItemVisible(hiddenHot, collectionSidebarItemId('games'), false);
  assert.equal(isSidebarItemVisible(hiddenGame, collectionSidebarItemId('games')), false);
  assert.equal(isSidebarItemVisible(hiddenGame, 'hot'), false);

  const shownAgain = setSidebarItemVisible(hiddenGame, 'search', true);
  assert.deepEqual(shownAgain, ['hot', collectionSidebarItemId('games')]);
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

test('parseSidebarOrder validates storage lists', () => {
  assert.deepEqual(parseSidebarOrder(null), []);
  assert.deepEqual(parseSidebarOrder('not-json'), []);
  assert.deepEqual(parseSidebarOrder('{"a":1}'), []);
  assert.deepEqual(
    parseSidebarOrder(JSON.stringify(['hot', 'hot', 7, '', 'search'])),
    ['hot', 'search'],
  );
});

test('legacy sidebar prefs with removed preset ids load without errors', () => {
  const expected = ['search', 'submit', 'all', collectionSidebarItemId('games')];
  assert.deepEqual(
    normalizeSidebarOrder(
      ['persian', 'hot', 'all', 'support', 'search', 'submit', collectionSidebarItemId('games')],
      expected,
    ),
    ['all', 'search', 'submit', collectionSidebarItemId('games')],
  );
  assert.deepEqual(
    parseHiddenSidebarItems(JSON.stringify(['persian', 'hot', 'support'])),
    ['persian', 'hot', 'support'],
  );
});

test('normalizeSidebarOrder preserves stored order, drops unknown ids and appends new items', () => {
  assert.deepEqual(
    normalizeSidebarOrder(
      ['collection:games', 'ghost', 'hot', 'collection:games'],
      ['search', 'submit', 'all', 'hot', collectionSidebarItemId('games')],
    ),
    [collectionSidebarItemId('games'), 'hot', 'search', 'submit', 'all'],
  );
  // Primary rows are movable, so stored orders keep them wherever saved.
  assert.deepEqual(
    normalizeSidebarOrder(
      ['hot', 'all', 'collection:games', 'search', 'persian', 'submit'],
      ['search', 'submit', 'all', 'persian', 'hot', collectionSidebarItemId('games')],
    ),
    ['hot', 'all', collectionSidebarItemId('games'), 'search', 'persian', 'submit'],
  );
  // New optional/collection items still append in default order.
  assert.deepEqual(
    normalizeSidebarOrder(
      ['hot', 'all', 'persian'],
      ['search', 'submit', 'all', 'persian', 'hot', 'support', collectionSidebarItemId('new')],
    ),
    ['hot', 'all', 'persian', 'search', 'submit', 'support', collectionSidebarItemId('new')],
  );
  assert.deepEqual(normalizeSidebarOrder([], ['a', 'b']), ['a', 'b']);
});

test('moveSidebarItem reorders any row within bounds and supports keyboard offsets', () => {
  const order = ['search', 'submit', 'all', 'hot', 'persian'];
  assert.deepEqual(
    moveSidebarItem(order, 'persian', 0),
    ['persian', 'search', 'submit', 'all', 'hot'],
  );
  assert.deepEqual(
    moveSidebarItem(order, 'search', 99),
    ['submit', 'all', 'hot', 'persian', 'search'],
  );
  assert.deepEqual(
    moveSidebarItem(order, 'hot', 1),
    ['search', 'hot', 'submit', 'all', 'persian'],
  );
  assert.deepEqual(moveSidebarItem(order, 'missing', 0), order);
  assert.deepEqual(
    moveSidebarItemByOffset(order, 'persian', -1),
    ['search', 'submit', 'all', 'persian', 'hot'],
  );
  assert.deepEqual(
    moveSidebarItemByOffset(order, 'submit', -1),
    ['submit', 'search', 'all', 'hot', 'persian'],
  );
  assert.deepEqual(
    moveSidebarItemByOffset(order, 'submit', 1),
    ['search', 'all', 'submit', 'hot', 'persian'],
  );
});

test('primary rows can be hidden and order persists independently of visibility', () => {
  const hidden = setSidebarItemVisible([], 'search', false);
  assert.deepEqual(hidden, ['search']);
  assert.equal(isSidebarItemVisible(hidden, 'search'), false);

  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: new MemoryStorage(),
    });

    const expected = ['search', 'submit', 'all', 'hot', 'persian'];
    assert.deepEqual(loadSidebarOrder(expected), expected);
    // Legacy saved orders load with every row in its stored position.
    localStorage.setItem(
      SIDEBAR_ORDER_STORAGE_KEY,
      JSON.stringify(['persian', 'all', 'hot', 'search', 'submit']),
    );
    assert.deepEqual(
      loadSidebarOrder(expected),
      ['persian', 'all', 'hot', 'search', 'submit'],
    );
    const reordered = ['persian', 'all', 'hot', 'search', 'submit'];
    saveSidebarOrder(reordered);
    assert.deepEqual(
      JSON.parse(localStorage.getItem(SIDEBAR_ORDER_STORAGE_KEY) ?? '[]'),
      reordered,
    );
    assert.deepEqual(loadSidebarOrder(expected), reordered);
    saveHiddenSidebarItems(['hot']);
    assert.deepEqual(loadHiddenSidebarItems(), ['hot']);
    assert.deepEqual(loadSidebarOrder(expected), reordered);

    resetSidebarOrder();
    assert.equal(localStorage.getItem(SIDEBAR_ORDER_STORAGE_KEY), null);
    assert.deepEqual(loadSidebarOrder(expected), expected);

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
    assert.deepEqual(loadSidebarOrder(expected), expected);
    saveSidebarOrder(reordered);
    resetSidebarOrder();
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete (globalThis as { localStorage?: unknown }).localStorage;
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SIDEBAR_OPTIONAL_ITEMS,
  SIDEBAR_REQUIRED_ITEMS,
  buildSidebarItems,
  collectionSidebarItemId,
  isRequiredSidebarItem,
} from '../src/lib/sidebar-items.ts';

test('built-in primary rows lead the default registry without being special-cased', () => {
  assert.deepEqual(
    SIDEBAR_REQUIRED_ITEMS.map((item) => item.id),
    ['search', 'submit', 'all'],
  );
  for (const item of SIDEBAR_REQUIRED_ITEMS) {
    assert.equal(isRequiredSidebarItem(item.id), true);
  }
  for (const item of SIDEBAR_OPTIONAL_ITEMS) {
    assert.equal(isRequiredSidebarItem(item.id), false);
  }
  const items = buildSidebarItems([], []);
  assert.deepEqual(
    items.map((item) => item.id).slice(0, 3),
    ['search', 'submit', 'all'],
  );
  assert.equal(items.length, SIDEBAR_REQUIRED_ITEMS.length + SIDEBAR_OPTIONAL_ITEMS.length);
  for (const removedId of ['persian', 'hot', 'support']) {
    assert.equal(items.some((item) => item.id === removedId), false);
  }
});

test('registry includes every collection and marks empty ones without dropping them', () => {
  const items = buildSidebarItems(
    [
      { id: 'penguins', title: 'دنیای پنگوئن‌ها', icon: 'Terminal' },
      { id: 'games', title: 'بازی', icon: 'Gamepad2' },
    ],
    ['penguins'],
  );
  const ids = items.map((item) => item.id);
  assert.equal(ids.includes('search'), true);
  assert.equal(ids.includes(collectionSidebarItemId('penguins')), true);
  assert.equal(ids.includes(collectionSidebarItemId('games')), true);

  const penguins = items.find((item) => item.id === collectionSidebarItemId('penguins'));
  const games = items.find((item) => item.id === collectionSidebarItemId('games'));
  assert.equal(penguins?.empty, false);
  assert.equal(games?.empty, true);
  assert.equal(games?.label, 'بازی');
  assert.equal(games?.kind, 'collection');
});

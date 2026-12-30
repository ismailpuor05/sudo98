import test from 'node:test';
import assert from 'node:assert/strict';
import { PINNED_PROJECTS_KEY } from '../src/lib/pinned-projects.ts';
import { PINNED_TAGS_KEY } from '../src/lib/pinned-tags.ts';
import { clearRecentHistory } from '../src/lib/recent-history.ts';
import { RECENT_PROJECTS_KEY } from '../src/lib/recent-projects.ts';
import { RECENT_TAGS_KEY } from '../src/lib/recent-tags.ts';
import { RECENT_ORDER_KEY } from '../src/lib/sidebar-collections.ts';

test('clearRecentHistory clears only recent storage and preserves pins', () => {
  const pinnedTags = JSON.stringify([{ groupId: 'platform', nodeId: 'linux' }]);
  const pinnedProjects = JSON.stringify(['hazm']);
  const store = new Map<string, string>([
    [PINNED_TAGS_KEY, pinnedTags],
    [PINNED_PROJECTS_KEY, pinnedProjects],
    [RECENT_TAGS_KEY, JSON.stringify([{ groupId: 'tags', nodeId: 'cli' }])],
    [RECENT_PROJECTS_KEY, JSON.stringify(['vazirmatn'])],
    [RECENT_ORDER_KEY, JSON.stringify([{ kind: 'project', slug: 'vazirmatn' }])],
  ]);
  const fakeStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  };

  Object.defineProperty(globalThis, 'localStorage', {
    value: fakeStorage,
    configurable: true,
  });

  try {
    clearRecentHistory();
    assert.equal(store.get(PINNED_TAGS_KEY), pinnedTags);
    assert.equal(store.get(PINNED_PROJECTS_KEY), pinnedProjects);
    assert.equal(store.get(RECENT_TAGS_KEY), '[]');
    assert.equal(store.get(RECENT_PROJECTS_KEY), '[]');
    assert.equal(store.get(RECENT_ORDER_KEY), '[]');
  } finally {
    Reflect.deleteProperty(globalThis, 'localStorage');
  }
});

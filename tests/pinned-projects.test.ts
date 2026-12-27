import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addPinnedProject,
  parsePinnedProjects,
  partitionPinnedProjects,
  removePinnedProject,
  togglePinnedProject,
} from '../src/lib/pinned-projects.ts';

test('togglePinnedProject pins to the front, dedupes and unpins', () => {
  let list: string[] = [];
  list = togglePinnedProject(list, 'hazm');
  assert.deepEqual(list, ['hazm']);

  list = togglePinnedProject(list, 'vazirmatn');
  assert.deepEqual(list, ['vazirmatn', 'hazm']);

  assert.deepEqual(addPinnedProject(list, 'hazm'), ['hazm', 'vazirmatn']);
  assert.deepEqual(togglePinnedProject(list, 'hazm'), ['vazirmatn']);
  assert.deepEqual(removePinnedProject(list, 'vazirmatn'), ['hazm']);
  assert.deepEqual(togglePinnedProject(list, '  '), list);
});

test('partitionPinnedProjects hides pinned projects from Recents', () => {
  const recents = ['hazm', 'vazirmatn', 'parsivar'];
  const pinned = ['vazirmatn'];

  assert.deepEqual(partitionPinnedProjects(pinned, recents), {
    pinned: ['vazirmatn'],
    recents: ['hazm', 'parsivar'],
  });

  // Unpinning restores the project through the existing recent history.
  assert.deepEqual(partitionPinnedProjects([], recents), {
    pinned: [],
    recents,
  });
});

test('parsePinnedProjects drops malformed and duplicate slugs', () => {
  assert.deepEqual(parsePinnedProjects(null), []);
  assert.deepEqual(parsePinnedProjects('not-json'), []);
  assert.deepEqual(parsePinnedProjects('{"a":1}'), []);
  assert.deepEqual(
    parsePinnedProjects(JSON.stringify(['hazm', 3, ' vazirmatn ', 'hazm', '  ', 'parsivar'])),
    ['hazm', 'vazirmatn', 'parsivar'],
  );
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_RECENT_PROJECTS,
  addRecentProject,
  parseRecentProjects,
  recordRecentProject,
  removeRecentProject,
} from '../src/lib/recent-projects.ts';

test('addRecentProject moves the slug first, dedupes and caps at 5', () => {
  let list: string[] = [];
  for (const slug of ['a', 'b', 'c', 'd', 'e', 'f']) {
    list = addRecentProject(list, slug);
  }
  assert.equal(MAX_RECENT_PROJECTS, 5);
  assert.deepEqual(list, ['f', 'e', 'd', 'c', 'b']);

  assert.deepEqual(addRecentProject(list, 'd'), ['d', 'f', 'e', 'c', 'b']);
  assert.deepEqual(addRecentProject(list, '  '), list);
});

test('parseRecentProjects drops malformed and duplicate entries', () => {
  assert.deepEqual(
    parseRecentProjects(
      JSON.stringify(['a', 3, 'b', 'a', '  ', 'c', 'd', 'e', 'f']),
    ),
    ['a', 'b', 'c', 'd', 'e'],
  );
  assert.deepEqual(parseRecentProjects('not json'), []);
  assert.deepEqual(parseRecentProjects(JSON.stringify({ a: 1 })), []);
});

test('removeRecentProject drops a slug and recordRecentProject still works safely', () => {
  assert.deepEqual(removeRecentProject(['a', 'b', 'c'], 'b'), ['a', 'c']);
  assert.deepEqual(removeRecentProject(['a', 'b'], '  '), ['a', 'b']);
  assert.deepEqual(recordRecentProject('demo'), ['demo']);
});

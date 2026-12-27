import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addRecentOrder,
  mergeRecentCollections,
  parseRecentOrder,
  resolveProjectRefs,
} from '../src/lib/sidebar-collections.ts';

const projects = [
  { slug: 'hazm', name: 'Hazm' },
  { slug: 'vazirmatn', name: 'Vazirmatn' },
  { slug: 'parsivar', name: 'Parsivar' },
];

const tags = [
  { groupId: 'platform', nodeId: 'linux', label: 'لینوکس', count: 4 },
  { groupId: 'topics', nodeId: 'nlp', label: 'پردازش زبان طبیعی', count: 2 },
];

test('resolveProjectRefs drops slugs missing from the current catalog', () => {
  assert.deepEqual(
    resolveProjectRefs(['gone', 'hazm', 'vazirmatn'], projects),
    [
      { slug: 'hazm', name: 'Hazm' },
      { slug: 'vazirmatn', name: 'Vazirmatn' },
    ],
  );
});

test('mergeRecentCollections orders projects and tags together newest-first', () => {
  const order = [
    { kind: 'tag' as const, groupId: 'platform', nodeId: 'linux' },
    { kind: 'project' as const, slug: 'hazm' },
    { kind: 'tag' as const, groupId: 'topics', nodeId: 'nlp' },
  ];

  const merged = mergeRecentCollections(projects.slice(0, 2), tags, order);
  assert.deepEqual(
    merged.map((entry) =>
      entry.kind === 'project'
        ? `project:${entry.project.slug}`
        : `tag:${entry.tag.groupId}:${entry.tag.nodeId}`,
    ),
    ['tag:platform:linux', 'project:hazm', 'tag:topics:nlp', 'project:vazirmatn'],
  );
});

test('legacy entries missing from the order log keep projects then tags', () => {
  const merged = mergeRecentCollections(projects.slice(0, 2), tags, []);
  assert.deepEqual(
    merged.map((entry) =>
      entry.kind === 'project'
        ? `project:${entry.project.slug}`
        : `tag:${entry.tag.groupId}:${entry.tag.nodeId}`,
    ),
    ['project:hazm', 'project:vazirmatn', 'tag:platform:linux', 'tag:topics:nlp'],
  );
});

test('addRecentOrder and parseRecentOrder validate, dedupe and preserve order', () => {
  const order = addRecentOrder([], { kind: 'project', slug: 'hazm' });
  const next = addRecentOrder(order, { kind: 'tag', groupId: 'platform', nodeId: 'linux' });
  assert.deepEqual(next, [
    { kind: 'tag', groupId: 'platform', nodeId: 'linux' },
    { kind: 'project', slug: 'hazm' },
  ]);
  assert.deepEqual(
    addRecentOrder(next, { kind: 'project', slug: 'hazm' }),
    [
      { kind: 'project', slug: 'hazm' },
      { kind: 'tag', groupId: 'platform', nodeId: 'linux' },
    ],
  );

  assert.deepEqual(
    parseRecentOrder(
      JSON.stringify([
        { kind: 'project', slug: 'hazm' },
        { kind: 'project', slug: ' hazm ' },
        { kind: 'tag', groupId: 'platform', nodeId: 'linux' },
        { kind: 'tag', groupId: 'platform' },
        { kind: 'project', slug: '' },
        'bad',
      ]),
    ),
    [
      { kind: 'project', slug: 'hazm' },
      { kind: 'tag', groupId: 'platform', nodeId: 'linux' },
    ],
  );
  assert.deepEqual(parseRecentOrder('not-json'), []);
});

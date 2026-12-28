import test from 'node:test';
import assert from 'node:assert/strict';
import {
  collectionMatchesProject,
  filterProjectsByCollection,
  resolveCollections,
} from '../src/lib/collections.ts';
import type { CollectionDefinition } from '../src/lib/types.ts';

const linuxProject = {
  slug: 'linux-only',
  topics: ['cli'],
  platforms: ['linux'],
};

const gameProject = {
  slug: 'fun-game',
  topics: ['game'],
};

const definitions: CollectionDefinition[] = [
  {
    id: 'linux-tools',
    title: 'دنیای پنگوئن‌ها',
    icon: 'Terminal',
    topics: [],
    projects: [],
  },
  {
    id: 'games',
    title: 'بازی',
    icon: 'Gamepad2',
    topics: ['game'],
    projects: [],
  },
  {
    id: 'mixed',
    title: 'ترکیبی',
    icon: 'Layers',
    topics: ['cli', 'missing-topic'],
    projects: ['fun-game', 'missing-slug'],
  },
];

test('collection membership is the union of explicit topics and slugs', () => {
  const mixed = definitions[2];
  assert.equal(collectionMatchesProject(mixed, linuxProject), true);
  assert.equal(collectionMatchesProject(mixed, gameProject), true);
  assert.equal(collectionMatchesProject({ topics: ['game'], projects: [] }, linuxProject), false);
});

test('resolveCollections never adds Linux projects by platform and hides empty ones', () => {
  const resolved = resolveCollections(definitions, [linuxProject, gameProject]);

  assert.deepEqual(
    resolved.map((collection) => collection.id),
    ['games', 'mixed'],
  );
  assert.deepEqual(resolved[0].projectSlugs, ['fun-game']);
  // Union without duplicates, in catalog order.
  assert.deepEqual(resolved[1].projectSlugs, ['linux-only', 'fun-game']);
});

test('resolveCollections drops unknown topics/slugs and duplicate projects', () => {
  const resolved = resolveCollections(
    [
      {
        id: 'dup',
        title: 'تکراری',
        icon: 'Layers',
        topics: ['cli', 'cli', 'unknown'],
        projects: ['linux-only', 'gone'],
      },
    ],
    [linuxProject],
  );

  assert.equal(resolved.length, 1);
  assert.deepEqual(resolved[0].projectSlugs, ['linux-only']);
});

test('filterProjectsByCollection keeps only selected members; null returns all', () => {
  const projects = [linuxProject, gameProject];
  assert.deepEqual(filterProjectsByCollection(projects, null), projects);
  assert.deepEqual(
    filterProjectsByCollection(projects, { projectSlugs: ['fun-game'] }),
    [gameProject],
  );
});

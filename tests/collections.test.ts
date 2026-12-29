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
  category: 'dev-tools',
  tags: ['cli'],
  platforms: ['linux'],
};

const gameProject = {
  slug: 'fun-game',
  category: 'games',
  tags: ['offline'],
};

const definitions: CollectionDefinition[] = [
  {
    id: 'linux-tools',
    title: 'دنیای پنگوئن‌ها',
    icon: 'Terminal',
    categories: [],
    tags: [],
    projects: [],
  },
  {
    id: 'games',
    title: 'بازی',
    icon: 'Gamepad2',
    categories: ['games'],
    tags: [],
    projects: [],
  },
  {
    id: 'mixed',
    title: 'ترکیبی',
    icon: 'Layers',
    categories: [],
    tags: ['cli', 'missing-tag'],
    projects: ['fun-game', 'missing-slug'],
  },
];

test('collection membership is the union of categories, tags and slugs', () => {
  const mixed = definitions[2];
  assert.equal(collectionMatchesProject(mixed, linuxProject), true);
  assert.equal(collectionMatchesProject(mixed, gameProject), true);
  assert.equal(
    collectionMatchesProject({ categories: [], tags: ['game'], projects: [] }, linuxProject),
    false,
  );
});

test('resolveCollections never adds Linux projects by platform and hides empty ones', () => {
  const resolved = resolveCollections(definitions, [linuxProject, gameProject]);

  assert.deepEqual(
    resolved.map((collection) => collection.id),
    ['games', 'mixed'],
  );
  assert.deepEqual(resolved[0].projectSlugs, ['fun-game']);
  assert.deepEqual(resolved[1].projectSlugs, ['linux-only', 'fun-game']);
});

test('resolveCollections drops unknown tags/slugs and duplicate projects', () => {
  const resolved = resolveCollections(
    [
      {
        id: 'dup',
        title: 'تکراری',
        icon: 'Layers',
        categories: [],
        tags: ['cli', 'cli', 'unknown'],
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

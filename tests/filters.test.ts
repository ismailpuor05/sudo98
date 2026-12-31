import test from 'node:test';
import assert from 'node:assert/strict';
import { sortProjects } from '../src/lib/filters.ts';
import type { Project } from '../src/lib/types.ts';

function makeProject(partial: Partial<Project> & { slug: string }): Project {
  return {
    name: partial.slug,
    summary: '',
    repo: 'https://github.com/example/repo',
    license: 'MIT',
    platforms: ['linux'],
    interfaces: [],
    installs: [],
    category: 'dev-tools',
    tags: [],
    alternative_to: [],
    links: [],
    videos: [],
    long_description: null,
    persian_support: 'unknown',
    works_in_iran: 'unknown',
    iran_link: 'unknown',
    needs_support: false,
    package_managers: [],
    primary_install: null,
    stats: null,
    developer: 'example',
    github_username: 'example',
    added_at: null,
    ...partial,
  };
}

test('sortProjects added sorts newest first, unknown last, name tie-breaker', () => {
  const projects = [
    makeProject({ slug: 'old', name: 'Old', added_at: '2026-12-20T10:00:00Z' }),
    makeProject({ slug: 'new', name: 'New', added_at: '2026-12-29T09:00:00Z' }),
    makeProject({ slug: 'unknown', name: 'Unknown', added_at: null }),
    makeProject({ slug: 'bad-date', name: 'Bad', added_at: 'not-a-date' }),
    makeProject({ slug: 'tie-b', name: 'Beta', added_at: '2026-12-25T00:00:00Z' }),
    makeProject({ slug: 'tie-a', name: 'Alpha', added_at: '2026-12-25T00:00:00Z' }),
  ];

  assert.deepEqual(
    sortProjects(projects, 'added').map((project) => project.slug),
    ['new', 'tie-a', 'tie-b', 'old', 'bad-date', 'unknown'],
  );
  assert.deepEqual(
    projects.map((project) => project.slug),
    ['old', 'new', 'unknown', 'bad-date', 'tie-b', 'tie-a'],
  );
});

test('sortProjects unknown dates and stats stay last for other sorts', () => {
  const projects = [
    makeProject({
      slug: 'old-push',
      name: 'Old Push',
      stats: {
        repo: 'example/old-push',
        stars: 5,
        language: null,
        latest_version: null,
        released_at: null,
        pushed_at: '2026-12-20T00:00:00Z',
        archived: false,
        fetched_at: '2026-12-20T00:00:00Z',
      },
    }),
    makeProject({
      slug: 'new-push',
      name: 'New Push',
      stats: {
        repo: 'example/new-push',
        stars: 2,
        language: null,
        latest_version: null,
        released_at: null,
        pushed_at: '2026-12-29T00:00:00Z',
        archived: false,
        fetched_at: '2026-12-29T00:00:00Z',
      },
    }),
    makeProject({ slug: 'unknown', name: 'Unknown' }),
  ];

  assert.deepEqual(
    sortProjects(projects, 'updated').map((project) => project.slug),
    ['new-push', 'old-push', 'unknown'],
  );
  assert.deepEqual(
    sortProjects(projects, 'stars').map((project) => project.slug),
    ['old-push', 'new-push', 'unknown'],
  );
});

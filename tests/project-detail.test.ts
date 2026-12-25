import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getRelatedProjects,
  hasKnownInfoValue,
  orderInstalls,
  pickPrimaryBadge,
  projectLanguage,
  resolveTagHref,
} from '../src/lib/project-detail.ts';
import type { Install, Project, Taxonomy } from '../src/lib/types.ts';

function makeProject(partial: Partial<Project> & { slug: string }): Project {
  return {
    name: partial.slug,
    summary: '',
    repo: 'https://github.com/example/repo',
    license: 'MIT',
    platforms: ['linux'],
    interfaces: [],
    installs: [],
    topics: [],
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
    ...partial,
  };
}

const taxonomy: Taxonomy = {
  groups: [
    {
      id: 'platform',
      label: 'پلتفرم',
      param: 'platform',
      kind: 'tree',
      nodes: [
        { id: 'linux', label: 'لینوکس', match: { platforms: ['linux'] } },
        { id: 'web', label: 'وب', match: { platforms: ['web'] } },
      ],
    },
    {
      id: 'alternatives',
      label: 'جایگزین برای',
      param: 'alt',
      kind: 'dynamic',
      nodes: [
        {
          id: 'react-datepicker',
          label: 'react-datepicker',
          match: { alternative_to: ['react-datepicker'] },
        },
      ],
    },
  ],
};

test('resolveTagHref builds BASE_URL-aware links for known nodes only', () => {
  assert.equal(
    resolveTagHref(taxonomy, 'platform', 'linux', '/sudo98/'),
    '/sudo98/?platform=linux',
  );
  assert.equal(
    resolveTagHref(taxonomy, 'alternatives', 'react-datepicker', '/'),
    '/?alt=react-datepicker',
  );
  assert.equal(resolveTagHref(taxonomy, 'platform', 'android', '/'), null);
  assert.equal(resolveTagHref(taxonomy, 'missing', 'linux', '/'), null);
});

test('orderInstalls puts the primary command first and keeps secondary order', () => {
  const installs: Install[] = [
    { manager: 'npm', command: 'npm i one', primary: false, os: ['linux'] },
    { manager: 'pip', command: 'pip install one', primary: true, os: ['linux'] },
    { manager: 'cargo', command: 'cargo install one', primary: false, os: ['linux'] },
  ];

  assert.deepEqual(
    orderInstalls(installs).map((install) => install.command),
    ['pip install one', 'npm i one', 'cargo install one'],
  );
  assert.deepEqual(
    installs.map((install) => install.command),
    ['npm i one', 'pip install one', 'cargo install one'],
  );
});

test('getRelatedProjects is deterministic, excludes current and ranks shared topics first', () => {
  const current = makeProject({
    slug: 'current',
    name: 'Current',
    topics: ['nlp', 'persian'],
    iran_link: 'iranian_made',
  });
  const projects = [
    current,
    makeProject({ slug: 'same-link', name: 'Same Link', iran_link: 'iranian_made' }),
    makeProject({ slug: 'topic-match', name: 'Zeta', topics: ['persian'], iran_link: 'general' }),
    makeProject({
      slug: 'two-topics',
      name: 'Beta',
      topics: ['nlp', 'persian'],
      iran_link: 'general',
    }),
    makeProject({ slug: 'unrelated', name: 'Unrelated', topics: ['networking'] }),
    makeProject({ slug: 'unknown-link', name: 'Unknown', iran_link: 'unknown' }),
  ];

  const first = getRelatedProjects(projects, current, 4);
  const second = getRelatedProjects([...projects].reverse(), current, 4);

  assert.deepEqual(
    first.map((project) => project.slug),
    ['two-topics', 'topic-match', 'same-link'],
  );
  assert.deepEqual(
    second.map((project) => project.slug),
    first.map((project) => project.slug),
  );
  assert.equal(first.some((project) => project.slug === 'current'), false);
  assert.equal(first.some((project) => project.slug === 'unknown-link'), false);
});

test('pickPrimaryBadge keeps needs_support and unknown priority', () => {
  assert.deepEqual(
    pickPrimaryBadge(
      makeProject({ slug: 'a', needs_support: true, iran_link: 'iranian_made' }),
      { iranian_made: 'ساخته‌شده در ایران' },
      {},
    ),
    { text: 'نیاز به حمایت', help: true },
  );
  assert.equal(
    pickPrimaryBadge(makeProject({ slug: 'b', iran_link: 'unknown' }), {}, {}),
    null,
  );
});

test('info rows hide only empty and unknown values, not negative warnings', () => {
  assert.equal(hasKnownInfoValue(undefined), false);
  assert.equal(hasKnownInfoValue(''), false);
  assert.equal(hasKnownInfoValue('   '), false);
  assert.equal(hasKnownInfoValue('unknown'), false);

  assert.equal(hasKnownInfoValue('no'), true);
  assert.equal(hasKnownInfoValue('none'), true);
  assert.equal(hasKnownInfoValue('yes'), true);
  assert.equal(hasKnownInfoValue('partial'), true);
});

test('projectLanguage hides the language chip for font projects', () => {
  const stats = {
    repo: 'example/repo',
    stars: 10,
    language: 'TypeScript',
    latest_version: null,
    released_at: null,
    pushed_at: null,
    archived: false,
    fetched_at: '2026-12-20T00:00:00Z',
  };

  assert.equal(
    projectLanguage(makeProject({ slug: 'font', topics: ['fonts'], stats })),
    null,
  );
  assert.equal(
    projectLanguage(makeProject({ slug: 'code', topics: ['cli'], stats })),
    'TypeScript',
  );
  assert.equal(projectLanguage(makeProject({ slug: 'no-stats' })), null);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PALETTE_TABS,
  adjacentPaletteTab,
  collectPaletteDevelopers,
  filterPaletteTags,
  filterPaletteTagsByTab,
  flattenPaletteTags,
  matchAlternativeProjects,
  matchPaletteDevelopers,
  matchProjectNames,
  resolvePaletteDevelopers,
  type PaletteTag,
} from '../src/lib/palette.ts';
import type { FacetGroupView } from '../src/lib/filters.ts';
import type { Project } from '../src/lib/types.ts';

function makeProject(partial: Partial<Project> & { slug: string }): Project {
  return {
    name: '',
    summary: '',
    repo: '',
    license: '',
    platforms: [],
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
    developer: null,
    github_username: null,
    added_at: null,
    ...partial,
  };
}

const tags: PaletteTag[] = [
  {
    groupId: 'tags',
    groupLabel: 'تگ‌ها',
    nodeId: 'persian',
    label: 'فارسی',
    count: 4,
  },
  {
    groupId: 'persian-support',
    groupLabel: 'پشتیبانی فارسی',
    nodeId: 'full',
    label: 'کامل',
    count: 2,
  },
  {
    groupId: 'platform',
    groupLabel: 'پلتفرم و محیط',
    nodeId: 'linux',
    label: 'لینوکس',
    count: 5,
  },
  {
    groupId: 'developer',
    groupLabel: 'توسعه‌دهنده‌ها',
    nodeId: 'IamFILINT',
    label: 'IamFILINT',
    count: 3,
  },
];

test('palette tabs use the requested order and labels', () => {
  assert.deepEqual(
    PALETTE_TABS.map((tab) => [tab.id, tab.label]),
    [
      ['all', 'همه'],
      ['projects', 'پروژه‌ها'],
      ['topics', 'تگ‌ها'],
      ['categories', 'دسته‌ها'],
      ['alternatives', 'جایگزین‌ها'],
      ['developers', 'توسعه‌دهنده‌ها'],
    ],
  );
});

test('adjacentPaletteTab wraps in both directions', () => {
  assert.equal(adjacentPaletteTab('all', 1), 'projects');
  assert.equal(adjacentPaletteTab('projects', 1), 'topics');
  assert.equal(adjacentPaletteTab('topics', 1), 'categories');
  assert.equal(adjacentPaletteTab('categories', 1), 'alternatives');
  assert.equal(adjacentPaletteTab('alternatives', 1), 'developers');
  assert.equal(adjacentPaletteTab('developers', 1), 'all');
  assert.equal(adjacentPaletteTab('all', -1), 'developers');
  assert.equal(adjacentPaletteTab('projects', -1), 'all');
  assert.equal(adjacentPaletteTab('categories', -1), 'topics');
  assert.equal(adjacentPaletteTab('developers', -1), 'alternatives');
});

test('flattenPaletteTags keeps group labels and flatten children in order', () => {
  const groups = [
    {
      group: { id: 'platform', label: 'پلتفرم و محیط' },
      nodes: [
        {
          node: { id: 'linux', label: 'لینوکس' },
          count: 5,
          children: [
            { node: { id: 'linux.cli', label: 'CLI' }, count: 3, children: [] },
          ],
        },
      ],
    },
  ] as unknown as FacetGroupView[];

  assert.deepEqual(flattenPaletteTags(groups), [
    {
      groupId: 'platform',
      groupLabel: 'پلتفرم و محیط',
      nodeId: 'linux',
      label: 'لینوکس',
      count: 5,
    },
    {
      groupId: 'platform',
      groupLabel: 'پلتفرم و محیط',
      nodeId: 'linux.cli',
      label: 'CLI',
      count: 3,
    },
  ]);
});

test('filterPaletteTagsByTab splits topics from every other facet group and hides developers', () => {
  assert.deepEqual(
    filterPaletteTagsByTab(tags, 'topics').map((tag) => tag.nodeId),
    ['persian'],
  );
  assert.deepEqual(
    filterPaletteTagsByTab(tags, 'categories').map((tag) => tag.nodeId),
    ['full', 'linux'],
  );
});

test('filterPaletteTags matches Persian labels and the English ids', () => {
  // Group label «پشتیبانی فارسی» is searchable too, so "full" matches as well.
  assert.deepEqual(
    filterPaletteTags(tags, 'فارسي').map((tag) => tag.nodeId),
    ['persian', 'full'],
  );
  assert.deepEqual(
    filterPaletteTags(tags, 'linux').map((tag) => tag.nodeId),
    ['linux'],
  );
  assert.deepEqual(
    filterPaletteTags(tags, 'کامل').map((tag) => tag.nodeId),
    ['full'],
  );
  assert.deepEqual(
    filterPaletteTags(tags, '   ').map((tag) => tag.nodeId),
    ['persian', 'full', 'linux', 'IamFILINT'],
  );
  assert.deepEqual(filterPaletteTags(tags, 'not-found'), []);
});

test('matchProjectNames ranks exact then prefix then substring matches', () => {
  const projects = [
    makeProject({ slug: 'includes', name: 'My Persian Suite' }),
    makeProject({ slug: 'prefix', name: 'Persian Suite' }),
    makeProject({ slug: 'exact', name: 'Persian' }),
    makeProject({ slug: 'other', name: 'Suite' }),
  ];

  assert.deepEqual(
    matchProjectNames(projects, 'persian').map((project) => project.slug),
    ['exact', 'prefix', 'includes'],
  );
  // Arabic/Persian yeh variant and empty query.
  assert.deepEqual(
    matchProjectNames([makeProject({ slug: 'fa', name: 'فارسی' })], 'فارسي').map(
      (project) => project.slug,
    ),
    ['fa'],
  );
  assert.deepEqual(matchProjectNames(projects, '  '), []);
});

test('collectPaletteDevelopers counts projects per developer', () => {
  const projects = [
    makeProject({ slug: 'a', developer: 'IamFILINT', github_username: 'IamFILINT' }),
    makeProject({ slug: 'b', developer: 'IamFILINT', github_username: 'IamFILINT' }),
    makeProject({ slug: 'c', developer: 'other', github_username: 'other-user' }),
    makeProject({ slug: 'd', developer: null, github_username: null }),
  ];

  assert.deepEqual(collectPaletteDevelopers(projects), [
    { name: 'IamFILINT', githubUsername: 'IamFILINT', count: 2 },
    { name: 'other', githubUsername: 'other-user', count: 1 },
  ]);
});

test('matchPaletteDevelopers matches names and GitHub usernames with ranking', () => {
  const developers = collectPaletteDevelopers([
    makeProject({ slug: 'a', developer: 'Amin', github_username: 'Amin' }),
    makeProject({ slug: 'b', developer: 'Amin-Sib', github_username: 'Amin-Sib' }),
    makeProject({ slug: 'c', developer: 'Amin-Sib', github_username: 'Amin-Sib' }),
    makeProject({ slug: 'd', developer: 'Reza', github_username: 'reza-dev' }),
  ]);

  assert.deepEqual(
    matchPaletteDevelopers(developers, 'amin').map((developer) => developer.name),
    ['Amin', 'Amin-Sib'],
  );
  assert.deepEqual(
    matchPaletteDevelopers(developers, 'reza-dev').map((developer) => developer.name),
    ['Reza'],
  );
  assert.deepEqual(matchPaletteDevelopers(developers, '  '), []);
});

test('resolvePaletteDevelopers shows recent developers when empty, else searches/all', () => {
  const developers = collectPaletteDevelopers([
    makeProject({ slug: 'a', developer: 'Amin', github_username: 'Amin' }),
    makeProject({ slug: 'b', developer: 'Amin-Sib', github_username: 'Amin-Sib' }),
    makeProject({ slug: 'c', developer: 'Amin-Sib', github_username: 'Amin-Sib' }),
    makeProject({ slug: 'd', developer: 'Reza', github_username: 'reza-dev' }),
  ]);

  const recent = resolvePaletteDevelopers(developers, ['Reza', 'missing'], '');
  assert.equal(recent.usingRecent, true);
  assert.deepEqual(
    recent.items.map((developer) => developer.name),
    ['Reza'],
  );

  const fallback = resolvePaletteDevelopers(developers, [], '');
  assert.equal(fallback.usingRecent, false);
  assert.deepEqual(
    fallback.items.map((developer) => developer.name),
    ['Amin-Sib', 'Amin', 'Reza'],
  );

  const search = resolvePaletteDevelopers(developers, ['Reza'], 'reza-dev');
  assert.equal(search.usingRecent, false);
  assert.deepEqual(
    search.items.map((developer) => developer.name),
    ['Reza'],
  );
});

test('matchAlternativeProjects searches alternative_to values only', () => {
  const projects = [
    makeProject({ slug: 'notion-alt', name: 'دفترچه', alternative_to: ['Notion'] }),
    makeProject({ slug: 'tag', name: 'Notion Clone', alternative_to: ['Obsidian'] }),
    makeProject({ slug: 'summary', name: 'Other', summary: 'notion notes' }),
  ];

  assert.deepEqual(
    matchAlternativeProjects(projects, 'notion').map((project) => project.slug),
    ['notion-alt'],
  );
  assert.deepEqual(
    matchAlternativeProjects(projects, 'notion clone').map((project) => project.slug),
    [],
  );
  assert.deepEqual(matchAlternativeProjects(projects, ''), []);
});

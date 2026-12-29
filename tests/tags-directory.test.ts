import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTagsDirectory, topProjectNamesByFacet } from '../src/lib/tags-directory.ts';
import type { Project, Taxonomy } from '../src/lib/types.ts';

const taxonomy: Taxonomy = {
  groups: [
    {
      id: 'package-managers',
      label: 'پکیج‌منیجر و استور',
      param: 'pkg',
      kind: 'tree',
      nodes: [
        { id: 'npm', label: 'npm', match: { package_managers: ['npm'] } },
        { id: 'cargo', label: 'cargo', match: { package_managers: ['cargo'] } },
      ],
    },
    {
      id: 'platform',
      label: 'پلتفرم و محیط',
      param: 'platform',
      kind: 'tree',
      nodes: [
        { id: 'web', label: 'وب', match: { platforms: ['web'] } },
        { id: 'linux', label: 'لینوکس', match: { platforms: ['linux'] } },
        { id: 'windows', label: 'ویندوز', match: { platforms: ['windows'] } },
      ],
    },
    {
      id: 'category',
      label: 'دسته‌بندی',
      param: 'category',
      kind: 'tree',
      nodes: [
        { id: 'games', label: 'بازی', match: { category: ['games'] } },
        { id: 'dev-tools', label: 'ابزار برنامه‌نویسی', match: { category: ['dev-tools'] } },
      ],
    },
    {
      id: 'tags',
      label: 'تگ‌ها',
      param: 'tag',
      kind: 'dynamic',
      nodes: [
        { id: 'cli', label: 'cli', match: { tags: ['cli'] } },
        { id: 'farsi', label: 'farsi', match: { tags: ['farsi'] } },
      ],
    },
    {
      id: 'license',
      label: 'مجوز',
      param: 'license',
      kind: 'dynamic',
      nodes: [{ id: 'MIT', label: 'MIT', match: { license: ['MIT'] } }],
    },
    {
      id: 'iran-link',
      label: 'ارتباط با ایران',
      param: 'iran_link',
      kind: 'tree',
      nodes: [{ id: 'general', label: 'عمومی', match: { iran_link: ['general'] } }],
    },
  ],
};

const counts = {
  'package-managers': { npm: 2, cargo: 0 },
  platform: { windows: 3, linux: 2, web: 0 },
  category: { 'dev-tools': 3, games: 0 },
  tags: { cli: 1, farsi: 0 },
  license: { MIT: 2 },
  'iran-link': { general: 4 },
};

test('orders cards by the fixed directory order and keeps zero-count cards', () => {
  const view = buildTagsDirectory(taxonomy, counts);
  assert.deepEqual(view.categories.map((card) => card.id), ['dev-tools', 'games']);
  assert.deepEqual(view.categories.map((card) => card.count), [3, 0]);
  assert.deepEqual(view.platforms.map((card) => card.id), ['windows', 'linux', 'web']);
  assert.deepEqual(view.more.map((group) => group.id), ['tags', 'package-managers', 'license']);
});

test('hides empty chips and groups, and filters labels with Persian normalization', () => {
  const persianQuery = buildTagsDirectory(taxonomy, counts, 'بازي');
  assert.deepEqual(persianQuery.categories.map((card) => card.id), ['games']);
  assert.equal(persianQuery.platforms.length, 0);
  assert.equal(persianQuery.more.length, 0);

  const chipQuery = buildTagsDirectory(taxonomy, counts, 'CLI');
  assert.deepEqual(chipQuery.more, [{
    id: 'tags',
    label: 'تگ‌ها',
    param: 'tag',
    chips: [{ id: 'cli', label: 'cli', count: 1 }],
  }]);
  assert.equal(chipQuery.categories.length, 0);
  assert.equal(chipQuery.platforms.length, 0);
});

test('picks two real project names per card, most stars first', () => {
  const projects = [
    {
      name: 'Alpha',
      category: 'dev-tools',
      platforms: ['linux', 'windows'],
      stats: { stars: 10 },
    },
    {
      name: 'Beta',
      category: 'dev-tools',
      platforms: ['linux', 'windows'],
      stats: { stars: 8 },
    },
    { name: 'Gamma', category: 'dev-tools', platforms: ['linux'], stats: { stars: 7 } },
    { name: 'Delta', category: 'dev-tools', platforms: ['windows'], stats: { stars: 6 } },
  ] as unknown as Project[];

  const names = topProjectNamesByFacet(projects, taxonomy);
  assert.deepEqual(names['category:dev-tools'], ['Alpha', 'Beta']);
  assert.deepEqual(names['category:games'], []);
  assert.deepEqual(names['platform:windows'], ['Alpha', 'Beta']);
  // Linux avoids globally shared top picks and falls back only for the second slot.
  assert.deepEqual(names['platform:linux'], ['Alpha', 'Gamma']);
  assert.deepEqual(names['platform:web'], []);
});

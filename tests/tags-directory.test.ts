import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTagsDirectory,
  SECTION_LABELS,
  TOPICS_LIMIT,
  visibleSectionEntries,
} from '../src/lib/tags-directory.ts';
import type { Taxonomy, TaxonomyGroup, TaxonomyNode } from '../src/lib/types.ts';

function tagNode(id: string): TaxonomyNode {
  return { id, label: id, match: { tags: [id] } };
}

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
        { id: 'libraries', label: 'کتابخانه و کامپوننت', match: { category: ['libraries'] } },
        { id: 'farsi', label: 'فارسی‌سازی', match: { category: ['farsi'] } },
      ],
    },
    {
      id: 'tags',
      label: 'تگ‌ها',
      param: 'tag',
      kind: 'dynamic',
      nodes: [
        'cli',
        'farsi',
        'gui',
        'obsidian',
        'vscode',
        'browser-extension',
        'game',
        'library',
        'libraries',
        'rust',
      ].map(tagNode),
    },
    {
      id: 'license',
      label: 'مجوز',
      param: 'license',
      kind: 'dynamic',
      nodes: [
        { id: 'MIT', label: 'MIT', match: { license: ['MIT'] } },
        { id: 'Apache-2.0', label: 'Apache-2.0', match: { license: ['Apache-2.0'] } },
      ],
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
  category: { 'dev-tools': 3, games: 2, libraries: 1, farsi: 2 },
  tags: {
    cli: 1,
    farsi: 9,
    gui: 4,
    obsidian: 2,
    vscode: 1,
    'browser-extension': 1,
    game: 7,
    library: 6,
    libraries: 5,
    rust: 1,
  },
  license: { MIT: 2, 'Apache-2.0': 0 },
  'iran-link': { general: 4 },
};

test('builds the six sections in order, hiding empty rows and duplicate topic tags', () => {
  const view = buildTagsDirectory(taxonomy, counts);

  assert.deepEqual(
    view.sections.map((section) => section.id),
    ['usage', 'system', 'apps-extensions', 'topics', 'package-managers', 'licenses'],
  );
  assert.deepEqual(
    view.sections.map((section) => section.label),
    [
      SECTION_LABELS.usage,
      SECTION_LABELS.system,
      SECTION_LABELS['apps-extensions'],
      SECTION_LABELS.topics,
      SECTION_LABELS['package-managers'],
      SECTION_LABELS.licenses,
    ],
  );

  const byId = new Map(view.sections.map((section) => [section.id, section]));

  // Usage starts with the synthetic graphical-apps tag, then categories in order.
  assert.deepEqual(
    byId.get('usage')?.entries.map((entry) => [entry.id, entry.param, entry.count]),
    [
      ['gui', 'tag', 4],
      ['dev-tools', 'category', 3],
      ['libraries', 'category', 1],
      ['farsi', 'category', 2],
      ['games', 'category', 2],
    ],
  );
  assert.equal(byId.get('usage')?.entries[0]?.label, 'برنامه‌های گرافیکی');

  // Linux stays first even though Windows has a higher count; zero-count Web is gone.
  assert.deepEqual(
    byId.get('system')?.entries.map((entry) => [entry.id, entry.param]),
    [
      ['linux', 'platform'],
      ['windows', 'platform'],
    ],
  );

  assert.deepEqual(
    byId.get('apps-extensions')?.entries.map((entry) => [entry.id, entry.label, entry.param]),
    [
      ['obsidian', 'Obsidian', 'tag'],
      ['vscode', 'VS Code', 'tag'],
      ['browser-extension', 'Browser extension', 'tag'],
    ],
  );

  // Tags that repeat a Usage category, the GUI tag, and the moved app tags never
  // appear again in Topics.
  assert.deepEqual(
    byId.get('topics')?.entries.map((entry) => [entry.id, entry.param]),
    [
      ['cli', 'tag'],
      ['rust', 'tag'],
    ],
  );

  assert.deepEqual(
    byId.get('package-managers')?.entries.map((entry) => [entry.id, entry.param]),
    [['npm', 'pkg']],
  );
  assert.deepEqual(
    byId.get('licenses')?.entries.map((entry) => [entry.id, entry.param]),
    [['MIT', 'license']],
  );
});

test('hides empty sections and filters every section with Persian-normalized search', () => {
  const empty = buildTagsDirectory(taxonomy, {});
  assert.deepEqual(empty.sections, []);

  const persian = buildTagsDirectory(taxonomy, counts, 'بازي');
  assert.deepEqual(
    persian.sections.map((section) => section.id),
    ['usage'],
  );
  assert.deepEqual(
    persian.sections[0]?.entries.map((entry) => entry.id),
    ['games'],
  );

  const gui = buildTagsDirectory(taxonomy, counts, 'گرافیکی');
  assert.deepEqual(gui.sections.map((section) => section.id), ['usage']);
  assert.deepEqual(gui.sections[0]?.entries.map((entry) => entry.id), ['gui']);

  const cli = buildTagsDirectory(taxonomy, counts, 'CLI');
  assert.deepEqual(cli.sections.map((section) => section.id), ['topics']);
  assert.deepEqual(cli.sections[0]?.entries.map((entry) => entry.id), ['cli']);

  // Searching a hidden category-equivalent tag still finds its Usage category.
  for (const [query, expectedCategory] of [
    ['farsi', 'farsi'],
    ['dev-tools', 'dev-tools'],
    ['game', 'games'],
    ['library', 'libraries'],
  ] as const) {
    const view = buildTagsDirectory(taxonomy, counts, query);
    assert.deepEqual(view.sections.map((section) => section.id), ['usage']);
    assert.deepEqual(view.sections[0]?.entries.map((entry) => entry.id), [expectedCategory]);
  }

  const none = buildTagsDirectory(taxonomy, counts, 'no-such-entry');
  assert.deepEqual(none.sections, []);
});

function manyTopics(count: number): {
  taxonomy: Taxonomy;
  counts: Record<string, Record<string, number>>;
} {
  const tags: TaxonomyGroup = {
    id: 'tags',
    label: 'تگ‌ها',
    param: 'tag',
    kind: 'dynamic',
    nodes: Array.from({ length: count }, (_, index) =>
      tagNode(`topic-${String(index).padStart(2, '0')}`),
    ),
  };
  const counts: Record<string, Record<string, number>> = { tags: {} };
  for (let index = 0; index < count; index += 1) {
    counts.tags[`topic-${String(index).padStart(2, '0')}`] = count - index;
  }
  return { taxonomy: { groups: [tags] }, counts };
}

test('sorts Topics by count, limits the collapsed view to 16, and searches hidden topics', () => {
  const fixture = manyTopics(20);
  const view = buildTagsDirectory(fixture.taxonomy, fixture.counts);
  const topics = view.sections[0];
  assert.equal(topics?.id, 'topics');
  assert.equal(topics?.entries.length, 20);
  assert.deepEqual(
    topics?.entries.slice(0, 3).map((entry) => entry.id),
    ['topic-00', 'topic-01', 'topic-02'],
  );

  const collapsed = visibleSectionEntries(topics!, { expanded: false, searching: false });
  assert.equal(collapsed.length, TOPICS_LIMIT);
  assert.equal(collapsed.at(-1)?.id, 'topic-15');

  const expanded = visibleSectionEntries(topics!, { expanded: true, searching: false });
  assert.equal(expanded.length, 20);

  // topic-19 is outside the collapsed 16 but search still finds and shows it.
  const searched = buildTagsDirectory(fixture.taxonomy, fixture.counts, 'topic-19');
  const searchedTopics = searched.sections[0];
  assert.deepEqual(searchedTopics?.entries.map((entry) => entry.id), ['topic-19']);
  assert.deepEqual(
    visibleSectionEntries(searchedTopics!, { expanded: false, searching: true }).map(
      (entry) => entry.id,
    ),
    ['topic-19'],
  );
});

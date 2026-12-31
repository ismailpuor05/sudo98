import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildTagsDirectory,
  directorySectionEntryCount,
  SECTION_LABELS,
  type DirectoryEntry,
  type DirectorySection,
} from '../src/lib/tags-directory.ts';
import {
  DEFAULT_OPEN_TAG_SECTIONS,
  parseOpenTagSections,
  resolveOpenTagSections,
} from '../src/lib/tags-prefs.ts';
import { TOPIC_GROUPS, topicGroupFor } from '../src/lib/topic-groups.ts';
import { buildSidebarTagHref } from '../src/lib/catalog-links.ts';
import { buildFacetView } from '../src/lib/filters.ts';
import { isRecordableRecentTag } from '../src/lib/recent-tags.ts';
import { buildTagHref } from '../src/lib/url-state.ts';
import type { Taxonomy, TaxonomyGroup, TaxonomyNode } from '../src/lib/types.ts';

function tagNode(id: string): TaxonomyNode {
  return { id, label: id, match: { tags: [id] } };
}

function listEntries(section: DirectorySection | undefined): DirectoryEntry[] {
  return section && section.id !== 'topics' ? section.entries : [];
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
      id: 'language',
      label: 'زبان‌ها',
      param: 'language',
      kind: 'dynamic',
      nodes: [
        { id: 'TypeScript', label: 'TypeScript', match: { language: ['TypeScript'] } },
        { id: 'Rust', label: 'Rust', match: { language: ['Rust'] } },
        { id: 'Go', label: 'Go', match: { language: ['Go'] } },
      ],
    },
    {
      id: 'developer',
      label: 'توسعه‌دهنده‌ها',
      param: 'developer',
      kind: 'dynamic',
      source: 'developer',
      nodes: [
        { id: 'alpha', label: 'alpha', match: { developer: ['alpha'] } },
        { id: 'persianlabs', label: 'persianlabs', match: { developer: ['persianlabs'] } },
        { id: 'IamFILINT', label: 'IamFILINT', match: { developer: ['IamFILINT'] } },
        {
          id: 'MortalSyndrome',
          label: 'MortalSyndrome',
          match: { developer: ['MortalSyndrome'] },
        },
        { id: 'hidden', label: 'hidden', match: { developer: ['hidden'] } },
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
  language: { TypeScript: 5, Rust: 4, Go: 0 },
  developer: { alpha: 1, persianlabs: 2, IamFILINT: 3, MortalSyndrome: 3 },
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

test('builds the eight sections in order, hiding empty rows and duplicate topic tags', () => {
  assert.equal(SECTION_LABELS.topics, 'تگ‌ها');
  const view = buildTagsDirectory(taxonomy, counts);

  assert.deepEqual(
    view.sections.map((section) => section.id),
    [
      'usage',
      'system',
      'languages',
      'developers',
      'apps-extensions',
      'topics',
      'package-managers',
      'licenses',
    ],
  );
  assert.deepEqual(
    view.sections.map((section) => section.label),
    [
      SECTION_LABELS.usage,
      SECTION_LABELS.system,
      SECTION_LABELS.languages,
      SECTION_LABELS.developers,
      SECTION_LABELS['apps-extensions'],
      SECTION_LABELS.topics,
      SECTION_LABELS['package-managers'],
      SECTION_LABELS.licenses,
    ],
  );

  const byId = new Map(view.sections.map((section) => [section.id, section]));

  // Usage starts with the synthetic graphical-apps tag, then categories in order.
  assert.deepEqual(
    listEntries(byId.get('usage')).map((entry) => [entry.id, entry.param, entry.count]),
    [
      ['gui', 'tag', 4],
      ['dev-tools', 'category', 3],
      ['libraries', 'category', 1],
      ['farsi', 'category', 2],
      ['games', 'category', 2],
    ],
  );
  assert.equal(listEntries(byId.get('usage'))[0]?.label, 'برنامه‌های گرافیکی');

  // Linux stays first even though Windows has a higher count; zero-count Web is gone.
  assert.deepEqual(
    listEntries(byId.get('system')).map((entry) => [entry.id, entry.param]),
    [
      ['linux', 'platform'],
      ['windows', 'platform'],
    ],
  );

  assert.deepEqual(
    listEntries(byId.get('languages')).map((entry) => [entry.id, entry.param, entry.count]),
    [
      ['TypeScript', 'language', 5],
      ['Rust', 'language', 4],
    ],
  );

  assert.deepEqual(
    listEntries(byId.get('developers')).map((entry) => [entry.id, entry.param, entry.count]),
    [
      ['IamFILINT', 'developer', 3],
      ['MortalSyndrome', 'developer', 3],
      ['persianlabs', 'developer', 2],
      ['alpha', 'developer', 1],
    ],
  );

  assert.deepEqual(
    listEntries(byId.get('apps-extensions')).map((entry) => [entry.id, entry.label, entry.param]),
    [
      ['obsidian', 'Obsidian', 'tag'],
      ['vscode', 'VS Code', 'tag'],
      ['browser-extension', 'Browser extension', 'tag'],
    ],
  );

  // Tags that repeat a Usage category, the GUI tag, and the moved app tags never
  // appear again in Topics. Both remaining tags belong to development.
  const topics = byId.get('topics');
  assert.equal(topics?.id, 'topics');
  assert.deepEqual(
    topics?.id === 'topics' ? topics.groups.map((group) => [group.id, group.label]) : [],
    [['development', 'برنامه‌نویسی']],
  );
  assert.deepEqual(
    topics?.id === 'topics'
      ? topics.groups[0]?.entries.map((entry) => [entry.id, entry.param])
      : [],
    [
      ['cli', 'tag'],
      ['rust', 'tag'],
    ],
  );

  assert.deepEqual(
    listEntries(byId.get('package-managers')).map((entry) => [entry.id, entry.param]),
    [['npm', 'pkg']],
  );
  assert.deepEqual(
    listEntries(byId.get('licenses')).map((entry) => [entry.id, entry.param]),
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
    listEntries(persian.sections[0]).map((entry) => entry.id),
    ['games'],
  );

  const gui = buildTagsDirectory(taxonomy, counts, 'گرافیکی');
  assert.deepEqual(gui.sections.map((section) => section.id), ['usage']);
  assert.deepEqual(listEntries(gui.sections[0]).map((entry) => entry.id), ['gui']);

  const cli = buildTagsDirectory(taxonomy, counts, 'CLI');
  assert.deepEqual(cli.sections.map((section) => section.id), ['topics']);
  const cliTopics = cli.sections[0];
  assert.deepEqual(
    cliTopics?.id === 'topics'
      ? cliTopics.groups.map((group) => [
          group.id,
          group.entries.map((entry) => entry.id),
        ])
      : [],
    [['development', ['cli']]],
  );

  // Searching a hidden category-equivalent tag still finds its Usage category.
  for (const [query, expectedCategory] of [
    ['farsi', 'farsi'],
    ['dev-tools', 'dev-tools'],
    ['game', 'games'],
    ['library', 'libraries'],
  ] as const) {
    const view = buildTagsDirectory(taxonomy, counts, query);
    assert.deepEqual(view.sections.map((section) => section.id), ['usage']);
    assert.deepEqual(listEntries(view.sections[0]).map((entry) => entry.id), [expectedCategory]);
  }

  const developer = buildTagsDirectory(taxonomy, counts, 'mortal');
  assert.deepEqual(developer.sections.map((section) => section.id), ['developers']);
  assert.deepEqual(
    listEntries(developer.sections[0]).map((entry) => [entry.id, entry.count]),
    [['MortalSyndrome', 3]],
  );

  const none = buildTagsDirectory(taxonomy, counts, 'no-such-entry');
  assert.deepEqual(none.sections, []);
});

test('scope limits visible sections and search targets; entry counts include topic groups', () => {
  const view = buildTagsDirectory(taxonomy, counts);
  assert.deepEqual(
    view.sections.map((section) => [section.id, directorySectionEntryCount(section)]),
    [
      ['usage', 5],
      ['system', 2],
      ['languages', 2],
      ['developers', 4],
      ['apps-extensions', 3],
      ['topics', 2],
      ['package-managers', 1],
      ['licenses', 1],
    ],
  );

  const usageOnly = buildTagsDirectory(taxonomy, counts, '', 'usage');
  assert.deepEqual(usageOnly.sections.map((section) => section.id), ['usage']);

  // A query that only matches another section yields no results inside scope.
  assert.deepEqual(buildTagsDirectory(taxonomy, counts, 'CLI', 'usage').sections, []);
  const scopedSearch = buildTagsDirectory(taxonomy, counts, 'linux', 'system');
  assert.deepEqual(scopedSearch.sections.map((section) => section.id), ['system']);
  assert.deepEqual(
    listEntries(scopedSearch.sections[0]).map((entry) => entry.id),
    ['linux'],
  );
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

test('groups Topics in the fixed Persian order, hides empty groups, and falls back to other', () => {
  assert.deepEqual(
    TOPIC_GROUPS.map((group) => group.label),
    [
      'برنامه‌نویسی',
      'شبکه و امنیت',
      'متن و هوش مصنوعی',
      'زندگی و بهره‌وری',
      'سایر',
    ],
  );
  assert.equal(topicGroupFor('rust'), 'development');
  assert.equal(topicGroupFor('security'), 'network-security');
  assert.equal(topicGroupFor('monitoring'), 'network-security');
  assert.equal(topicGroupFor('nlp'), 'text-ai');
  assert.equal(topicGroupFor('calendar'), 'daily-life');
  assert.equal(topicGroupFor('not-mapped-yet'), 'other');

  const tags: TaxonomyGroup = {
    id: 'tags',
    label: 'تگ‌ها',
    param: 'tag',
    kind: 'dynamic',
    nodes: ['rust', 'security', 'nlp', 'calendar', 'mystery'].map(tagNode),
  };
  const view = buildTagsDirectory(
    { groups: [tags] },
    { tags: { rust: 1, security: 5, nlp: 3, calendar: 4, mystery: 2 } },
  );
  const topics = view.sections[0];
  assert.equal(topics?.id, 'topics');
  assert.deepEqual(
    topics?.id === 'topics' ? topics.groups.map((group) => group.id) : [],
    ['development', 'network-security', 'text-ai', 'daily-life', 'other'],
  );
  assert.deepEqual(
    topics?.id === 'topics'
      ? topics.groups.map((group) => group.entries.map((entry) => entry.id))
      : [],
    [['rust'], ['security'], ['nlp'], ['calendar'], ['mystery']],
  );

  // A group with no matching entries is omitted, including after filtering.
  const sparse = buildTagsDirectory(
    { groups: [tags] },
    { tags: { rust: 1, security: 5 } },
  );
  const sparseTopics = sparse.sections[0];
  assert.deepEqual(
    sparseTopics?.id === 'topics' ? sparseTopics.groups.map((group) => group.id) : [],
    ['development', 'network-security'],
  );
});

test('sorts Topics by count in every group, shows all entries, and searches across groups', () => {
  const fixture = manyTopics(20);
  const view = buildTagsDirectory(fixture.taxonomy, fixture.counts);
  const topics = view.sections[0];
  assert.equal(topics?.id, 'topics');
  assert.equal(topics?.id === 'topics' ? topics.groups.length : 0, 1);
  const other = topics?.id === 'topics' ? topics.groups[0] : undefined;
  assert.equal(other?.id, 'other');
  assert.equal(other?.entries.length, 20);
  assert.deepEqual(
    other?.entries.slice(0, 3).map((entry) => entry.id),
    ['topic-00', 'topic-01', 'topic-02'],
  );
  assert.equal(other?.entries.at(-1)?.id, 'topic-19');

  const searched = buildTagsDirectory(fixture.taxonomy, fixture.counts, 'topic-19');
  const searchedTopics = searched.sections[0];
  assert.equal(searchedTopics?.id, 'topics');
  assert.deepEqual(
    searchedTopics?.id === 'topics'
      ? searchedTopics.groups.map((group) => [group.id, group.entries.map((entry) => entry.id)])
      : [],
    [['other', ['topic-19']]],
  );

  const mixedTags: TaxonomyGroup = {
    id: 'tags',
    label: 'تگ‌ها',
    param: 'tag',
    kind: 'dynamic',
    nodes: ['rust', 'security', 'nlp', 'calendar', 'mystery'].map(tagNode),
  };
  for (const [query, groupId] of [
    ['rust', 'development'],
    ['security', 'network-security'],
    ['nlp', 'text-ai'],
    ['calendar', 'daily-life'],
    ['mystery', 'other'],
  ] as const) {
    const result = buildTagsDirectory(
      { groups: [mixedTags] },
      { tags: { rust: 1, security: 5, nlp: 3, calendar: 4, mystery: 2 } },
      query,
    );
    const resultTopics = result.sections[0];
    assert.deepEqual(
      resultTopics?.id === 'topics' ? resultTopics.groups.map((group) => group.id) : [],
      [groupId],
      query,
    );
  }
});

test('/tags open-section preferences default, parse and restore around search', () => {
  assert.deepEqual([...DEFAULT_OPEN_TAG_SECTIONS], ['usage', 'system']);
  assert.equal(parseOpenTagSections(null), null);
  assert.equal(parseOpenTagSections('not-json'), null);
  assert.equal(parseOpenTagSections('{}'), null);
  assert.deepEqual(parseOpenTagSections('[]'), []);
  assert.deepEqual(
    parseOpenTagSections(JSON.stringify(['system', 'unknown', 'topics', 'system'])),
    ['system', 'topics'],
  );

  const full = buildTagsDirectory(taxonomy, counts);
  const searched = buildTagsDirectory(taxonomy, counts, 'CLI');
  assert.deepEqual(
    resolveOpenTagSections(searched.sections, ['usage'], { hasQuery: true, scope: 'all' }),
    ['usage', 'topics'],
  );
  assert.deepEqual(
    resolveOpenTagSections(full.sections, ['usage'], { hasQuery: false, scope: 'all' }),
    ['usage'],
  );
  assert.deepEqual(
    resolveOpenTagSections(full.sections, ['usage'], { hasQuery: false, scope: 'languages' }),
    ['usage', 'languages'],
  );
});

test('/tags sections are collapsible, scoped, saved and wrap chips without horizontal scroll', () => {
  const browser = readFileSync(
    new URL('../src/components/tags/TagsBrowser.tsx', import.meta.url),
    'utf8',
  );

  assert.ok(browser.includes('aria-expanded={isOpen}'));
  assert.ok(browser.includes('aria-controls={bodyId}'));
  assert.ok(browser.includes('ChevronDown'));
  assert.ok(browser.includes('ChevronRight'));
  assert.ok(browser.includes('directorySectionEntryCount(section)'));
  assert.ok(browser.includes('loadOpenTagSections'));
  assert.ok(browser.includes('saveOpenTagSections'));
  assert.ok(browser.includes('resolveOpenTagSections'));
  assert.ok(browser.includes('flex-wrap'));
  assert.ok(!browser.includes('overflow-x-auto'));
  assert.ok(browser.includes('aria-pressed={scope === section.id}'));
  assert.ok(browser.includes("onClick={() => setScope('all')}"));
});

test('every directory entry can be recorded in recents and resolved by the sidebar', () => {
  const view = buildTagsDirectory(taxonomy, counts);
  const entries = view.sections.flatMap((section) =>
    section.id === 'topics'
      ? section.groups.flatMap((group) => group.entries)
      : section.entries,
  );
  const facetNodes = new Map(
    buildFacetView(taxonomy, counts).map((group) => [
      group.group.id,
      new Set(group.nodes.map((node) => node.node.id)),
    ]),
  );

  assert.ok(entries.length > 0);
  assert.ok(entries.some((entry) => entry.groupId === 'language'));
  assert.ok(entries.some((entry) => entry.groupId === 'developer'));
  for (const entry of entries) {
    assert.ok(entry.groupId, `${entry.id} has a sidebar group`);
    assert.equal(
      isRecordableRecentTag({ groupId: entry.groupId, nodeId: entry.id }),
      true,
      `${entry.id} can be added to recents`,
    );
    assert.equal(
      facetNodes.get(entry.groupId)?.has(entry.id),
      true,
      `${entry.id} resolves in the sidebar`,
    );
    assert.equal(
      buildTagHref(entry.param, entry.id, '/'),
      buildSidebarTagHref(entry.groupId, entry.id, taxonomy.groups, '/'),
      entry.id,
    );
  }
});

test('/tags has no pin controls; labels and mobile icons keep their scoped CSS', () => {
  const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
  const browser = readFileSync(
    new URL('../src/components/tags/TagsBrowser.tsx', import.meta.url),
    'utf8',
  );
  const visual = readFileSync(
    new URL('../src/components/TagVisual.tsx', import.meta.url),
    'utf8',
  );

  assert.ok(browser.includes('recordRecent(entry.groupId, entry.id)'));
  assert.ok(!browser.includes('data-pin-manage'));
  assert.ok(!browser.includes('مدیریت پین‌ها'));
  assert.ok(!browser.includes('tags-entry-pin'));
  assert.ok(!browser.includes('togglePinnedTag'));
  assert.ok(!browser.includes('loadPinnedTags'));
  assert.ok(browser.includes('tags-entry-count'));
  assert.ok(browser.includes('tags-entry-label'));
  assert.ok(browser.includes('text-xs text-fg lg:text-sm'));
  assert.ok(browser.includes('min-h-10'));
  assert.ok(browser.includes('mobileHidden={genericIcon}'));
  assert.ok(visual.includes('tags-generic-visual'));

  assert.ok(!css.includes('tags-pin-manage'));
  assert.ok(!css.includes('tags-entry-pin'));
  assert.ok(css.includes('.tags-browser .tags-generic-visual'));
  assert.ok(css.includes('-webkit-line-clamp: 2'));
});

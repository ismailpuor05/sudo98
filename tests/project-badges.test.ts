import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load } from 'js-yaml';
import {
  categoryCoveredByBadges,
  categoryTagEquivalents,
  deriveProjectBadges,
  limitProjectTags,
  LIST_TAG_LIMIT,
  PROJECT_BADGES,
  tagComparisonKey,
  visibleProjectLanguage,
  visibleProjectTags,
  type ProjectBadgeId,
} from '../src/lib/project-badges.ts';

type BadgeFixture = {
  platforms: string[];
  interfaces: string[];
  category: string;
  tags: string[];
};

function ids(project: BadgeFixture): ProjectBadgeId[] {
  return deriveProjectBadges(project).map((badge) => badge.id);
}

function readProject(file: string): Record<string, unknown> {
  return load(
    readFileSync(new URL(`../src/content/projects/${file}.yml`, import.meta.url), 'utf8'),
  ) as Record<string, unknown>;
}

test('badges come from existing data in fixed order with Linux before Windows', () => {
  const badges = deriveProjectBadges({
    platforms: ['windows', 'web', 'android', 'macos', 'linux'],
    interfaces: [],
    category: 'apps',
    tags: ['browser-extension', 'vscode', 'obsidian', 'cli'],
  });

  assert.deepEqual(
    badges.map((badge) => badge.id),
    [
      'linux',
      'windows',
      'macos',
      'android',
      'web',
      'terminal',
      'obsidian',
      'vscode',
      'browser-extension',
    ],
  );
  assert.deepEqual(
    badges.map((badge) => badge.label),
    [
      'Linux',
      'Windows',
      'macOS',
      'Android',
      'Web',
      'Terminal',
      'Obsidian',
      'VS Code',
      'Browser extension',
    ],
  );
  assert.equal(PROJECT_BADGES.find((badge) => badge.id === 'linux')?.kind, 'os');
  assert.equal(PROJECT_BADGES.find((badge) => badge.id === 'terminal')?.kind, 'other');
  for (const badge of PROJECT_BADGES) {
    assert.ok(badge.description.trim().length > 0, badge.id);
  }
});

test('every badge maps to its own filter target', () => {
  const byId = new Map(PROJECT_BADGES.map((badge) => [badge.id, badge]));
  assert.deepEqual(
    ['linux', 'windows', 'macos', 'android', 'web'].map((id) => {
      const badge = byId.get(id as ProjectBadgeId);
      return [badge?.groupId, badge?.nodeId];
    }),
    [
      ['platform', 'linux'],
      ['platform', 'windows'],
      ['platform', 'macos'],
      ['platform', 'android'],
      ['platform', 'web'],
    ],
  );
  assert.deepEqual(
    ['terminal', 'obsidian', 'vscode', 'browser-extension', 'library', 'game'].map((id) => {
      const badge = byId.get(id as ProjectBadgeId);
      return [badge?.groupId, badge?.nodeId];
    }),
    [
      ['tags', 'cli'],
      ['tags', 'obsidian'],
      ['tags', 'vscode'],
      ['tags', 'browser-extension'],
      ['category', 'libraries'],
      ['category', 'games'],
    ],
  );
});

test('badge target groups and static nodes exist in the real taxonomy', () => {
  const taxonomy = load(
    readFileSync(new URL('../src/data/taxonomy.yml', import.meta.url), 'utf8'),
  ) as {
    groups: Array<{
      id: string;
      kind: string;
      source?: string;
      nodes?: Array<{ id: string; children?: Array<{ id: string }> }>;
    }>;
  };

  for (const badge of PROJECT_BADGES) {
    const group = taxonomy.groups.find((candidate) => candidate.id === badge.groupId);
    assert.ok(group, `missing group for ${badge.id}`);
    if (group.kind === 'dynamic') {
      assert.equal(group.source, 'tags', badge.id);
      continue;
    }

    const nodes = group.nodes ?? [];
    const found = nodes.some(
      (node) =>
        node.id === badge.nodeId ||
        node.children?.some((child) => child.id === badge.nodeId),
    );
    assert.ok(found, `missing node ${badge.groupId}/${badge.nodeId}`);
  }
});

test('category duplicate rules cover singular/plural tag variants', () => {
  assert.deepEqual(categoryTagEquivalents('libraries'), ['libraries', 'library']);
  assert.deepEqual(categoryTagEquivalents('games'), ['games', 'game']);
  assert.deepEqual(categoryTagEquivalents('farsi'), ['farsi']);
  assert.deepEqual(categoryTagEquivalents('dev-tools'), ['dev-tools']);
});

test('libraries and fonts hide OS badges but keep non-OS badges', () => {
  assert.deepEqual(
    ids({
      platforms: ['linux', 'windows', 'macos', 'android', 'web'],
      interfaces: [],
      category: 'libraries',
      tags: ['cli', 'obsidian'],
    }),
    ['terminal', 'obsidian', 'library'],
  );

  assert.deepEqual(
    ids({
      platforms: ['linux', 'windows', 'macos', 'android', 'web'],
      interfaces: ['font'],
      category: 'apps',
      tags: ['obsidian'],
    }),
    ['obsidian'],
  );

  assert.deepEqual(
    ids({
      platforms: ['linux', 'windows', 'web'],
      interfaces: [],
      category: 'apps',
      tags: [],
    }),
    ['linux', 'windows', 'web'],
  );
});

test('visible tags drop badge and category duplicates and keep authored order', () => {
  const terminal = deriveProjectBadges({
    platforms: ['linux'],
    interfaces: [],
    category: 'dev-tools',
    tags: ['cli', 'dev-tools', 'gui', 'farsi'],
  });

  assert.deepEqual(
    visibleProjectTags(
      { category: 'dev-tools', tags: ['cli', 'dev-tools', 'gui', 'farsi', 'cli'] },
      terminal,
    ),
    ['gui', 'farsi'],
  );
  assert.deepEqual(
    visibleProjectTags(
      { category: 'dev-tools', tags: ['cli', 'dev-tools', 'gui', 'farsi'] },
      terminal,
      { hideGui: true },
    ),
    ['farsi'],
  );

  assert.deepEqual(
    visibleProjectTags({ category: 'farsi', tags: ['farsi', 'nlp', 'nlp'] }, []),
    ['nlp'],
  );

  const library = deriveProjectBadges({
    platforms: [],
    interfaces: [],
    category: 'libraries',
    tags: ['library', 'libraries', 'regex'],
  });
  assert.deepEqual(
    visibleProjectTags(
      { category: 'libraries', tags: ['library', 'libraries', 'regex'] },
      library,
    ),
    ['regex'],
  );

  const game = deriveProjectBadges({
    platforms: [],
    interfaces: [],
    category: 'games',
    tags: ['game', 'privacy'],
  });
  assert.deepEqual(
    visibleProjectTags({ category: 'games', tags: ['game', 'privacy'] }, game),
    ['privacy'],
  );
});

test('visible tags dedupe case-insensitively across language and category labels', () => {
  assert.equal(tagComparisonKey('  Rust '), 'rust');

  const visible = visibleProjectTags(
    {
      category: 'dev-tools',
      tags: ['Rust', 'rust', 'GUI', 'gui', 'Farsi', 'farsi', 'tools'],
    },
    [],
    {
      hideGui: true,
      languageLabel: 'RUST',
      categoryLabel: 'Tools',
    },
  );
  assert.deepEqual(visible, ['Farsi']);

  // The language chip and category label win over matching tags.
  const rust = {
    platforms: ['linux'],
    interfaces: [],
    category: 'dev-tools',
    tags: ['rust', 'farsi'],
  };
  const rustLanguage = visibleProjectLanguage('Rust', rust, 'ابزار برنامه‌نویسی');
  assert.equal(rustLanguage, 'Rust');
  const rustTags = visibleProjectTags(rust, [], {
    hideGui: true,
    languageLabel: rustLanguage,
  });
  assert.deepEqual(rustTags, ['farsi']);

  // The language chip is hidden when it repeats the category id or label.
  assert.equal(visibleProjectLanguage('FARSI', { category: 'farsi' }, 'فارسی‌سازی'), null);
  assert.equal(
    visibleProjectLanguage('rust', { category: 'dev-tools' }, 'ابزار برنامه‌نویسی'),
    'rust',
  );
  assert.equal(visibleProjectLanguage('  ', { category: 'apps' }), null);
  assert.equal(visibleProjectLanguage('Rust', { category: 'dev-tools' }, 'RUST'), null);

  // Guides/data repositories never show a language label.
  assert.equal(
    visibleProjectLanguage('Rust', { category: 'learning-data' }, 'آموزش و داده'),
    null,
  );
});

test('shown Library, Game and Terminal badges hide their category chip', () => {
  const library = deriveProjectBadges({
    platforms: [],
    interfaces: [],
    category: 'libraries',
    tags: [],
  });
  const game = deriveProjectBadges({
    platforms: [],
    interfaces: [],
    category: 'games',
    tags: [],
  });
  const terminal = deriveProjectBadges({
    platforms: [],
    interfaces: [],
    category: 'terminal',
    tags: ['cli'],
  });

  assert.equal(categoryCoveredByBadges('libraries', library), true);
  assert.equal(categoryCoveredByBadges('games', game), true);
  assert.equal(categoryCoveredByBadges('terminal', terminal), true);
  assert.equal(
    categoryCoveredByBadges(
      'terminal',
      deriveProjectBadges({
        platforms: [],
        interfaces: [],
        category: 'terminal',
        tags: [],
      }),
    ),
    false,
  );
  assert.equal(categoryCoveredByBadges('apps', library), false);
  assert.equal(categoryCoveredByBadges('libraries', []), false);
});

test('list-row tag limit keeps four tags and reports the hidden overflow', () => {
  assert.equal(LIST_TAG_LIMIT, 4);
  assert.deepEqual(limitProjectTags(['a', 'b', 'c', 'd', 'e', 'f']), {
    shown: ['a', 'b', 'c', 'd'],
    hidden: ['e', 'f'],
  });
  assert.deepEqual(limitProjectTags(['a', 'b']), {
    shown: ['a', 'b'],
    hidden: [],
  });
  assert.deepEqual(limitProjectTags(['a', 'b', 'c'], 0), {
    shown: [],
    hidden: ['a', 'b', 'c'],
  });
});

test('the added tags and renamed Obsidian title are present in project data', () => {
  const ab = readProject('ab-download-manager');
  const motmaenbash = readProject('motmaenbash');
  const iranDocker = readProject('iran-docker');
  const obsidian = readProject('obsidian-persian-calendar');

  assert.ok((ab.tags as string[]).includes('browser-extension'));
  assert.ok((motmaenbash.tags as string[]).includes('browser-extension'));
  assert.ok((iranDocker.tags as string[]).includes('cli'));
  assert.equal(obsidian.name, 'Persian Calendar for Obsidian');
});

test('Vazirmatn and the libraries category suppress OS badges from real data', () => {
  const vazirmatn = readProject('vazirmatn') as unknown as BadgeFixture;
  assert.equal(
    deriveProjectBadges(vazirmatn).some((badge) => badge.kind === 'os'),
    false,
  );

  for (const file of [
    '100-iranian-regex-patterns',
    'brinicle',
    'parbad',
    'pardakht',
    'persianlabs-icons',
    'persianlabs-ui',
    'simurgh',
  ]) {
    const project = readProject(file) as unknown as BadgeFixture;
    const badges = deriveProjectBadges(project);
    assert.equal(
      badges.some((badge) => badge.kind === 'os'),
      false,
      file,
    );
    assert.ok(
      badges.some((badge) => badge.id === 'library'),
      file,
    );
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSidebarCollectionHref,
  buildSidebarPresetHref,
  buildSidebarTagHref,
  type SidebarPreset,
} from '../src/lib/catalog-links.ts';
import { parseCatalogUrl } from '../src/lib/url-state.ts';

const groups = [
  {
    id: 'topics',
    param: 'topic',
    nodes: [{ id: 'persian' }, { id: 'font' }],
  },
  {
    id: 'platform',
    param: 'platform',
    nodes: [{ id: 'linux' }, { id: 'windows' }],
  },
  {
    id: 'language',
    param: 'language',
    nodes: [{ id: 'TypeScript' }, { id: 'Rust' }],
  },
  {
    id: 'developer',
    param: 'developer',
    nodes: [{ id: 'IamFILINT' }],
  },
  {
    id: 'persian-support',
    param: 'persian',
    nodes: [{ id: 'full' }, { id: 'partial' }],
  },
];

function parseHref(href: string, collectionIds: string[] = []) {
  const url = new URL(href, 'https://example.test');
  return {
    pathname: url.pathname,
    state: parseCatalogUrl(url.search, groups, collectionIds),
  };
}

test('sidebar preset link restores the unfiltered catalog', () => {
  const expected: Record<SidebarPreset, { sort: string; facets: object; quickFilters: string[] }> = {
    all: { sort: 'updated', facets: {}, quickFilters: [] },
  };

  for (const preset of Object.keys(expected) as SidebarPreset[]) {
    const { pathname, state } = parseHref(buildSidebarPresetHref(preset, groups, '/'));
    assert.equal(pathname, '/');
    assert.equal(state.q, '');
    assert.equal(state.scope, 'all');
    assert.equal(state.sort, expected[preset].sort);
    assert.deepEqual(state.facets, expected[preset].facets);
    assert.deepEqual(state.quickFilters, expected[preset].quickFilters);
    assert.equal(state.hasView, false);
  }
});

test('sidebar tag links restore the matching facet selection', () => {
  const topic = parseHref(buildSidebarTagHref('topics', 'persian', groups, '/'));
  assert.equal(topic.pathname, '/');
  assert.deepEqual(topic.state.facets, { topics: ['persian'] });
  assert.deepEqual(topic.state.quickFilters, []);

  const platform = parseHref(buildSidebarTagHref('platform', 'windows', groups, '/'));
  assert.deepEqual(platform.state.facets, { platform: ['windows'] });

  const language = parseHref(buildSidebarTagHref('language', 'TypeScript', groups, '/'));
  assert.deepEqual(language.state.facets, { language: ['TypeScript'] });

  const developer = parseHref(buildSidebarTagHref('developer', 'IamFILINT', groups, '/'));
  assert.deepEqual(developer.state.facets, { developer: ['IamFILINT'] });
});

test('sidebar catalog links respect the configured base URL', () => {
  assert.equal(
    buildSidebarPresetHref('all', groups, '/sudo98/'),
    '/sudo98/',
  );
  assert.equal(
    buildSidebarTagHref('topics', 'font', groups, '/sudo98/'),
    '/sudo98/?topic=font',
  );
});

test('sidebar links dropped unknown tag ids instead of emitting broken filters', () => {
  assert.equal(
    buildSidebarTagHref('topics', 'missing', groups, '/'),
    '/',
  );
});

test('sidebar collection links restore the selected collection on the catalog', () => {
  const parsed = parseHref(buildSidebarCollectionHref('games', groups, '/'), ['games']);
  assert.equal(parsed.pathname, '/');
  assert.equal(parsed.state.collection, 'games');
  assert.deepEqual(parsed.state.facets, {});
  assert.deepEqual(parsed.state.quickFilters, []);

  assert.equal(
    buildSidebarCollectionHref('games', groups, '/sudo98/'),
    '/sudo98/?collection=games',
  );
});

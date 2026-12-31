import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCatalogHref,
  buildTagHref,
  normalizeSearchText,
  normalizePersianChars,
  parseCatalogUrl,
  parseFacetParams,
  serializeCatalogUrl,
  type CatalogUrlState,
} from '../src/lib/url-state.ts';

const groups = [
  {
    id: 'topics',
    param: 'topic',
    nodes: [{ id: 'persian' }, { id: 'font' }],
  },
  {
    id: 'platform',
    param: 'platform',
    nodes: [{ id: 'linux', children: [{ id: 'linux.cli' }, { id: 'linux.tui' }] }],
  },
  {
    id: 'iran-link',
    param: 'iran_link',
    nodes: [{ id: 'iranian_made' }],
  },
  {
    id: 'developer',
    param: 'developer',
    nodes: [{ id: 'Amin-Sib' }, { id: 'IamFILINT' }],
  },
];

test('buildTagHref builds BASE_URL-aware links to the home page', () => {
  assert.equal(buildTagHref('topic', 'persian', '/'), '/?topic=persian');
  assert.equal(buildTagHref('topic', 'persian', '/sudo98/'), '/sudo98/?topic=persian');
  assert.equal(buildTagHref('topic', 'persian', '/sudo98'), '/sudo98/?topic=persian');
  assert.equal(buildTagHref('topic', 'persian', ' /sudo98// '), '/sudo98/?topic=persian');
  assert.equal(
    buildTagHref('iran_link', 'iranian_made', '/sudo98/'),
    '/sudo98/?iran_link=iranian_made',
  );
  assert.equal(buildTagHref('platform', 'linux.cli', '/'), '/?platform=linux.cli');
  assert.equal(buildTagHref('alt', 'some value', '/'), '/?alt=some+value');
  assert.equal(
    buildTagHref('developer', 'Amin-Sib', '/sudo98/'),
    '/sudo98/?developer=Amin-Sib',
  );
});

test('buildTagHref falls back to the site root outside Vite', () => {
  assert.equal(buildTagHref('topic', 'persian'), '/?topic=persian');
});

test('parseFacetParams reads single, repeated and comma-separated values', () => {
  assert.deepEqual(parseFacetParams('?topic=persian', groups), { topics: ['persian'] });
  assert.deepEqual(parseFacetParams('?topic=persian&topic=font', groups), {
    topics: ['persian', 'font'],
  });
  assert.deepEqual(parseFacetParams('?topic=persian,font', groups), {
    topics: ['persian', 'font'],
  });
  assert.deepEqual(parseFacetParams('?topic=font&topic=persian,font', groups), {
    topics: ['font', 'persian'],
  });
  assert.deepEqual(parseFacetParams('?platform=linux.cli&iran_link=iranian_made', groups), {
    platform: ['linux.cli'],
    'iran-link': ['iranian_made'],
  });
  assert.deepEqual(parseFacetParams('?developer=IamFILINT', groups), {
    developer: ['IamFILINT'],
  });
});

test('parseFacetParams ignores unknown params and unknown node ids', () => {
  assert.deepEqual(parseFacetParams('?nope=1&topic=zzz&platform=linux.missing', groups), {});
  assert.deepEqual(parseFacetParams('', groups), {});
});

test('tag links round-trip through parseFacetParams', () => {
  const href = buildTagHref('topic', 'font', '/sudo98/');
  const url = new URL(href, 'https://example.test');
  assert.equal(url.pathname, '/sudo98/');
  assert.deepEqual(parseFacetParams(url.search, groups), { topics: ['font'] });
});

test('shared Persian normalization is case- and letter-variant-insensitive', () => {
  assert.equal(normalizeSearchText('  كتاب  '), 'کتاب');
  assert.equal(normalizeSearchText('فارسي'), 'فارسی');
  assert.equal(normalizeSearchText('ABC'), 'abc');
  assert.equal(normalizePersianChars('كتاب').length, 'كتاب'.length);
});

test('normalization maps ZWNJ to a space and preserves string length', () => {
  assert.equal(normalizePersianChars('مي‌شود'), 'می شود');
  assert.equal(normalizePersianChars('جعبه‌ابزار').length, 'جعبه‌ابزار'.length);
  assert.equal(normalizeSearchText('جعبه‌ابزار'), 'جعبه ابزار');
  assert.equal(normalizeSearchText('جعبه ابزار'), 'جعبه ابزار');
  assert.equal(normalizeSearchText('  جعبه\u200c  ابزار  '), 'جعبه ابزار');
  assert.equal(normalizePersianChars('الف‌ب').indexOf(' '), 3);
});

test('normalization maps Persian and Arabic digits to ASCII', () => {
  assert.equal(normalizeSearchText('۱۲۳۴۵۶۷۸۹۰'), '1234567890');
  assert.equal(normalizeSearchText('١٢٣٤٥٦٧٨٩٠'), '1234567890');
  assert.equal(normalizeSearchText('نسخه ۱۲۳'), 'نسخه 123');
  assert.equal(normalizePersianChars('۱۲۳').length, '۱۲۳'.length);
});

const defaultCatalogState: CatalogUrlState = {
  q: '',
  scope: 'all',
  sort: 'updated',
  view: 'grid',
  collection: null,
  facets: {},
  quickFilters: [],
};

test('serializeCatalogUrl omits defaults and keeps base-aware empty href', () => {
  assert.equal(serializeCatalogUrl(defaultCatalogState, groups), '');
  assert.equal(buildCatalogHref(defaultCatalogState, groups, '/'), '/');
  assert.equal(buildCatalogHref(defaultCatalogState, groups, '/sudo98/'), '/sudo98/');

  const parsed = parseCatalogUrl('', groups);
  assert.equal(parsed.hasView, false);
  assert.equal(parsed.q, '');
  assert.equal(parsed.scope, 'all');
  assert.equal(parsed.sort, 'updated');
  assert.equal(parsed.view, 'grid');
  assert.equal(parsed.collection, null);
  assert.deepEqual(parsed.facets, {});
  assert.deepEqual(parsed.quickFilters, []);
});

test('catalog URL round-trips search, scope, sort, view, facets and quick filters', () => {
  const state: CatalogUrlState = {
    q: 'تقویم',
    scope: 'projects',
    sort: 'stars',
    view: 'list',
    collection: null,
    facets: {
      topics: ['persian', 'font'],
      platform: ['linux.cli'],
      'iran-link': ['iranian_made'],
    },
    quickFilters: ['needs-support', 'recent'],
  };

  const query = serializeCatalogUrl(state, groups);
  const params = new URLSearchParams(query);
  assert.equal(params.get('q'), 'تقویم');
  assert.equal(params.get('scope'), 'projects');
  assert.equal(params.get('sort'), 'stars');
  assert.equal(params.get('view'), 'list');
  assert.equal(params.get('topic'), 'persian,font');
  assert.equal(params.get('platform'), 'linux.cli');
  assert.equal(params.get('iran_link'), 'iranian_made');
  assert.equal(params.get('qf'), 'help,updated');

  const parsed = parseCatalogUrl(`?${query}`, groups);
  assert.equal(parsed.hasView, true);
  assert.equal(parsed.q, state.q);
  assert.equal(parsed.scope, state.scope);
  assert.equal(parsed.sort, state.sort);
  assert.equal(parsed.view, state.view);
  assert.deepEqual(parsed.facets, state.facets);
  assert.deepEqual(parsed.quickFilters, state.quickFilters);
});

test('buildCatalogHref stays BASE_URL-aware with a full state', () => {
  const state: CatalogUrlState = {
    ...defaultCatalogState,
    q: 'font',
    facets: { topics: ['persian', 'font'] },
    quickFilters: ['recent', 'needs-support'],
  };
  const href = buildCatalogHref(state, groups, '/sudo98/');
  const url = new URL(href, 'https://example.test');
  assert.equal(url.pathname, '/sudo98/');
  assert.equal(url.searchParams.get('q'), 'font');
  assert.equal(url.searchParams.get('topic'), 'persian,font');
  assert.equal(url.searchParams.get('qf'), 'updated,help');
  assert.equal(href.startsWith('/sudo98/?'), true);
});

test('added sort and developer filters round-trip through catalog URLs', () => {
  const state: CatalogUrlState = {
    ...defaultCatalogState,
    sort: 'added',
    facets: { developer: ['Amin-Sib'] },
  };

  const query = serializeCatalogUrl(state, groups);
  assert.equal(query, 'sort=added&developer=Amin-Sib');

  const parsed = parseCatalogUrl(`?${query}`, groups);
  assert.equal(parsed.sort, 'added');
  assert.deepEqual(parsed.facets, { developer: ['Amin-Sib'] });
});

test('parseCatalogUrl ignores invalid params and normalizes q', () => {
  const parsed = parseCatalogUrl(
    '?q=  font  &scope=bogus&sort=bogus&view=bogus&topic=persian,zzz&platform=linux.missing&qf=bogus,help&nope=1',
    groups,
  );
  assert.equal(parsed.q, 'font');
  assert.equal(parsed.scope, 'all');
  assert.equal(parsed.sort, 'updated');
  assert.equal(parsed.view, 'grid');
  assert.equal(parsed.hasView, false);
  assert.deepEqual(parsed.facets, { topics: ['persian'] });
  assert.deepEqual(parsed.quickFilters, ['needs-support']);
});

test('quick filter param accepts short aliases and canonical ids', () => {
  assert.deepEqual(
    parseCatalogUrl('?qf=updated,help,iranian,persian', groups).quickFilters,
    ['recent', 'needs-support', 'iranian-made', 'full-persian'],
  );
  assert.deepEqual(
    parseCatalogUrl('?qf=recent,needs-support,recent&qf=full-persian', groups).quickFilters,
    ['recent', 'needs-support', 'full-persian'],
  );
  assert.deepEqual(parseCatalogUrl('?qf=all,unknown', groups).quickFilters, []);
});

test('serializeCatalogUrl drops unknown facet and quick-filter ids', () => {
  const dirty = {
    ...defaultCatalogState,
    q: 'x',
    facets: { topics: ['persian', 'missing'], unknown: ['x'] },
    quickFilters: ['recent', 'nope'],
  } as unknown as CatalogUrlState;

  assert.equal(serializeCatalogUrl(dirty, groups), 'q=x&topic=persian&qf=updated');
});

test('parseCatalogUrl works without a leading question mark', () => {
  const parsed = parseCatalogUrl('topic=font&qf=updated', groups);
  assert.deepEqual(parsed.facets, { topics: ['font'] });
  assert.deepEqual(parsed.quickFilters, ['recent']);
});

test('catalog URL round-trips a curated collection and validates its id', () => {
  const state: CatalogUrlState = {
    ...defaultCatalogState,
    collection: 'games',
  };

  assert.equal(serializeCatalogUrl(state, groups, ['games', 'linux-tools']), 'collection=games');
  assert.equal(serializeCatalogUrl(state, groups), '');
  assert.equal(parseCatalogUrl('?collection=games', groups, ['games']).collection, 'games');
  assert.equal(parseCatalogUrl('?collection=games', groups, []).collection, null);
  assert.equal(parseCatalogUrl('?collection=  games  ', groups, ['games']).collection, 'games');
  assert.equal(parseCatalogUrl('?collection=missing', groups, ['games']).collection, null);
  assert.equal(parseCatalogUrl('?collection=', groups, ['games']).collection, null);

  const href = buildCatalogHref(state, groups, '/sudo98/', ['games']);
  assert.equal(href, '/sudo98/?collection=games');
  assert.equal(buildCatalogHref(state, groups, '/sudo98/', []), '/sudo98/');
});

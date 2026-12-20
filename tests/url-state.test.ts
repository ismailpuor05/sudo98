import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTagHref,
  normalizeSearchText,
  normalizePersianChars,
  parseFacetParams,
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
  assert.equal(normalizePersianChars('مي‌شود'), 'می‌شود');
  assert.equal(normalizePersianChars('كتاب').length, 'كتاب'.length);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SEARCH_BOOST,
  SEARCH_FIELDS,
  createProjectSearch,
  searchProjectResults,
  searchProjectSlugs,
} from '../src/lib/search.ts';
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

test('search config indexes tags with the approved boosts', () => {
  assert.deepEqual([...SEARCH_FIELDS], [
    'name',
    'tags',
    'alternative_to',
    'summary',
    'description',
  ]);
  assert.deepEqual(SEARCH_BOOST, {
    name: 4,
    tags: 2,
    alternative_to: 2,
    summary: 1,
    description: 1,
  });
});

test('ranking puts name above tags/alternative_to and summary last', () => {
  const projects = [
    makeProject({ slug: 'name-match', name: 'Persian Suite', summary: 'x' }),
    makeProject({ slug: 'tag-match', name: 'Suite One', summary: 'x', topics: ['persian'] }),
    makeProject({
      slug: 'alt-match',
      name: 'Suite Two',
      summary: 'x',
      alternative_to: ['Persian'],
    }),
    makeProject({ slug: 'summary-match', name: 'Suite Three', summary: 'persian tools' }),
    makeProject({ slug: 'unrelated', name: 'Suite Four', summary: 'nothing here' }),
  ];

  const index = createProjectSearch(projects, { persian: 'فارسی' });
  const results = searchProjectResults(index, 'persian');

  assert.equal(results[0], 'name-match');
  assert.equal(results.indexOf('tag-match') < results.indexOf('summary-match'), true);
  assert.equal(results.indexOf('alt-match') < results.indexOf('summary-match'), true);
  assert.equal(results.includes('unrelated'), false);
  assert.deepEqual(searchProjectSlugs(index, 'persian'), new Set(results));
});

test('tags index both raw topic ids and Persian labels', () => {
  const index = createProjectSearch(
    [makeProject({ slug: 'hazm', name: 'Hazm', summary: 'x', topics: ['nlp', 'persian'] })],
    { nlp: 'پردازش زبان طبیعی', persian: 'فارسی' },
  );

  assert.deepEqual(searchProjectResults(index, 'persian'), ['hazm']);
  assert.deepEqual(searchProjectResults(index, 'فارسی'), ['hazm']);
  assert.deepEqual(searchProjectResults(index, 'nlp'), ['hazm']);
  assert.deepEqual(searchProjectResults(index, 'پردازش'), ['hazm']);
});

test('search matches ي/ك variants and Persian digits', () => {
  const index = createProjectSearch([
    makeProject({ slug: 'ketab', name: 'کتاب', summary: 'x' }),
    makeProject({ slug: 'digits', name: 'نسخه 123', summary: 'y' }),
  ]);

  assert.deepEqual(searchProjectResults(index, 'كتاب'), ['ketab']);
  assert.deepEqual(searchProjectResults(index, '۱۲۳'), ['digits']);
  assert.deepEqual(searchProjectResults(index, '١٢٣'), ['digits']);
});

test('space and ZWNJ queries both match ZWNJ content', () => {
  const index = createProjectSearch([
    makeProject({ slug: 'zwnj', name: 'Hazm', summary: 'جعبه‌ابزار پردازش متن' }),
    makeProject({ slug: 'other', name: 'Other', summary: 'چیزی دیگر' }),
  ]);

  assert.deepEqual(searchProjectResults(index, 'جعبه ابزار'), ['zwnj']);
  assert.deepEqual(searchProjectResults(index, 'جعبه‌ابزار'), ['zwnj']);
  assert.deepEqual(searchProjectResults(index, 'ابزار'), ['zwnj']);

  // The reverse direction: spaced content, ZWNJ query.
  const spaced = createProjectSearch([
    makeProject({ slug: 'spaced', name: 'Plain', summary: 'جعبه ابزار ساده' }),
  ]);
  assert.deepEqual(searchProjectResults(spaced, 'جعبه‌ابزار'), ['spaced']);
});

test('empty or whitespace query returns no results', () => {
  const index = createProjectSearch([makeProject({ slug: 'a', name: 'A' })]);

  assert.deepEqual(searchProjectResults(index, '   '), []);
  assert.equal(searchProjectSlugs(index, '  '), null);
});

test('indexes the plain text of Markdown long descriptions at boost 1', () => {
  const index = createProjectSearch([
    makeProject({
      slug: 'long',
      name: 'Long',
      summary: 'خلاصه',
      long_description: {
        html: '<p>موتور تشخیص گفتار</p>',
        text: 'موتور تشخیص گفتار فارسی',
      },
    }),
    makeProject({ slug: 'other', name: 'Other', summary: 'چیز دیگر' }),
  ]);

  assert.deepEqual(searchProjectResults(index, 'گفتار'), ['long']);
  assert.deepEqual(searchProjectResults(index, 'تشخیص'), ['long']);
  assert.equal(searchProjectResults(index, 'other').includes('long'), false);
});

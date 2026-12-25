import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildProjectJsonLd,
  buildProjectPageUrl,
  serializeJsonLd,
} from '../src/lib/json-ld.ts';
import type { Project } from '../src/lib/types.ts';

function makeProject(partial: Partial<Project> & { slug: string }): Project {
  return {
    name: 'Hazm',
    summary: 'خلاصهٔ پروژه',
    repo: 'https://github.com/example/hazm',
    license: 'MIT',
    platforms: ['linux'],
    interfaces: ['library'],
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

test('builds required SoftwareSourceCode fields', () => {
  const jsonLd = buildProjectJsonLd(
    makeProject({
      slug: 'hazm',
      long_description: {
        html: '<p>توضیح کامل پروژه</p>',
        text: 'توضیح کامل پروژه',
      },
      topics: ['nlp', 'persian'],
      persian_support: 'full',
    }),
    { topicLabels: { nlp: 'پردازش زبان طبیعی', persian: 'فارسی' } },
  );

  assert.deepEqual(jsonLd, {
    '@context': 'https://schema.org',
    '@type': 'SoftwareSourceCode',
    name: 'Hazm',
    description: 'توضیح کامل پروژه',
    codeRepository: 'https://github.com/example/hazm',
    license: 'MIT',
    keywords: ['پردازش زبان طبیعی', 'فارسی'],
    inLanguage: 'fa',
  });
});

test('falls back to summary and raw topic ids, and omits missing optional fields', () => {
  const jsonLd = buildProjectJsonLd(
    makeProject({
      slug: 'plain',
      license: '  ',
      topics: ['cli', 'cli'],
      persian_support: 'none',
    }),
  );

  assert.equal(jsonLd.description, 'خلاصهٔ پروژه');
  assert.deepEqual(jsonLd.keywords, ['cli']);
  assert.equal('license' in jsonLd, false);
  assert.equal('inLanguage' in jsonLd, false);
  assert.equal('url' in jsonLd, false);
});

test('omits keywords entirely when a project has no topics', () => {
  const jsonLd = buildProjectJsonLd(makeProject({ slug: 'empty-topics', topics: [] }));
  assert.equal('keywords' in jsonLd, false);
});

test('sets inLanguage for partial Persian support but not unknown', () => {
  assert.equal(
    buildProjectJsonLd(makeProject({ slug: 'partial', persian_support: 'partial' })).inLanguage,
    'fa',
  );
  assert.equal(
    'inLanguage' in buildProjectJsonLd(makeProject({ slug: 'unknown', persian_support: 'unknown' })),
    false,
  );
});

test('adds url only when PUBLIC_SITE_URL is configured, respecting base', () => {
  const project = makeProject({ slug: 'hazm' });

  assert.equal(
    'url' in buildProjectJsonLd(project, { siteUrl: null, base: '/' }),
    false,
  );
  assert.equal(
    'url' in buildProjectJsonLd(project, { siteUrl: '', base: '/sudo98/' }),
    false,
  );

  assert.equal(
    buildProjectJsonLd(project, { siteUrl: 'https://example.com/', base: '/' }).url,
    'https://example.com/p/hazm',
  );
  assert.equal(
    buildProjectJsonLd(project, { siteUrl: 'https://example.com/', base: '/sudo98/' }).url,
    'https://example.com/sudo98/p/hazm',
  );
  assert.equal(
    buildProjectPageUrl('hazm', 'https://example.com', 'sudo98'),
    'https://example.com/sudo98/p/hazm',
  );
});

test('serializeJsonLd escapes closing script tags and line separators', () => {
  const serialized = serializeJsonLd({
    name: '</script><script>alert(1)</script>',
    note: 'a\u2028b\u2029c',
  });

  assert.equal(serialized.includes('</script>'), false);
  assert.equal(serialized.includes('<'), false);
  assert.equal(serialized.includes('\\u003c/script>'), true);
  assert.equal(serialized.includes('\\u2028'), true);
  assert.equal(serialized.includes('\\u2029'), true);
  assert.deepEqual(JSON.parse(serialized), {
    name: '</script><script>alert(1)</script>',
    note: 'a\u2028b\u2029c',
  });
});

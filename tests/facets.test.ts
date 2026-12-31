import test from 'node:test';
import assert from 'node:assert/strict';
import { projectMatchesFacet, projectMatchesNode } from '../src/lib/facets.ts';
import type { Project, TaxonomyNode } from '../src/lib/types.ts';

function makeProject(slug: string, license: string): Project {
  return {
    slug,
    name: slug,
    summary: '',
    repo: `https://github.com/example/${slug}`,
    license,
    platforms: ['linux'],
    interfaces: [],
    installs: [],
    category: 'farsi',
    tags: ['farsi'],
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
    developer: 'example',
    github_username: 'example',
    added_at: null,
  };
}

const licenseNode: TaxonomyNode = {
  id: 'MIT',
  label: 'MIT',
  match: { license: ['MIT'] },
};

test('license facet matches the scalar project license field', () => {
  const mit = makeProject('one', 'MIT');
  const apache = makeProject('two', 'Apache-2.0');

  assert.equal(projectMatchesFacet(mit, licenseNode.match), true);
  assert.equal(projectMatchesFacet(apache, licenseNode.match), false);
  assert.equal(projectMatchesNode(apache, licenseNode), false);
  assert.equal(projectMatchesNode(mit, licenseNode), true);
});

test('language facet matches stats.language and ignores missing language', () => {
  const stats = {
    repo: 'example/one',
    stars: 1,
    language: 'TypeScript',
    latest_version: null,
    released_at: null,
    pushed_at: null,
    archived: false,
    fetched_at: '2026-12-20T00:00:00Z',
  };
  const ts = { ...makeProject('one', 'MIT'), stats };
  const unknown = makeProject('two', 'MIT');
  const node: TaxonomyNode = {
    id: 'TypeScript',
    label: 'TypeScript',
    match: { language: ['TypeScript'] },
  };

  assert.equal(projectMatchesFacet(ts, node.match), true);
  assert.equal(projectMatchesFacet(unknown, node.match), false);
  assert.equal(projectMatchesNode(ts, node), true);
  assert.equal(projectMatchesNode(unknown, node), false);
});

test('developer facet matches the derived developer string', () => {
  const dev = { ...makeProject('one', 'MIT'), developer: 'IamFILINT' };
  const other = makeProject('two', 'MIT');
  const node: TaxonomyNode = {
    id: 'IamFILINT',
    label: 'IamFILINT',
    match: { developer: ['IamFILINT'] },
  };

  assert.equal(projectMatchesFacet(dev, node.match), true);
  assert.equal(projectMatchesFacet(other, node.match), false);
  assert.equal(projectMatchesNode(dev, node), true);
  assert.equal(projectMatchesNode(other, node), false);
});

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

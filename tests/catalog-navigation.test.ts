import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  catalogDestinationUrl,
  isPlainPrimaryClick,
  type CatalogClickModifiers,
} from '../src/lib/catalog-navigation.ts';
import { buildBootScript, type BootManifest } from '../src/lib/boot-prefs.ts';

function src(path: string): string {
  return readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
}

const plainClick: CatalogClickModifiers = {
  button: 0,
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  defaultPrevented: false,
};

test('only plain primary clicks are handled in place', () => {
  assert.equal(isPlainPrimaryClick(plainClick), true);
  assert.equal(isPlainPrimaryClick({ ...plainClick, button: 1 }), false);
  assert.equal(isPlainPrimaryClick({ ...plainClick, ctrlKey: true }), false);
  assert.equal(isPlainPrimaryClick({ ...plainClick, metaKey: true }), false);
  assert.equal(isPlainPrimaryClick({ ...plainClick, shiftKey: true }), false);
  assert.equal(isPlainPrimaryClick({ ...plainClick, altKey: true }), false);
  assert.equal(isPlainPrimaryClick({ ...plainClick, defaultPrevented: true }), false);
});

test('same-catalog filter links qualify while other pages and new-tab clicks stay native', () => {
  const current = 'https://example.test/sudo98/?q=old';
  const catalog = '/sudo98/';
  const attrs = { target: '', hasDownload: false };

  const topic = catalogDestinationUrl(
    'https://example.test/sudo98/?topic=persian',
    current,
    catalog,
    attrs,
  );
  assert.equal(topic?.search, '?topic=persian');

  const root = catalogDestinationUrl('https://example.test/sudo98/', current, catalog, attrs);
  assert.equal(root?.pathname, '/sudo98/');

  assert.equal(
    catalogDestinationUrl('https://example.test/sudo98/p/hazm', current, catalog, attrs),
    null,
  );
  assert.equal(
    catalogDestinationUrl('https://example.test/tags', current, catalog, attrs),
    null,
  );
  assert.equal(
    catalogDestinationUrl('https://external.test/sudo98/?topic=persian', current, catalog, attrs),
    null,
  );
  assert.equal(
    catalogDestinationUrl(
      'https://example.test/sudo98/?topic=persian',
      current,
      catalog,
      { target: '_blank', hasDownload: false },
    ),
    null,
  );
  assert.equal(
    catalogDestinationUrl(
      'https://example.test/sudo98/?topic=persian',
      current,
      catalog,
      { target: '', hasDownload: true },
    ),
    null,
  );
  assert.equal(
    catalogDestinationUrl(
      'https://example.test/sudo98/?topic=persian#top',
      current,
      catalog,
      attrs,
    ),
    null,
  );
});

test('boot hides filtered catalog content until hydration applies the URL', () => {
  const manifest: BootManifest = {
    sidebarIds: [],
    projectSlots: {},
    projectRanks: { updated: {}, added: {}, stars: {}, name: {} },
    projectSlugs: [],
    tagKeys: [],
  };
  const script = buildBootScript(manifest);
  assert.ok(script.includes("k!=='view'&&k!=='sort'"));
  assert.ok(script.includes("d.dataset.catalogPending='1'"));

  const css = src('styles/global.css');
  assert.ok(css.includes('html[data-catalog-pending] [data-catalog-content] { visibility: hidden; }'));
});

test('explorer intercepts catalog filter links with pushState and handles popstate', () => {
  const explorer = src('components/explorer/Explorer.tsx');

  assert.ok(explorer.includes('catalogDestinationUrl(anchor.href, window.location.href, homeHref'));
  assert.ok(explorer.includes('isPlainPrimaryClick(event)'));
  assert.ok(explorer.includes("document.addEventListener('click', onClick)"));
  assert.ok(explorer.includes('event.preventDefault()'));
  assert.ok(explorer.includes("window.history.pushState(null, '', next)"));
  assert.ok(explorer.includes('applyCatalogSearch(url.search, true)'));
  assert.ok(explorer.includes("window.addEventListener('popstate', onPopState)"));
  assert.ok(explorer.includes('applyCatalogSearch(window.location.search, false)'));
  assert.ok(explorer.includes('delete document.documentElement.dataset.catalogPending'));
  assert.ok(explorer.includes('data-catalog-content'));
});

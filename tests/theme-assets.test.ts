import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';

const globalCss = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
const logoSvg = readFileSync(new URL('../public/sudo98.svg', import.meta.url), 'utf8');
const faviconSvg = readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8');

test('default dark accent uses the softened coral and drops the old coral', () => {
  assert.equal(globalCss.includes('#f0705a'), false);
  assert.equal(globalCss.includes('--accent: #ff927f'), true);
  assert.equal(globalCss.includes('--accent-text: #ff927f'), true);
  assert.equal(globalCss.includes('--focus-ring: #ff927f'), true);
  assert.equal(globalCss.includes('--card-hover-border: #ff927f'), true);
  assert.equal(globalCss.includes('--link-hover: #ff927f'), true);
  assert.equal(globalCss.includes('--sidebar-active-icon: #ff927f'), true);
});

test('brand assets stay identical and use the softened coral underscore', () => {
  assert.equal(logoSvg, faviconSvg);
  assert.equal(logoSvg.includes('#f0705a'), false);
  assert.equal(logoSvg.includes('#ff927f'), true);
  assert.ok(statSync(new URL('../public/favicon.ico', import.meta.url)).size > 0);
});

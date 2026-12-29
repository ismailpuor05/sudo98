import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load } from 'js-yaml';
import {
  buildAiPrompt,
  buildAllowedValuesText,
  buildIssueUrl,
  packageManagerIds,
} from '../src/lib/submit.ts';
import {
  installOsValues,
  interfaceValues,
  iranLinkValues,
  linkTypeValues,
  persianSupportValues,
  platformValues,
  storeLinkTypeValues,
  worksInIranValues,
  type Taxonomy,
} from '../src/lib/types.ts';

const template = readFileSync(
  new URL('../docs/project-template.yml', import.meta.url),
  'utf8',
);
const taxonomy = load(
  readFileSync(new URL('../src/data/taxonomy.yml', import.meta.url), 'utf8'),
) as Taxonomy;
const packageManagers = packageManagerIds(taxonomy);
const reference = { template, packageManagers };

test('packageManagerIds reads the real taxonomy package-manager ids', () => {
  assert.ok(packageManagers.length > 0);
  assert.equal(packageManagers.includes('npm'), true);
  assert.equal(packageManagers.includes('f-droid'), true);
  assert.equal(new Set(packageManagers).size, packageManagers.length);
});

test('buildAllowedValuesText emits known enum values and never advertises unknown', () => {
  const allowed = buildAllowedValuesText(packageManagers);

  for (const value of [
    ...platformValues,
    ...interfaceValues,
    ...linkTypeValues,
    ...storeLinkTypeValues,
    ...installOsValues,
    ...persianSupportValues.filter((value) => value !== 'unknown'),
    ...worksInIranValues.filter((value) => value !== 'unknown'),
    ...iranLinkValues.filter((value) => value !== 'unknown'),
    ...packageManagers,
  ]) {
    assert.equal(allowed.includes(value), true, `missing allowed value ${value}`);
  }
  assert.equal(allowed.includes('links[].store types'), true);
  assert.equal(allowed.includes('unknown'), false);
  assert.equal(allowed.includes('works_in_iran: "yes" | "no"'), true);
});

test('buildAiPrompt includes the repo, rules, real template and allowed values', () => {
  const prompt = buildAiPrompt('  https://github.com/owner/repo  ', reference);

  assert.equal(prompt.includes('https://github.com/owner/repo'), true);
  assert.equal(prompt.includes('فقط از حقایقی'), true);
  assert.equal(prompt.includes('به زبان فارسی'), true);
  assert.equal(prompt.includes('ستاره'), true);
  assert.equal(prompt.includes('نسخه‌ها'), true);
  assert.equal(prompt.includes('مجوز'), true);
  assert.equal(prompt.includes('دستورهای نصب'), true);
  assert.equal(prompt.includes('فیلدهای اختیاری'), true);
  assert.equal(prompt.includes('هرگز unknown یا مقدار خالی ننویس'), true);
  assert.equal(prompt.includes('name، summary، repo و category'), true);
  for (const storeType of storeLinkTypeValues) {
    assert.equal(prompt.includes(storeType), true, `missing store type ${storeType}`);
  }
  assert.equal(prompt.includes('primary: true'), true);
  assert.equal(prompt.includes('script_url'), true);
  assert.equal(prompt.includes('tab مشترک'), true);
  assert.equal(prompt.includes('guide_label و guide_url'), true);
  assert.equal(prompt.includes('https://t.me/'), true);
  assert.equal(prompt.includes('needs_support'), true);
  assert.equal(prompt.includes('README'), true);
  assert.equal(prompt.includes('به‌جای حدس زدن'), true);
  assert.equal(prompt.includes(buildAllowedValuesText(packageManagers)), true);
  assert.equal(prompt.includes(template.trimEnd()), true);
});

test('buildAiPrompt keeps a calm marker when the optional repo link is blank', () => {
  const prompt = buildAiPrompt('   ', reference);

  assert.equal(prompt.includes('لینک مخزن پروژه: (لینک وارد نشده است)'), true);
  assert.equal(prompt.includes(template.trimEnd()), true);
});

test('buildIssueUrl encodes the pasted YAML and strips trailing slashes', () => {
  const yaml = 'name: "ابزار فارسی"\nsummary: توضیح فارسی آزمایشی';
  const url = buildIssueUrl(yaml, 'https://github.com/example/sudo98/');

  assert.notEqual(url, null);
  assert.equal(url!.startsWith('https://github.com/example/sudo98/issues/new?'), true);
  assert.equal(url!.includes(' '), false);

  const parsed = new URL(url!);
  assert.equal(parsed.searchParams.get('title'), 'پیشنهاد پروژه برای sudo98');
  assert.equal(parsed.searchParams.get('body'), yaml);
});

test('buildIssueUrl returns null when repoUrl is missing or YAML is blank', () => {
  const yaml = 'name: Test\nsummary: توضیح';

  assert.equal(buildIssueUrl(yaml, ''), null);
  assert.equal(buildIssueUrl(yaml, '   '), null);
  assert.equal(buildIssueUrl(yaml, null), null);
  assert.equal(buildIssueUrl(yaml, undefined), null);
  assert.equal(buildIssueUrl('   ', 'https://github.com/example/sudo98'), null);
});

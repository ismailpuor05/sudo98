import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildIssueUrl,
  buildSubmissionDraft,
  buildSubmissionPreview,
  emptySubmitForm,
  parseTopics,
  type SubmitFormValues,
} from '../src/lib/submit.ts';

function makeValues(partial: Partial<SubmitFormValues> = {}): SubmitFormValues {
  return {
    ...emptySubmitForm,
    name: 'Hazm',
    repo: 'https://github.com/roshan-research/hazm',
    summary: 'جعبه‌ابزار پردازش زبان طبیعی فارسی',
    iran_link: 'iranian_made',
    persian_support: 'full',
    works_in_iran: 'yes',
    topics: 'persian, nlp',
    ...partial,
  };
}

test('parseTopics splits on commas, Persian commas and newlines and dedupes', () => {
  assert.deepEqual(parseTopics('persian, nlp، persian\n calendar , '), [
    'persian',
    'nlp',
    'calendar',
  ]);
  assert.deepEqual(parseTopics('  '), []);
});

test('buildSubmissionDraft formats a structured Markdown/YAML draft', () => {
  const draft = buildSubmissionDraft(
    makeValues({ summary: 'ابزار "فارسی"', topics: 'persian, nlp, persian' }),
  );

  assert.equal(
    draft,
    [
      '## پیش‌نویس پروژهٔ sudo98',
      '',
      '```yaml',
      'name: "Hazm"',
      'repo: "https://github.com/roshan-research/hazm"',
      'summary: "ابزار \\"فارسی\\""',
      'iran_link: iranian_made',
      'persian_support: full',
      'works_in_iran: "yes"',
      'topics: ["persian", "nlp"]',
      '```',
    ].join('\n'),
  );
  assert.equal(draft.includes('### یادداشت'), false);
});

test('buildSubmissionDraft appends a trimmed note section only when present', () => {
  const draft = buildSubmissionDraft(makeValues({ note: '  نیاز به بررسی مجوز  ' }));

  assert.equal(draft.endsWith('\n\n### یادداشت\n\nنیاز به بررسی مجوز'), true);
  assert.equal(buildSubmissionDraft(makeValues({ note: '   ' })).includes('یادداشت'), false);
});

test('buildSubmissionPreview shows only YAML fields without heading, fences or note', () => {
  const values = makeValues({ note: 'یادداشت آزمایشی' });
  const preview = buildSubmissionPreview(values);

  assert.equal(preview.includes('##'), false);
  assert.equal(preview.includes('```'), false);
  assert.equal(preview.includes('یادداشت'), false);
  assert.equal(preview, [
    'name: "Hazm"',
    'repo: "https://github.com/roshan-research/hazm"',
    'summary: "جعبه‌ابزار پردازش زبان طبیعی فارسی"',
    'iran_link: iranian_made',
    'persian_support: full',
    'works_in_iran: "yes"',
    'topics: ["persian", "nlp"]',
  ].join('\n'));
  assert.equal(buildSubmissionDraft(values).includes(preview), true);
});

test('buildIssueUrl encodes Persian title/body safely and strips trailing slashes', () => {
  const values = makeValues({ name: 'ابزار فارسی', summary: 'توضیح فارسی آزمایشی' });
  const url = buildIssueUrl(values, 'https://github.com/example/sudo98/');

  assert.notEqual(url, null);
  assert.equal(url!.startsWith('https://github.com/example/sudo98/issues/new?'), true);
  assert.equal(url!.includes(' '), false);

  const parsed = new URL(url!);
  assert.equal(parsed.searchParams.get('title'), 'پیشنهاد پروژه: ابزار فارسی');
  assert.equal(parsed.searchParams.get('body'), buildSubmissionDraft(values));
});

test('buildIssueUrl returns null when repoUrl is empty or missing', () => {
  const values = makeValues();

  assert.equal(buildIssueUrl(values, ''), null);
  assert.equal(buildIssueUrl(values, '   '), null);
  assert.equal(buildIssueUrl(values, null), null);
  assert.equal(buildIssueUrl(values, undefined), null);
});

test('buildIssueUrl uses a calm fallback title when the project name is blank', () => {
  const url = buildIssueUrl(makeValues({ name: '  ' }), 'https://github.com/example/sudo98');

  assert.notEqual(url, null);
  assert.equal(
    new URL(url!).searchParams.get('title'),
    'پیشنهاد پروژه: پروژهٔ جدید',
  );
});

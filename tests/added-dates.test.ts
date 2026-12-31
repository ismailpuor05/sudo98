import test from 'node:test';
import assert from 'node:assert/strict';
import { parseGitAddedDates } from '../src/lib/added-dates.ts';

test('parseGitAddedDates maps added project YAML files to their first added commit', () => {
  const output = [
    '@@2026-12-20T11:05:18+03:30',
    '',
    'A\tsrc/content/projects/hazm.yml',
    'A\tsrc/content/projects/hazm.md',
    'A\tsrc/content/projects/nested/ignored.yml',
    '@@2026-12-28T18:31:33+03:30',
    '',
    'A\tsrc/content/projects/hazm.yml',
    'A\tsrc/content/projects/ab-download-manager.yml',
    '@@not-a-date',
    'A\tsrc/content/projects/ignored.yml',
  ].join('\r\n');

  assert.deepEqual([...parseGitAddedDates(output).entries()], [
    ['hazm', '2026-12-20T11:05:18+03:30'],
    ['ab-download-manager', '2026-12-28T18:31:33+03:30'],
  ]);
});

test('parseGitAddedDates carries the original date across renames', () => {
  const output = [
    '@@2026-12-29T09:37:26+03:30',
    '',
    'A\tsrc/content/projects/motmaenbash-android.yml',
    '@@2026-12-29T14:36:18+03:30',
    '',
    'R065\tsrc/content/projects/motmaenbash-android.yml\tsrc/content/projects/motmaenbash.yml',
    'A\tsrc/content/projects/motmaenbash.md',
  ].join('\n');

  assert.deepEqual([...parseGitAddedDates(output).entries()], [
    ['motmaenbash-android', '2026-12-29T09:37:26+03:30'],
    ['motmaenbash', '2026-12-29T09:37:26+03:30'],
  ]);
});

test('parseGitAddedDates still accepts plain --name-only output', () => {
  const dates = parseGitAddedDates(
    ['@@2026-12-20T11:05:18+03:30', 'src/content/projects/hazm.yml'].join('\n'),
  );
  assert.deepEqual([...dates.entries()], [['hazm', '2026-12-20T11:05:18+03:30']]);
});

test('parseGitAddedDates returns an empty map for empty or malformed output', () => {
  assert.equal(parseGitAddedDates('').size, 0);
  assert.equal(parseGitAddedDates('src/content/projects/orphan.yml\n').size, 0);
});

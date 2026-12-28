import test from 'node:test';
import assert from 'node:assert/strict';
import { formatJalaliDate } from '../src/lib/format.ts';

test('formatJalaliDate renders Jalali dates as YYYY-M-D with Latin digits and no padding', () => {
  assert.equal(formatJalaliDate('2026-12-28'), '1405-10-7');
  assert.equal(formatJalaliDate('2026-12-28T23:59:59Z'), '1405-10-7');
  assert.equal(formatJalaliDate('2026-12-04'), '1405-9-13');
  assert.equal(formatJalaliDate('2026-12-04T23:00:00Z'), '1405-9-13');
  assert.equal(formatJalaliDate('2024-03-20T12:00:00Z'), '1403-1-1');
  assert.equal(formatJalaliDate(new Date(Date.UTC(2026, 11, 28))), '1405-10-7');
});

test('formatJalaliDate returns an empty string for missing or invalid values', () => {
  assert.equal(formatJalaliDate(null), '');
  assert.equal(formatJalaliDate(undefined), '');
  assert.equal(formatJalaliDate(''), '');
  assert.equal(formatJalaliDate('not-a-date'), '');
  assert.equal(formatJalaliDate(new Date('invalid')), '');
});

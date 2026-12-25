import test from 'node:test';
import assert from 'node:assert/strict';
import { isTelegramUrl, projectLinkLabels } from '../src/lib/project-links.ts';

test('project link labels are Persian for every supported type', () => {
  assert.deepEqual(Object.keys(projectLinkLabels).sort(), [
    'docs',
    'donate',
    'telegram',
    'website',
  ]);
  for (const label of Object.values(projectLinkLabels)) {
    assert.equal(/[\u0600-\u06FF]/.test(label), true);
  }
});

test('Telegram links require https://t.me/... with a path', () => {
  assert.equal(isTelegramUrl('https://t.me/example'), true);
  assert.equal(isTelegramUrl('https://t.me/example/'), true);
  assert.equal(isTelegramUrl('https://t.me/+abc123'), true);

  assert.equal(isTelegramUrl('http://t.me/example'), false);
  assert.equal(isTelegramUrl('https://www.t.me/example'), false);
  assert.equal(isTelegramUrl('https://telegram.me/example'), false);
  assert.equal(isTelegramUrl('https://t.me/'), false);
  assert.equal(isTelegramUrl('https://t.me'), false);
  assert.equal(isTelegramUrl('https://t.me.evil.example/example'), false);
  assert.equal(isTelegramUrl('https://evil.example/t.me/example'), false);
  assert.equal(isTelegramUrl('https://user:pass@t.me/example'), false);
  assert.equal(isTelegramUrl('javascript:alert(1)'), false);
});

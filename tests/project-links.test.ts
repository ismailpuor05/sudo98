import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isStoreLinkType,
  isTelegramUrl,
  isValidStoreUrl,
  projectLinkLabels,
  storeLinkUrlHints,
} from '../src/lib/project-links.ts';
import { storeLinkTypeValues } from '../src/lib/types.ts';

test('project link labels are Persian for every supported type', () => {
  assert.deepEqual(Object.keys(projectLinkLabels).sort(), [
    'cafebazaar',
    'chrome_extension',
    'docs',
    'donate',
    'fdroid',
    'firefox_addon',
    'flathub',
    'google_play',
    'microsoft_store',
    'myket',
    'telegram',
    'website',
  ]);
  for (const label of Object.values(projectLinkLabels)) {
    assert.equal(/[\u0600-\u06FF]/.test(label), true);
  }
});

test('every store link type has a canonical https URL hint', () => {
  for (const type of storeLinkTypeValues) {
    assert.equal(isStoreLinkType(type), true);
    assert.equal(storeLinkUrlHints[type].startsWith('https://'), true);
  }
  assert.equal(isStoreLinkType('website'), false);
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

test('Google Play store URLs require https and an app id on play.google.com', () => {
  assert.equal(
    isValidStoreUrl(
      'google_play',
      'https://play.google.com/store/apps/details?id=com.example.app',
    ),
    true,
  );
  assert.equal(
    isValidStoreUrl(
      'google_play',
      'https://play.google.com/store/apps/details?id=com.example.app&hl=en',
    ),
    true,
  );

  for (const url of [
    'http://play.google.com/store/apps/details?id=com.example.app',
    'https://play.google.com.evil.example/store/apps/details?id=com.example.app',
    'https://play.google.com/store/apps/details',
    'https://play.google.com/store/apps/developer?id=example',
    'https://evil.example/store/apps/details?id=com.example.app',
  ]) {
    assert.equal(isValidStoreUrl('google_play', url), false, url);
  }
});

test('F-Droid store URLs require https and a package path', () => {
  assert.equal(
    isValidStoreUrl('fdroid', 'https://f-droid.org/packages/com.example.app/'),
    true,
  );
  assert.equal(
    isValidStoreUrl('fdroid', 'https://f-droid.org/en/packages/com.example.app'),
    true,
  );

  for (const url of [
    'http://f-droid.org/packages/com.example.app',
    'https://f-droid.org/packages/',
    'https://f-droid.org/apps/com.example.app',
    'https://f-droid.org.evil.example/packages/com.example.app',
  ]) {
    assert.equal(isValidStoreUrl('fdroid', url), false, url);
  }
});

test('Flathub store URLs require https and an app path', () => {
  assert.equal(
    isValidStoreUrl('flathub', 'https://flathub.org/apps/com.example.App'),
    true,
  );
  assert.equal(
    isValidStoreUrl('flathub', 'https://flathub.org/apps/details/com.example.App'),
    true,
  );

  for (const url of [
    'http://flathub.org/apps/com.example.App',
    'https://flathub.org/apps/',
    'https://flathub.org/app/com.example.App',
    'https://flathub.org.evil.example/apps/com.example.App',
  ]) {
    assert.equal(isValidStoreUrl('flathub', url), false, url);
  }
});

test('Microsoft Store URLs accept official apps.microsoft.com and microsoft.com forms', () => {
  for (const url of [
    'https://apps.microsoft.com/detail/9NBLGGH4R315',
    'https://apps.microsoft.com/store/detail/9NBLGGH4R315',
    'https://www.microsoft.com/store/productId/9NBLGGH4R315',
    'https://www.microsoft.com/en-us/store/apps/9NBLGGH4R315',
  ]) {
    assert.equal(isValidStoreUrl('microsoft_store', url), true, url);
  }

  for (const url of [
    'http://apps.microsoft.com/detail/9NBLGGH4R315',
    'https://apps.microsoft.com/detail/',
    'https://apps.microsoft.com/store/detail',
    'https://apps.microsoft.com.evil.example/detail/9NBLGGH4R315',
    'https://www.microsoft.com/store/',
  ]) {
    assert.equal(isValidStoreUrl('microsoft_store', url), false, url);
  }
});

test('Firefox add-on URLs require https and an addon path on addons.mozilla.org', () => {
  assert.equal(
    isValidStoreUrl('firefox_addon', 'https://addons.mozilla.org/firefox/addon/ublock-origin/'),
    true,
  );
  assert.equal(
    isValidStoreUrl('firefox_addon', 'https://addons.mozilla.org/en-US/firefox/addon/ublock-origin'),
    true,
  );

  for (const url of [
    'http://addons.mozilla.org/firefox/addon/ublock-origin',
    'https://addons.mozilla.org/firefox/addon/',
    'https://addons.mozilla.org/chrome/addon/ublock-origin',
    'https://addons.mozilla.org.evil.example/firefox/addon/ublock-origin',
  ]) {
    assert.equal(isValidStoreUrl('firefox_addon', url), false, url);
  }
});

test('Chrome extension URLs require https and official Chrome Web Store hosts', () => {
  for (const url of [
    'https://chromewebstore.google.com/detail/ublock-origin/cjpalhdlnbpafiamejdnhcphjbkeiagm',
    'https://chrome.google.com/webstore/detail/ublock-origin/cjpalhdlnbpafiamejdnhcphjbkeiagm',
  ]) {
    assert.equal(isValidStoreUrl('chrome_extension', url), true, url);
  }

  for (const url of [
    'http://chromewebstore.google.com/detail/ublock-origin/abc',
    'https://chromewebstore.google.com/detail/',
    'https://chromewebstore.google.com/',
    'https://chrome.google.com/webstore/category/extensions',
    'https://chromewebstore.google.com.evil.example/detail/ublock-origin/abc',
  ]) {
    assert.equal(isValidStoreUrl('chrome_extension', url), false, url);
  }
});

test('Cafe Bazaar and Myket URLs require https and an app path on their official domains', () => {
  for (const [type, url] of [
    ['cafebazaar', 'https://cafebazaar.ir/app/com.example.app'],
    ['cafebazaar', 'https://cafebazaar.ir/app/com.example.app/'],
    ['myket', 'https://myket.ir/app/com.example.app'],
    ['myket', 'https://myket.ir/app/com.example.app/'],
  ] as const) {
    assert.equal(isValidStoreUrl(type, url), true, url);
  }

  for (const [type, url] of [
    ['cafebazaar', 'http://cafebazaar.ir/app/com.example.app'],
    ['cafebazaar', 'https://cafebazaar.ir/app/'],
    ['cafebazaar', 'https://cafebazaar.ir/com.example.app'],
    ['cafebazaar', 'https://cafebazaar.ir.evil.example/app/com.example.app'],
    ['cafebazaar', 'https://myket.ir/app/com.example.app'],
    ['myket', 'http://myket.ir/app/com.example.app'],
    ['myket', 'https://myket.ir/app/'],
    ['myket', 'https://myket.ir/com.example.app'],
    ['myket', 'https://myket.ir.evil.example/app/com.example.app'],
    ['myket', 'https://cafebazaar.ir/app/com.example.app'],
  ] as const) {
    assert.equal(isValidStoreUrl(type, url), false, url);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  collectionsFileSchema,
  projectSchema,
  taxonomyFileSchema,
  videoUrlSchema,
} from '../src/lib/schemas.ts';

const baseProject = {
  name: 'Example',
  summary: 'خلاصهٔ نمونه',
  repo: 'https://github.com/example/repo',
  license: 'MIT',
  platforms: ['linux'],
  category: 'dev-tools',
  tags: ['cli'],
  persian_support: 'unknown',
  works_in_iran: 'unknown',
  iran_link: 'unknown',
};

function issueMessages(result: { success: boolean; error?: { issues: { message: string }[] } }) {
  return result.success ? [] : (result.error?.issues.map((issue) => issue.message) ?? []);
}

test('accepts links, videos and fills optional defaults', () => {
  const parsed = projectSchema.parse({
    ...baseProject,
    links: [
      { type: 'website', url: 'https://example.com' },
      { type: 'docs', url: 'http://example.com/docs' },
      { type: 'telegram', url: 'https://t.me/example' },
      { type: 'donate', url: 'https://github.com/sponsors/example' },
    ],
    videos: [
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ ',
      'https://www.aparat.com/v/axylso9',
    ],
  });

  assert.equal(parsed.links.length, 4);
  assert.equal(parsed.videos.length, 2);
  assert.equal(parsed.videos[0], 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  assert.equal(parsed.needs_support, false);

  const defaults = projectSchema.parse(baseProject);
  assert.deepEqual(defaults.links, []);
  assert.deepEqual(defaults.videos, []);
  assert.deepEqual(defaults.interfaces, []);
  assert.deepEqual(defaults.installs, []);
});

test('rejects non-http URLs for repo links and support URLs', () => {
  for (const key of ['repo', 'support_url'] as const) {
    const result = projectSchema.safeParse({
      ...baseProject,
      [key]: 'javascript:alert(1)',
    });
    assert.equal(result.success, false, key);
  }

  const badLink = projectSchema.safeParse({
    ...baseProject,
    links: [{ type: 'website', url: 'data:text/html,<script>alert(1)</script>' }],
  });
  assert.equal(badLink.success, false);
});

test('rejects duplicate link types and invalid Telegram hosts', () => {
  const duplicate = projectSchema.safeParse({
    ...baseProject,
    links: [
      { type: 'website', url: 'https://example.com' },
      { type: 'website', url: 'https://example.org' },
    ],
  });
  assert.equal(duplicate.success, false);
  assert.equal(
    issueMessages(duplicate).some((message) => message.includes('Only one "website"')),
    true,
  );

  const badTelegram = projectSchema.safeParse({
    ...baseProject,
    links: [{ type: 'telegram', url: 'https://example.com/telegram' }],
  });
  assert.equal(badTelegram.success, false);
  assert.equal(
    issueMessages(badTelegram).some((message) => message.includes('Telegram links')),
    true,
  );
});

test('accepts store links and validates their official https URLs', () => {
  const valid = projectSchema.safeParse({
    ...baseProject,
    links: [
      {
        type: 'google_play',
        url: 'https://play.google.com/store/apps/details?id=com.example.app',
      },
      { type: 'fdroid', url: 'https://f-droid.org/packages/com.example.app/' },
      { type: 'flathub', url: 'https://flathub.org/apps/com.example.App' },
      {
        type: 'microsoft_store',
        url: 'https://apps.microsoft.com/detail/9NBLGGH4R315',
      },
      {
        type: 'firefox_addon',
        url: 'https://addons.mozilla.org/firefox/addon/ublock-origin/',
      },
      {
        type: 'chrome_extension',
        url: 'https://chromewebstore.google.com/detail/ublock-origin/cjpalhdlnbpafiamejdnhcphjbkeiagm',
      },
      { type: 'cafebazaar', url: 'https://cafebazaar.ir/app/com.example.app' },
      { type: 'myket', url: 'https://myket.ir/app/com.example.app' },
    ],
  });
  assert.equal(valid.success, true);

  const badStore = projectSchema.safeParse({
    ...baseProject,
    links: [
      { type: 'google_play', url: 'https://example.com/store/apps/details?id=x' },
    ],
  });
  assert.equal(badStore.success, false);
  assert.equal(
    issueMessages(badStore).some((message) => message.includes('official store domain')),
    true,
  );

  const httpStore = projectSchema.safeParse({
    ...baseProject,
    links: [
      {
        type: 'flathub',
        url: 'http://flathub.org/apps/com.example.App',
      },
    ],
  });
  assert.equal(httpStore.success, false);
});

test('rejects unsupported, non-canonical and duplicate videos', () => {
  for (const value of [
    'https://vimeo.com/123',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    'javascript:alert(1)',
  ]) {
    assert.equal(videoUrlSchema.safeParse(value).success, false, value);
  }

  const duplicate = projectSchema.safeParse({
    ...baseProject,
    videos: [
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      'https://youtu.be/dQw4w9WgXcQ',
    ],
  });
  assert.equal(duplicate.success, false);
  assert.equal(
    issueMessages(duplicate).some((message) => message.includes('only be listed once')),
    true,
  );
});

test('keeps the existing primary install and support-note rules', () => {
  const twoPrimaries = projectSchema.safeParse({
    ...baseProject,
    installs: [
      { manager: 'npm', command: 'npm i one', primary: true, os: ['linux'] },
      { manager: 'pip', command: 'pip install one', primary: true, os: ['linux'] },
    ],
  });
  assert.equal(twoPrimaries.success, false);

  const missingNote = projectSchema.safeParse({ ...baseProject, needs_support: true });
  assert.equal(missingNote.success, false);
});

test('accepts the font interface and grouped install tab metadata', () => {
  const parsed = projectSchema.parse({
    ...baseProject,
    interfaces: ['font'],
    installs: [
      {
        manager: 'dnf',
        command: 'dnf install example-vf-fonts',
        primary: false,
        os: ['linux'],
        tab: 'dnf',
        label: 'نسخهٔ اصلی (فونت متغیر)',
      },
      {
        manager: 'dnf',
        command: 'dnf install example-fonts-all',
        primary: false,
        os: ['linux'],
        tab: 'dnf',
        label: 'همهٔ نسخه‌ها',
      },
    ],
  });

  assert.deepEqual(parsed.interfaces, ['font']);
  assert.equal(parsed.installs[0].tab, 'dnf');
  assert.equal(parsed.installs[1].label, 'همهٔ نسخه‌ها');
});

test('accepts a dynamic license taxonomy group', () => {
  const parsed = taxonomyFileSchema.parse({
    groups: [
      {
        id: 'license',
        label: 'مجوز',
        param: 'license',
        kind: 'dynamic',
        source: 'license',
      },
    ],
  });

  assert.equal(parsed.groups[0].source, 'license');
  assert.equal(parsed.groups[0].kind, 'dynamic');
});

test('accepts an optional ISO added_at and rejects invalid dates', () => {
  for (const added_at of ['2026-12-28', '2026-12-28T18:31:33+03:30']) {
    const parsed = projectSchema.parse({ ...baseProject, added_at });
    assert.equal(parsed.added_at, added_at);
  }

  for (const added_at of ['not-a-date', '2026-13-40', '2026/12/28']) {
    assert.equal(
      projectSchema.safeParse({ ...baseProject, added_at }).success,
      false,
      added_at,
    );
  }
});

test('accepts a dynamic developer taxonomy group and facet matches', () => {
  const parsed = taxonomyFileSchema.parse({
    groups: [
      {
        id: 'developer',
        label: 'توسعه‌دهنده‌ها',
        param: 'developer',
        kind: 'dynamic',
        source: 'developer',
        nodes: [
          { id: 'IamFILINT', label: 'IamFILINT', match: { developer: ['IamFILINT'] } },
        ],
      },
    ],
  });

  assert.equal(parsed.groups[0].source, 'developer');
  assert.deepEqual(parsed.groups[0].nodes[0].match.developer, ['IamFILINT']);
});

test('accepts a dynamic language taxonomy group and language facet matches', () => {
  const parsed = taxonomyFileSchema.parse({
    groups: [
      {
        id: 'language',
        label: 'زبان‌ها',
        param: 'language',
        kind: 'dynamic',
        source: 'language',
        nodes: [
          { id: 'TypeScript', label: 'TypeScript', match: { language: ['TypeScript'] } },
        ],
      },
    ],
  });

  assert.equal(parsed.groups[0].source, 'language');
  assert.deepEqual(parsed.groups[0].nodes[0].match.language, ['TypeScript']);
});

test('requires an OS list and a review URL for script installs', () => {
  const missingOs = projectSchema.safeParse({
    ...baseProject,
    installs: [{ manager: 'pip', command: 'pip install one', primary: true }],
  });
  assert.equal(missingOs.success, false);

  const scriptWithoutUrl = projectSchema.safeParse({
    ...baseProject,
    installs: [
      {
        manager: 'script',
        command: 'curl https://example.com/install.sh | bash',
        primary: true,
        os: ['linux'],
      },
    ],
  });
  assert.equal(scriptWithoutUrl.success, false);
  assert.equal(
    issueMessages(scriptWithoutUrl).some((message) => message.includes('script_url')),
    true,
  );

  const scriptWithUrl = projectSchema.safeParse({
    ...baseProject,
    installs: [
      {
        manager: 'script',
        command: 'curl https://example.com/install.sh | bash',
        primary: true,
        os: ['linux'],
        script_url: 'https://example.com/install.sh',
      },
    ],
  });
  assert.equal(scriptWithUrl.success, true);

  const partialGuide = projectSchema.safeParse({
    ...baseProject,
    installs: [
      {
        manager: 'pip',
        command: 'pip install one',
        primary: true,
        os: ['linux'],
        guide_label: 'Docker guide',
      },
    ],
  });
  assert.equal(partialGuide.success, false);
});

test('accepts curated collections, defaults member lists and rejects duplicate ids', () => {
  const parsed = collectionsFileSchema.parse({
    collections: [
      { id: 'linux-tools', title: 'دنیای پنگوئن‌ها', icon: 'Terminal' },
      {
        id: 'games',
        title: 'بازی',
        icon: 'Gamepad2',
        categories: ['games'],
        projects: ['fun-game'],
      },
    ],
  });

  assert.deepEqual(parsed.collections[0].categories, []);
  assert.deepEqual(parsed.collections[0].tags, []);
  assert.deepEqual(parsed.collections[0].projects, []);
  assert.deepEqual(parsed.collections[1].projects, ['fun-game']);

  const duplicate = collectionsFileSchema.safeParse({
    collections: [
      { id: 'same', title: 'یکی', icon: 'Layers' },
      { id: 'same', title: 'دو', icon: 'Layers' },
    ],
  });
  assert.equal(duplicate.success, false);
  assert.equal(
    issueMessages(duplicate).some((message) => message.includes('Duplicate collection id')),
    true,
  );
});

test('optional project fields can be omitted and default internally without visible placeholders', () => {
  const minimal = {
    name: 'Minimal',
    summary: 'خلاصهٔ نمونه',
    repo: 'https://github.com/example/minimal',
    category: 'dev-tools',
  tags: ['cli'],
  };
  const parsed = projectSchema.parse(minimal);

  assert.equal(parsed.license, '');
  assert.deepEqual(parsed.platforms, []);
  assert.deepEqual(parsed.interfaces, []);
  assert.deepEqual(parsed.installs, []);
  assert.deepEqual(parsed.links, []);
  assert.deepEqual(parsed.videos, []);
  assert.equal(parsed.persian_support, 'unknown');
  assert.equal(parsed.works_in_iran, 'unknown');
  assert.equal(parsed.iran_link, 'unknown');
  assert.equal(parsed.needs_support, false);

  const withUnknown = projectSchema.parse({
    ...minimal,
    persian_support: 'unknown',
    works_in_iran: 'unknown',
    iran_link: 'unknown',
    platforms: [],
  });
  assert.equal(withUnknown.persian_support, 'unknown');
  assert.equal(withUnknown.license, '');
  assert.deepEqual(withUnknown.platforms, []);

  // Omitted optional fields are accepted; blank values still fail validation.
  assert.equal(projectSchema.safeParse({ ...minimal, license: '' }).success, false);
});

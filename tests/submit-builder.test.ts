import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load } from 'js-yaml';
import {
  BUILDER_DRAFT_KEY,
  MAX_ISSUE_URL_LENGTH,
  builderFileName,
  buildPreviewProject,
  buildProjectRaw,
  createEmptyBuilderState,
  createEmptyInstallRow,
  createEmptyLinkRow,
  dumpProjectYaml,
  effectiveLicense,
  findDuplicateRepo,
  hasBuilderContent,
  isIssueUrlTooLong,
  normalizeRepoUrl,
  parseBuilderState,
  resolveBuilderSlug,
  serializeBuilderState,
  slugifyName,
  toggleArrayValue,
  validateBuilderState,
  validateSlug,
  type BuilderState,
} from '../src/lib/submit-builder.ts';
import { projectSchema } from '../src/lib/schemas.ts';
import { buildIssueUrl, packageManagerIds } from '../src/lib/submit.ts';
import type { Taxonomy } from '../src/lib/types.ts';

const taxonomy = load(
  readFileSync(new URL('../src/data/taxonomy.yml', import.meta.url), 'utf8'),
) as Taxonomy;
const packageManagers = packageManagerIds(taxonomy);

function validState(patch: Partial<BuilderState> = {}): BuilderState {
  return {
    ...createEmptyBuilderState(),
    name: 'My App',
    summary: 'یک ابزار فارسی برای آزمایش.',
    repo: 'https://github.com/example/my-app',
    license: 'MIT',
    platforms: ['linux', 'web'],
    topics: ['cli', 'persian'],
    ...patch,
  };
}

function validate(state: BuilderState) {
  return validateBuilderState(state, { packageManagers });
}

test('builder defaults preselect unknown for the three required enums and emit nothing else', () => {
  const state = createEmptyBuilderState();

  assert.equal(state.persianSupport, 'unknown');
  assert.equal(state.worksInIran, 'unknown');
  assert.equal(state.iranLink, 'unknown');
  assert.deepEqual(state.platforms, []);
  assert.deepEqual(state.topics, []);
  assert.deepEqual(state.installs, []);
  assert.deepEqual(state.links, []);
  assert.deepEqual(state.videos, []);
  assert.equal(state.needsSupport, false);
  assert.equal(hasBuilderContent(state), false);
  assert.equal(BUILDER_DRAFT_KEY, 'sudo98-submit-builder');

  const raw = buildProjectRaw(state);
  assert.deepEqual(raw, {
    persian_support: 'unknown',
    works_in_iran: 'unknown',
    iran_link: 'unknown',
  });
  assert.equal('interfaces' in raw, false);
  assert.equal('installs' in raw, false);
  assert.equal('links' in raw, false);
  assert.equal('videos' in raw, false);
  assert.equal('needs_support' in raw, false);
  assert.equal('alternative_to' in raw, false);
});

test('empty state validation lists every required field and the slug', () => {
  const result = validate(createEmptyBuilderState());

  assert.equal(result.valid, false);
  assert.equal(result.data, null);
  for (const key of [
    'name',
    'summary',
    'repo',
    'license',
    'platforms',
    'topics',
    'slug',
  ]) {
    assert.ok(result.errors[key], `expected an error for ${key}`);
    assert.ok(result.issues.some((issue) => issue.key === key), `expected issue chip for ${key}`);
  }
  assert.equal(result.issues[0].key, 'name');
});

test('slugifyName only creates slugs for Latin names', () => {
  assert.equal(slugifyName('My   Cool App!'), 'my-cool-app');
  assert.equal(slugifyName('  Hello World  '), 'hello-world');
  assert.equal(slugifyName('ابزار فارسی'), '');
  assert.equal(slugifyName('My ابزار'), '');
  assert.equal(slugifyName('!!!'), '');
});

test('builder slug auto-generates for Latin names and respects manual edits', () => {
  const auto = validState({ name: 'My Cool App', slug: '', slugEdited: false });
  assert.equal(resolveBuilderSlug(auto), 'my-cool-app');

  const persian = validState({ name: 'ابزار فارسی', slug: '', slugEdited: false });
  assert.equal(resolveBuilderSlug(persian), '');

  const mixed = validState({ name: 'ابزار CLI', slug: '', slugEdited: false });
  assert.equal(resolveBuilderSlug(mixed), '');

  const manual = validState({ name: 'My Cool App', slug: 'custom-file', slugEdited: true });
  assert.equal(resolveBuilderSlug(manual), 'custom-file');
  assert.equal(validate(manual).valid, true);

  assert.equal(validateSlug('my-app-2'), null);
  assert.ok(validateSlug(''));
  assert.ok(validateSlug('My-App'));
  assert.ok(validateSlug('my_app'));
  assert.ok(validateSlug('-my-app'));
  assert.equal(builderFileName('my-app'), 'my-app.yml');
});

test('valid state builds YAML from raw chosen values and round-trips through the schema', () => {
  const state = validState({
    name: '  My App  ',
    summary: '  خلاصه  ',
    repo: 'https://github.com/example/my-app ',
    topics: ['cli'],
    platforms: ['linux'],
  });
  const result = validate(state);

  assert.equal(result.valid, true);
  assert.ok(result.data);
  assert.equal(result.slug, 'my-app');
  assert.equal(result.slugError, null);

  const raw = buildProjectRaw(state);
  assert.equal(raw.name, 'My App');
  assert.equal(raw.summary, 'خلاصه');
  assert.equal(raw.repo, 'https://github.com/example/my-app');
  assert.equal('interfaces' in raw, false);
  assert.equal('installs' in raw, false);
  assert.equal('links' in raw, false);
  assert.equal('videos' in raw, false);
  assert.equal('alternative_to' in raw, false);
  assert.equal('needs_support' in raw, false);

  const parsed = load(result.yaml) as Record<string, unknown>;
  assert.deepEqual(parsed, raw);
  assert.equal(result.yaml.includes('interfaces'), false);
  assert.equal(result.yaml.includes('installs'), false);
  assert.equal(result.yaml.includes('links'), false);
  assert.equal(result.yaml.includes('needs_support'), false);
  assert.deepEqual(projectSchema.parse(parsed), result.data);
});

test('optional rows emit only filled keys and blank rows are ignored', () => {
  const state = validState({
    interfaces: ['cli', 'font'],
    alternatives: 'Evernote، Notion, Evernote',
    installs: [
      createEmptyInstallRow(),
      {
        ...createEmptyInstallRow(),
        manager: 'npm',
        command: 'npm install my-app',
        primary: true,
        os: ['linux', 'macos'],
        tab: ' npm ',
        label: 'نصب با npm',
      },
      {
        ...createEmptyInstallRow(),
        manager: 'script',
        command: 'curl -fsSL https://example.com/install.sh | sh',
        os: ['linux'],
        scriptUrl: 'https://example.com/install.sh',
        guideLabel: 'راهنمای Docker',
        guideUrl: 'https://example.com/docs/docker',
      },
    ],
    links: [
      createEmptyLinkRow(),
      { type: 'website', url: 'https://example.com' },
      { type: 'telegram', url: ' https://t.me/example ' },
    ],
    videos: ['', '  https://www.youtube.com/watch?v=dQw4w9WgXcQ  '],
    needsSupport: true,
    supportNote: '  کمک برای ترجمه  ',
    supportUrl: 'https://example.com/support',
  });
  const result = validate(state);

  assert.equal(result.valid, true, JSON.stringify(result.errors));
  const raw = result.raw;
  assert.deepEqual(raw.interfaces, ['cli', 'font']);
  assert.deepEqual(raw.alternative_to, ['Evernote', 'Notion']);

  const installs = raw.installs as Record<string, unknown>[];
  assert.equal(installs.length, 2);
  assert.deepEqual(installs[0], {
    manager: 'npm',
    command: 'npm install my-app',
    primary: true,
    os: ['linux', 'macos'],
    tab: 'npm',
    label: 'نصب با npm',
  });
  assert.deepEqual(installs[1], {
    manager: 'script',
    command: 'curl -fsSL https://example.com/install.sh | sh',
    os: ['linux'],
    script_url: 'https://example.com/install.sh',
    guide_label: 'راهنمای Docker',
    guide_url: 'https://example.com/docs/docker',
  });
  assert.equal('primary' in installs[1], false);
  assert.equal('tab' in installs[1], false);
  assert.equal('label' in installs[1], false);

  assert.deepEqual(raw.links, [
    { type: 'website', url: 'https://example.com' },
    { type: 'telegram', url: 'https://t.me/example' },
  ]);
  assert.deepEqual(raw.videos, ['https://www.youtube.com/watch?v=dQw4w9WgXcQ']);
  assert.equal(raw.needs_support, true);
  assert.equal(raw.support_note, 'کمک برای ترجمه');
  assert.equal(raw.support_url, 'https://example.com/support');
  assert.deepEqual(load(result.yaml), raw);
});

test('invalid fields map to simple Persian errors with the right state keys', () => {
  const invalid = validState({
    repo: 'ftp://example.com/repo',
    slug: 'Bad Slug',
    slugEdited: true,
    installs: [
      {
        ...createEmptyInstallRow(),
        manager: 'script',
        command: 'run',
        os: [],
        primary: true,
      },
      {
        ...createEmptyInstallRow(),
        manager: 'npm',
        command: 'npm i x',
        os: ['linux'],
        primary: true,
        guideLabel: 'مستندات',
      },
      {
        ...createEmptyInstallRow(),
        manager: 'not-a-manager',
        command: 'x',
        os: ['linux'],
      },
    ],
    links: [
      { type: 'website', url: 'not-a-url' },
      { type: 'website', url: 'https://example.com' },
      { type: 'telegram', url: 'https://example.com/telegram' },
      { type: '', url: '' },
    ],
    videos: [
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      'https://example.com/video',
    ],
    needsSupport: true,
  });
  const result = validate(invalid);

  assert.equal(result.valid, false);
  assert.ok(result.errors.slug);
  assert.ok(result.errors.repo);
  assert.ok(result.errors['installs.0.os']);
  assert.ok(result.errors['installs.1.guide_url']);
  assert.ok(result.errors['installs.2.manager']);
  assert.ok(result.errors['links.0.url']);
  assert.ok(result.errors['links.2.url']);
  assert.ok(result.errors['videos.2']);

  assert.equal(result.errors['links.2.url'].includes('t.me'), true);
  assert.equal(result.errors['videos.2'].includes('یوتیوب'), true);
  assert.equal(result.errors['installs.2.manager'].includes('مجاز'), true);
  assert.equal(result.errors['installs.1.guide_url'].includes('راهنما'), true);
});

test('script, duplicate, ownership and support rules surface once field errors clear', () => {
  const scriptMissingUrl = validate(
    validState({
      installs: [
        {
          ...createEmptyInstallRow(),
          manager: 'script',
          command: 'run',
          os: ['linux'],
        },
      ],
    }),
  );
  assert.ok(scriptMissingUrl.errors['installs.0.script_url']);
  assert.equal(scriptMissingUrl.errors['installs.0.script_url'].includes('اسکریپت'), true);

  const duplicatePrimary = validate(
    validState({
      installs: [
        {
          ...createEmptyInstallRow(),
          manager: 'npm',
          command: 'npm i x',
          os: ['linux'],
          primary: true,
        },
        {
          ...createEmptyInstallRow(),
          manager: 'npm',
          command: 'yarn add x',
          os: ['linux'],
          primary: true,
        },
      ],
    }),
  );
  assert.ok(duplicatePrimary.errors.installs);
  assert.equal(duplicatePrimary.errors.installs.includes('اصلی'), true);

  const duplicateLink = validate(
    validState({
      links: [
        { type: 'website', url: 'https://example.com' },
        { type: 'website', url: 'https://example.org' },
      ],
    }),
  );
  assert.ok(duplicateLink.errors['links.1.type']);
  assert.equal(duplicateLink.errors['links.1.type'].includes('فقط یک پیوند'), true);

  const duplicateVideo = validate(
    validState({
      videos: [
        'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      ],
    }),
  );
  assert.ok(duplicateVideo.errors['videos.1']);
  assert.equal(duplicateVideo.errors['videos.1'].includes('قبلاً'), true);

  const missingSupportNote = validate(validState({ needsSupport: true }));
  assert.ok(missingSupportNote.errors.support_note);
  assert.equal(missingSupportNote.errors.support_note.includes('حمایت'), true);
});

test('guide_url without guide_label points at the missing guide_label field', () => {
  const state = validState({
    installs: [
      {
        ...createEmptyInstallRow(),
        manager: 'npm',
        command: 'npm i x',
        os: ['linux'],
        guideUrl: 'https://example.com/guide',
      },
    ],
  });
  const result = validate(state);

  assert.equal(result.valid, false);
  assert.ok(result.errors['installs.0.guide_label']);
  assert.equal('installs.0.guide_url' in result.errors, false);
  assert.equal(result.errors['installs.0.guide_label'].includes('راهنما'), true);
});

test('unknown install manager validation uses the real taxonomy ids', () => {
  const state = validState({
    installs: [
      {
        ...createEmptyInstallRow(),
        manager: 'unknown-manager',
        command: 'install',
        os: ['linux'],
      },
    ],
  });
  const result = validate(state);

  assert.ok(result.errors['installs.0.manager']);
  assert.equal(result.errors['installs.0.manager'].includes('مجاز'), true);
});

test('duplicate repo normalization matches GitHub URL variants without blocking', () => {
  assert.equal(
    normalizeRepoUrl(' https://GitHub.com/Owner/Repo.git/ '),
    'github.com/owner/repo',
  );
  assert.equal(normalizeRepoUrl('https://www.github.com/owner/repo/'), 'github.com/owner/repo');
  assert.equal(normalizeRepoUrl('ftp://github.com/owner/repo'), '');
  assert.equal(normalizeRepoUrl('not-a-url'), '');

  const existing = [
    { slug: 'other', name: 'Other', repo: 'https://github.com/owner/repo' },
  ];
  assert.equal(
    findDuplicateRepo('https://www.github.com/Owner/Repo.git/', existing)?.slug,
    'other',
  );
  assert.equal(findDuplicateRepo('https://github.com/owner/other', existing), null);
  assert.equal(findDuplicateRepo('not-a-url', existing), null);

  const result = validate(validState({ repo: 'https://www.github.com/Owner/Repo.git/' }));
  assert.equal(result.valid, true);
});

test('draft serialization round-trips and malformed or partial drafts are safe', () => {
  const state = validState({
    slug: 'custom-slug',
    slugEdited: true,
    licenseOtherActive: true,
    licenseOther: 'Custom',
    interfaces: ['tui'],
    alternatives: 'Notion',
    installs: [
      {
        ...createEmptyInstallRow(),
        manager: 'npm',
        command: 'npm i x',
        primary: true,
        os: ['linux'],
        tab: 'npm',
      },
    ],
    links: [{ type: 'docs', url: 'https://example.com/docs' }],
    videos: ['https://www.youtube.com/watch?v=dQw4w9WgXcQ'],
    persianSupport: 'full',
    worksInIran: 'yes',
    iranLink: 'iranian_made',
    needsSupport: true,
    supportNote: 'توضیح',
    supportUrl: 'https://example.com/support',
  });

  assert.equal(hasBuilderContent(state), true);
  assert.equal(effectiveLicense(state), 'Custom');
  assert.equal(effectiveLicense({ ...state, licenseOtherActive: false }), 'MIT');
  assert.deepEqual(
    parseBuilderState(serializeBuilderState(state)),
    state,
  );

  assert.equal(parseBuilderState(null), null);
  assert.equal(parseBuilderState('{bad json'), null);
  assert.equal(parseBuilderState('[]'), null);
  assert.equal(parseBuilderState('null'), null);

  const partial = parseBuilderState(
    JSON.stringify({
      name: 'Test',
      platforms: ['linux', 'bogus', 'linux'],
      topics: ['cli', ' cli ', '', 2],
      interfaces: ['cli', 'bogus'],
      persianSupport: 'unknown',
      worksInIran: 'bogus',
      iranLink: 'iranian_made',
      installs: [
        { manager: 'npm', command: 'npm i x', os: ['linux', 'bogus'], primary: true },
        'bad',
      ],
      links: [{ type: 'website', url: 'https://example.com' }, { type: 'nope', url: 'x' }],
      videos: ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 4],
    }),
  );

  assert.ok(partial);
  assert.equal(partial.name, 'Test');
  assert.deepEqual(partial.platforms, ['linux']);
  assert.deepEqual(partial.topics, ['cli']);
  assert.deepEqual(partial.interfaces, ['cli']);
  assert.equal(partial.persianSupport, 'unknown');
  assert.equal(partial.worksInIran, 'unknown');
  assert.equal(partial.iranLink, 'iranian_made');
  assert.equal(partial.installs.length, 1);
  assert.deepEqual(partial.installs[0].os, ['linux']);
  assert.deepEqual(partial.links, [
    { type: 'website', url: 'https://example.com' },
    { type: '', url: 'x' },
  ]);
  assert.deepEqual(partial.videos, ['https://www.youtube.com/watch?v=dQw4w9WgXcQ']);
});

test('toggleArrayValue adds and removes values', () => {
  assert.deepEqual(toggleArrayValue(['linux'], 'web'), ['linux', 'web']);
  assert.deepEqual(toggleArrayValue(['linux', 'web'], 'linux'), ['web']);
});

test('preview project omits invented stats and keeps chosen data only', () => {
  const state = validState({
    installs: [
      {
        ...createEmptyInstallRow(),
        manager: 'npm',
        command: 'npm i x',
        primary: true,
        os: ['linux'],
      },
      {
        ...createEmptyInstallRow(),
        manager: 'npm',
        command: 'yarn add x',
        os: ['linux'],
      },
    ],
    links: [
      { type: 'website', url: 'https://example.com' },
      { type: 'website', url: '' },
    ],
    alternatives: 'Notion',
  });
  const preview = buildPreviewProject(state, 'my-app');

  assert.equal(preview.slug, 'my-app');
  assert.equal(preview.stats, null);
  assert.equal(preview.long_description, null);
  assert.deepEqual(preview.videos, []);
  assert.deepEqual(preview.package_managers, ['npm']);
  assert.equal(preview.primary_install?.command, 'npm i x');
  assert.deepEqual(preview.links, [{ type: 'website', url: 'https://example.com' }]);
  assert.deepEqual(preview.alternative_to, ['Notion']);
  assert.equal(preview.license, 'MIT');
  assert.equal(preview.persian_support, 'unknown');
  assert.equal(buildPreviewProject(createEmptyBuilderState(), '').slug, 'preview');
});

test('dumpProjectYaml uses block YAML and issue URLs detect the 8 KiB limit', () => {
  const yaml = dumpProjectYaml({ name: 'ابزار', platforms: ['linux', 'web'] });
  assert.equal(yaml.includes('platforms:\n  - linux'), true);

  const shortIssue = buildIssueUrl(yaml, 'https://github.com/example/sudo98');
  assert.ok(shortIssue);
  assert.equal(isIssueUrlTooLong(shortIssue), false);
  assert.equal(isIssueUrlTooLong(null), false);
  assert.equal(isIssueUrlTooLong('x'.repeat(MAX_ISSUE_URL_LENGTH + 1)), true);

  const longYaml = `name: Test\nsummary: ${'الف '.repeat(5000)}`;
  const longIssue = buildIssueUrl(longYaml, 'https://github.com/example/sudo98');
  assert.ok(longIssue);
  assert.equal(longIssue.length > MAX_ISSUE_URL_LENGTH, true);
  assert.equal(isIssueUrlTooLong(longIssue), true);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load } from 'js-yaml';
import {
  BUILDER_DRAFT_KEY,
  addSecondInstallCommand,
  MAX_ISSUE_URL_LENGTH,
  builderFileName,
  buildPreviewProject,
  buildProjectRaw,
  createEmptyBuilderState,
  createEmptyInstallRow,
  createEmptyLinkRow,
  dumpProjectYaml,
  effectiveLicense,
  fetchGitHubRepoInfo,
  findDuplicateRepo,
  groupBuilderInstalls,
  githubRepoApiUrl,
  hasBuilderContent,
  isIssueUrlTooLong,
  normalizeRepoUrl,
  parseBuilderState,
  parseGitHubRepo,
  parseGitHubRepoResponse,
  parseYamlForBuilder,
  removeInstallRow,
  stripYamlFences,
  applyGitHubAutofill,
  resolveBuilderSlug,
  serializeBuilderState,
  slugifyName,
  toggleArrayValue,
  validateBuilderState,
  validateSlug,
  type BuilderState,
  type InstallRow,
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
    category: 'dev-tools',
    tags: ['cli', 'persian'],
    ...patch,
  };
}

function validate(state: BuilderState) {
  return validateBuilderState(state, { packageManagers });
}

test('builder starts with internal unknown defaults but emits no empty or unknown fields', () => {
  const state = createEmptyBuilderState();

  assert.equal(state.persianSupport, 'unknown');
  assert.equal(state.worksInIran, 'unknown');
  assert.equal(state.iranLink, 'unknown');
  assert.deepEqual(state.platforms, []);
  assert.deepEqual(state.tags, []);
  assert.equal(state.category, '');
  assert.deepEqual(state.installs, []);
  assert.deepEqual(state.links, []);
  assert.deepEqual(state.videos, []);
  assert.equal(state.needsSupport, false);
  assert.equal(hasBuilderContent(state), false);
  assert.equal(BUILDER_DRAFT_KEY, 'sudo98-submit-builder');

  const raw = buildProjectRaw(state);
  assert.deepEqual(raw, {});
  const yaml = dumpProjectYaml(raw).trim();
  assert.equal(yaml, '{}');
  assert.equal(yaml.includes('unknown'), false);
});

test('empty state validation only requires name, summary, repo and category', () => {
  const result = validate(createEmptyBuilderState());

  assert.equal(result.valid, false);
  assert.equal(result.data, null);
  assert.deepEqual(Object.keys(result.errors), ['name', 'summary', 'repo', 'category']);
  assert.deepEqual(
    result.issues.map((issue) => issue.key),
    ['name', 'summary', 'repo', 'category'],
  );
  for (const key of ['license', 'platforms', 'slug', 'persian_support', 'works_in_iran']) {
    assert.equal(key in result.errors, false, `unexpected error for ${key}`);
  }
});

test('optional fields are omitted from YAML and only defaulted internally by the schema', () => {
  const state = createEmptyBuilderState();
  state.name = 'Minimal App';
  state.summary = 'یک ابزار آزمایشی برای بررسی.';
  state.repo = 'https://github.com/example/minimal-app';
  state.category = 'dev-tools';
  state.tags = ['cli'];

  const result = validate(state);
  assert.equal(result.valid, true, JSON.stringify(result.errors));
  assert.equal(result.slug, 'minimal-app');
  assert.equal(result.slugError, null);

  const raw = buildProjectRaw(state);
  assert.deepEqual(raw, {
    name: 'Minimal App',
    summary: 'یک ابزار آزمایشی برای بررسی.',
    repo: 'https://github.com/example/minimal-app',
    category: 'dev-tools',
    tags: ['cli'],
  });
  const yaml = dumpProjectYaml(raw);
  for (const field of [
    'license',
    'platforms',
    'persian_support',
    'works_in_iran',
    'iran_link',
    'installs',
    'links',
    'videos',
    'interfaces',
    'alternative_to',
    'needs_support',
    'unknown',
  ]) {
    assert.equal(yaml.includes(field), false, `YAML should omit ${field}`);
  }
  assert.ok(result.data);
  assert.equal(result.data.license, '');
  assert.deepEqual(result.data.platforms, []);
  assert.equal(result.data.persian_support, 'unknown');
  assert.equal(result.data.works_in_iran, 'unknown');
  assert.equal(result.data.iran_link, 'unknown');
  assert.deepEqual(result.data.installs, []);
  assert.deepEqual(result.data.links, []);
});

test('chosen optional values are emitted, and unknown enum values never are', () => {
  const state = validState({
    persianSupport: 'unknown',
    worksInIran: 'yes',
    iranLink: 'unknown',
  });
  const raw = buildProjectRaw(state);

  assert.equal('persian_support' in raw, false);
  assert.equal(raw.works_in_iran, 'yes');
  assert.equal('iran_link' in raw, false);
});

test('platforms normalize to Linux-first order in YAML, preview and imports', () => {
  const state = validState({ platforms: ['windows', 'web', 'linux'] });
  assert.deepEqual(buildProjectRaw(state).platforms, ['linux', 'windows', 'web']);
  assert.deepEqual(buildPreviewProject(state, 'my-app').platforms, ['linux', 'windows', 'web']);

  const imported = parseYamlForBuilder(
    'name: Demo\nsummary: خلاصه\nrepo: https://github.com/example/demo\ncategory: apps\nplatforms: [windows, linux]',
  );
  assert.equal(imported.ok, true);
  if (!imported.ok) return;
  assert.deepEqual(imported.state.platforms, ['linux', 'windows']);
});

test('slugifyName only creates slugs for Latin names', () => {
  assert.equal(slugifyName('My   Cool App!'), 'my-cool-app');
  assert.equal(slugifyName('  Hello World  '), 'hello-world');
  assert.equal(slugifyName('ابزار فارسی'), '');
  assert.equal(slugifyName('My ابزار'), '');
  assert.equal(slugifyName('!!!'), '');
});

test('builder slug auto-generates for Latin names and uses manual slugs only when needed', () => {
  const auto = validState({ name: 'My Cool App', slug: '' });
  assert.equal(resolveBuilderSlug(auto), 'my-cool-app');

  const latinWithStoredSlug = validState({ name: 'My Cool App', slug: 'custom-file' });
  assert.equal(resolveBuilderSlug(latinWithStoredSlug), 'my-cool-app');
  assert.equal(validate(latinWithStoredSlug).slug, 'my-cool-app');

  const persian = validState({ name: 'ابزار فارسی', slug: '' });
  assert.equal(resolveBuilderSlug(persian), '');
  assert.ok(validate(persian).errors.slug);

  const mixed = validState({ name: 'ابزار CLI', slug: '' });
  assert.equal(resolveBuilderSlug(mixed), '');
  assert.ok(validate(mixed).errors.slug);

  const manual = validState({ name: 'ابزار فارسی', slug: 'custom-file' });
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
    category: 'dev-tools',
    tags: ['cli'],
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
  assert.equal(result.yaml.includes('unknown'), false);
  assert.equal('persian_support' in raw, false);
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
  assert.equal('persian_support' in raw, false);
  assert.equal('works_in_iran' in raw, false);
  assert.equal('iran_link' in raw, false);
  assert.equal(result.yaml.includes('unknown'), false);
  assert.deepEqual(load(result.yaml), raw);
});

test('invalid fields map to simple Persian errors with the right state keys', () => {
  const invalid = validState({
    name: 'ابزار فارسی',
    repo: 'ftp://example.com/repo',
    slug: 'Bad Slug',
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

  const savedGuide = parseBuilderState(
    JSON.stringify({
      name: 'App',
      installs: [
        {
          manager: 'script',
          command: 'run',
          os: ['linux'],
          script_url: 'https://example.com/install.sh',
          tab: 'tab-a',
          label: 'label',
          guide_label: 'Guide',
          guide_url: 'https://example.com/guide',
        },
      ],
    }),
  );
  assert.ok(savedGuide);
  assert.equal(savedGuide.installs[0].scriptUrl, 'https://example.com/install.sh');
  assert.equal(savedGuide.installs[0].tab, 'tab-a');
  assert.equal(savedGuide.installs[0].label, 'label');
  assert.equal(savedGuide.installs[0].guideLabel, 'Guide');
  assert.equal(savedGuide.installs[0].guideUrl, 'https://example.com/guide');

  const partial = parseBuilderState(
    JSON.stringify({
      name: 'Test',
      category: 'apps',
      platforms: ['linux', 'bogus', 'linux'],
      tags: ['cli', ' cli ', '', 2],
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
  assert.equal(partial.category, 'apps');
  assert.deepEqual(partial.platforms, ['linux']);
  assert.deepEqual(partial.tags, ['cli']);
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

test('parseGitHubRepo accepts github.com URLs and rejects other hosts or protocols', () => {
  assert.deepEqual(parseGitHubRepo('https://github.com/Owner/Repo'), {
    owner: 'Owner',
    repo: 'Repo',
  });
  assert.deepEqual(parseGitHubRepo(' https://www.github.com/Owner/Repo.git/ '), {
    owner: 'Owner',
    repo: 'Repo',
  });
  assert.deepEqual(parseGitHubRepo('https://github.com/Owner/Repo/tree/main'), {
    owner: 'Owner',
    repo: 'Repo',
  });

  assert.equal(parseGitHubRepo(''), null);
  assert.equal(parseGitHubRepo('not-a-url'), null);
  assert.equal(parseGitHubRepo('https://gitlab.com/Owner/Repo'), null);
  assert.equal(parseGitHubRepo('ftp://github.com/Owner/Repo'), null);
  assert.equal(parseGitHubRepo('https://github.com/Owner'), null);
  assert.equal(githubRepoApiUrl('https://github.com/Owner/Repo'), 'https://api.github.com/repos/Owner/Repo');
  assert.equal(githubRepoApiUrl('https://gitlab.com/Owner/Repo'), null);
});

test('parseGitHubRepoResponse reads only empty-fillable facts and ignores invalid values', () => {
  const parsed = parseGitHubRepoResponse({
    name: '  my-app  ',
    license: { spdx_id: 'MIT' },
    homepage: 'https://example.com',
    topics: ['linux', 'windows', 'bogus'],
  });
  assert.deepEqual(parsed, {
    name: 'my-app',
    license: 'MIT',
    homepage: 'https://example.com',
    platforms: ['linux', 'windows'],
  });

  assert.deepEqual(
    parseGitHubRepoResponse({
      name: '',
      license: { spdx_id: 'NOASSERTION' },
      homepage: 'javascript:alert(1)',
    }),
    { name: null, license: null, homepage: null, platforms: [] },
  );
  assert.deepEqual(
    parseGitHubRepoResponse({ license: { spdx_id: 'NONE' }, homepage: 'ftp://example.com' }),
    { name: null, license: null, homepage: null, platforms: [] },
  );
  assert.deepEqual(parseGitHubRepoResponse(null), {
    name: null,
    license: null,
    homepage: null,
    platforms: [],
  });
});

test('applyGitHubAutofill fills only empty name, license and website fields', () => {
  const state = validState({
    name: '',
    license: '',
    platforms: [],
    links: [],
  });
  const info = {
    name: 'fetched-app',
    license: 'MIT',
    homepage: 'https://example.com',
    platforms: [],
  };
  const applied = applyGitHubAutofill(state, info, { licenseOptions: ['MIT', 'Apache-2.0'] });

  assert.deepEqual(applied.filled, ['name', 'license', 'homepage']);
  assert.equal(applied.state.name, 'fetched-app');
  assert.equal(applied.state.license, 'MIT');
  assert.equal(applied.state.licenseOtherActive, false);
  assert.deepEqual(applied.state.platforms, []);
  assert.deepEqual(applied.state.links, [
    { type: 'website', url: 'https://example.com' },
  ]);

  const existing = validState({
    name: 'Typed Name',
    license: 'Apache-2.0',
    platforms: ['linux'],
    links: [{ type: 'website', url: 'https://typed.example' }],
  });
  const untouched = applyGitHubAutofill(existing, info, { licenseOptions: ['MIT'] });
  assert.deepEqual(untouched.filled, []);
  assert.equal(untouched.state, existing);

  const blankWebsite = validState({
    links: [{ type: 'website', url: '' }],
  });
  const filledBlank = applyGitHubAutofill(blankWebsite, info, { licenseOptions: ['MIT'] });
  assert.deepEqual(filledBlank.filled, ['homepage']);
  assert.deepEqual(filledBlank.state.links, [
    { type: 'website', url: 'https://example.com' },
  ]);

  const customLicense = applyGitHubAutofill(
    validState({ name: 'App', license: '', links: [] }),
    { name: 'App', license: 'BSD-3-Clause', homepage: null, platforms: [] },
    { licenseOptions: ['MIT'] },
  );
  assert.deepEqual(customLicense.filled, ['license']);
  assert.equal(customLicense.state.license, '');
  assert.equal(customLicense.state.licenseOtherActive, true);
  assert.equal(customLicense.state.licenseOther, 'BSD-3-Clause');
  assert.equal(effectiveLicense(customLicense.state), 'BSD-3-Clause');

  const withPlatforms = applyGitHubAutofill(
    validState({ name: 'App', license: 'MIT', platforms: [], links: [{ type: 'website', url: 'https://example.com' }] }),
    { name: null, license: null, homepage: null, platforms: ['linux', 'web'] },
  );
  assert.deepEqual(withPlatforms.filled, ['platforms']);
  assert.deepEqual(withPlatforms.state.platforms, ['linux', 'web']);
});

test('fetchGitHubRepoInfo returns parsed fields on success and null on failures', async () => {
  const calls: { url: string; headers?: Record<string, string> }[] = [];
  const success = await fetchGitHubRepoInfo('https://github.com/Owner/Repo', {
    fetchImpl: async (url, init) => {
      calls.push({ url, headers: init?.headers });
      return {
        ok: true,
        async json() {
          return {
            name: 'Repo',
            license: { spdx_id: 'MIT' },
            homepage: 'https://repo.example',
            topics: ['linux', 'web'],
          };
        },
      };
    },
  });
  assert.deepEqual(success, {
    name: 'Repo',
    license: 'MIT',
    homepage: 'https://repo.example',
    platforms: ['linux', 'web'],
  });
  assert.deepEqual(calls, [
    {
      url: 'https://api.github.com/repos/Owner/Repo',
      headers: { Accept: 'application/vnd.github+json' },
    },
  ]);

  const rateLimited = await fetchGitHubRepoInfo('https://github.com/Owner/Repo', {
    fetchImpl: async () => ({ ok: false, json: async () => ({}) }),
  });
  assert.equal(rateLimited, null);

  const networkError = await fetchGitHubRepoInfo('https://github.com/Owner/Repo', {
    fetchImpl: async () => {
      throw new Error('offline');
    },
  });
  assert.equal(networkError, null);

  const badJson = await fetchGitHubRepoInfo('https://github.com/Owner/Repo', {
    fetchImpl: async () => ({
      ok: true,
      json: async () => {
        throw new Error('bad json');
      },
    }),
  });
  assert.equal(badJson, null);

  const nonGitHub = await fetchGitHubRepoInfo('https://gitlab.com/Owner/Repo', {
    fetchImpl: async () => {
      throw new Error('should not be called');
    },
  });
  assert.equal(nonGitHub, null);
});

test('groupBuilderInstalls and second-command helpers reuse the existing tab field', () => {
  const first: InstallRow = {
    ...createEmptyInstallRow(),
    manager: 'dnf',
    command: 'dnf install demo-vf-fonts',
    os: ['linux'],
  };
  const other: InstallRow = {
    ...createEmptyInstallRow(),
    manager: 'npm',
    command: 'npm install demo',
    os: ['linux', 'windows'],
  };
  const installs = [first, other];

  assert.deepEqual(groupBuilderInstalls(installs), [
    { key: 'row:0', indices: [0] },
    { key: 'row:1', indices: [1] },
  ]);

  const withSecond = addSecondInstallCommand(installs, 0);
  assert.ok(withSecond);
  assert.equal(withSecond.length, 3);
  assert.equal(withSecond[0].tab, 'dnf');
  assert.equal(withSecond[1].manager, 'dnf');
  assert.deepEqual(withSecond[1].os, ['linux']);
  assert.equal(withSecond[1].tab, 'dnf');
  assert.equal(withSecond[1].command, '');
  assert.equal(withSecond[2].command, 'npm install demo');

  // A single row cannot be turned into a second-group member again.
  assert.equal(addSecondInstallCommand(withSecond, 0), null);

  const shared = withSecond.map((row, index) =>
    index === 1 ? { ...row, command: 'dnf install demo-fonts-all' } : row,
  );
  assert.deepEqual(groupBuilderInstalls(shared), [
    { key: 'tab:dnf', indices: [0, 1] },
    { key: 'row:2', indices: [2] },
  ]);

  const afterRemove = removeInstallRow(shared, 1);
  assert.equal(afterRemove.length, 2);
  assert.equal(afterRemove[0].tab, '');
  assert.deepEqual(groupBuilderInstalls(afterRemove), [
    { key: 'row:0', indices: [0] },
    { key: 'row:1', indices: [1] },
  ]);
});

test('builder store links validate, emit YAML and stay out of generic links', () => {
  const state = validState({
    links: [
      {
        type: 'google_play',
        url: 'https://play.google.com/store/apps/details?id=com.example.app',
      },
      { type: 'website', url: 'https://example.com' },
    ],
  });
  const result = validate(state);

  assert.equal(result.valid, true, JSON.stringify(result.errors));
  assert.deepEqual(result.raw.links, [
    {
      type: 'google_play',
      url: 'https://play.google.com/store/apps/details?id=com.example.app',
    },
    { type: 'website', url: 'https://example.com' },
  ]);
  const preview = buildPreviewProject(state, 'my-app');
  assert.deepEqual(preview.links, result.raw.links);

  const bad = validate(
    validState({
      links: [
        { type: 'google_play', url: 'https://example.com/apps/details?id=x' },
        { type: 'website', url: 'https://example.com' },
      ],
    }),
  );
  assert.equal(bad.valid, false);
  assert.ok(bad.errors['links.0.url']);
  assert.equal(bad.errors['links.0.url'].includes('گوگل'), true);
  assert.equal(bad.issues.find((issue) => issue.key === 'links.0.url')?.section, null);
  assert.equal(
    bad.issues.find((issue) => issue.key === 'links.1.url'),
    undefined,
  );

  const generic = validate(
    validState({ links: [{ type: 'website', url: 'ftp://example.com' }] }),
  );
  assert.equal(
    generic.issues.find((issue) => issue.key === 'links.0.url')?.section,
    'extras',
  );

  const duplicateStore = validate(
    validState({
      links: [
        { type: 'flathub', url: 'https://flathub.org/apps/com.example.App' },
        { type: 'flathub', url: 'https://flathub.org/apps/com.example.Other' },
      ],
    }),
  );
  assert.ok(duplicateStore.errors['links.1.type']);
  assert.equal(duplicateStore.errors['links.1.type'].includes('فقط یک پیوند'), true);
});

test('builder draft round-trip keeps store links and second grouped commands', () => {
  const state = validState({
    links: [
      {
        type: 'fdroid',
        url: 'https://f-droid.org/packages/com.example.app/',
      },
      { type: 'website', url: 'https://example.com' },
    ],
    installs: addSecondInstallCommand(
      [
        {
          ...createEmptyInstallRow(),
          manager: 'dnf',
          command: 'dnf install demo-vf-fonts',
          os: ['linux'],
          label: 'Vazirmatn VF',
        },
      ],
      0,
    )!.map((row, index) =>
      index === 1
        ? {
            ...row,
            command: 'dnf install demo-fonts-all',
            label: 'Vazirmatn full',
          }
        : row,
    ),
  });

  const restored = parseBuilderState(serializeBuilderState(state));
  assert.ok(restored);
  assert.deepEqual(restored.links, state.links);
  assert.deepEqual(restored.installs, state.installs);
  assert.equal(restored.installs.length, 2);
  assert.equal(restored.installs[0].tab, 'dnf');
  assert.equal(restored.installs[1].tab, 'dnf');
  assert.equal(restored.installs[0].label, 'Vazirmatn VF');
  assert.equal(restored.installs[1].label, 'Vazirmatn full');

  const result = validate(restored);
  assert.equal(result.valid, true, JSON.stringify(result.errors));
  assert.deepEqual(groupBuilderInstalls(restored.installs), [
    { key: 'tab:dnf', indices: [0, 1] },
  ]);
});

test('stripYamlFences removes outer markdown fences and leaves plain YAML intact', () => {
  const plain = 'name: Demo\nsummary: خلاصه';
  assert.equal(stripYamlFences(plain), plain);
  assert.equal(stripYamlFences(`\`\`\`yaml\n${plain}\n\`\`\`\n`), plain);
  assert.equal(stripYamlFences(`\`\`\`yml\r\n${plain.replace(/\n/g, '\r\n')}\r\n\`\`\``), plain);
  assert.equal(stripYamlFences(`\`\`\`YAML\n${plain}\n\`\`\``), plain);
  assert.equal(stripYamlFences(`  \n\`\`\`yaml\n${plain}\n\`\`\`  `), plain);
});

test('parseYamlForBuilder imports fenced YAML with installs, grouped tabs and store links', () => {
  const yaml = `\`\`\`yaml
name: Vazirmatn
summary: فونت فارسی آزاد برای رابط‌های کاربری.
repo: https://github.com/rastikerdar/vazirmatn
license: OFL-1.1
platforms: [linux, windows, web]
interfaces: [font]
category: farsi
tags: [font, persian]
alternative_to: [Vazir, Sahel]
videos:
  - https://www.youtube.com/watch?v=dQw4w9WgXcQ
installs:
  - manager: dnf
    command: dnf install vazirmatn-vf-fonts
    primary: true
    os: [linux]
    tab: dnf
    label: Vazirmatn VF
  - manager: dnf
    command: dnf install vazirmatn-fonts-all
    os: [linux]
    tab: dnf
    label: Vazirmatn full
  - manager: script
    command: curl -fsSL https://example.com/install.sh | bash
    os: [linux]
    script_url: https://example.com/install.sh
    guide_label: Docker
    guide_url: https://example.com/docs/docker
links:
  - type: google_play
    url: https://play.google.com/store/apps/details?id=com.example.app
  - type: fdroid
    url: https://f-droid.org/packages/com.example.app/
  - type: flathub
    url: https://flathub.org/apps/com.example.App
  - type: microsoft_store
    url: https://apps.microsoft.com/detail/9NBLGGH4R315
  - type: firefox_addon
    url: https://addons.mozilla.org/firefox/addon/example/
  - type: chrome_extension
    url: https://chromewebstore.google.com/detail/example/abcdefghijklmnopabcdefghijklmnop
  - type: cafebazaar
    url: https://cafebazaar.ir/app/com.example.app
  - type: myket
    url: https://myket.ir/app/com.example.app
  - type: telegram
    url: https://t.me/example
persian_support: full
works_in_iran: "yes"
iran_link: iranian_made
needs_support: true
support_note: کمک برای ترجمه
support_url: https://example.com/support
\`\`\``;

  const parsed = parseYamlForBuilder(yaml, {
    licenseOptions: ['MIT', 'OFL-1.1'],
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  assert.deepEqual(parsed.unknownKeys, []);
  assert.equal(parsed.state.name, 'Vazirmatn');
  assert.equal(parsed.state.summary, 'فونت فارسی آزاد برای رابط‌های کاربری.');
  assert.equal(parsed.state.license, 'OFL-1.1');
  assert.equal(parsed.state.licenseOtherActive, false);
  assert.deepEqual(parsed.state.platforms, ['linux', 'windows', 'web']);
  assert.deepEqual(parsed.state.interfaces, ['font']);
  assert.equal(parsed.state.category, 'farsi');
  assert.deepEqual(parsed.state.tags, ['font', 'persian']);
  assert.equal(parsed.state.alternatives, 'Vazir, Sahel');
  assert.deepEqual(parsed.state.videos, [
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  ]);

  assert.equal(parsed.state.installs.length, 3);
  assert.equal(parsed.state.installs[0].manager, 'dnf');
  assert.equal(parsed.state.installs[0].primary, true);
  assert.equal(parsed.state.installs[0].tab, 'dnf');
  assert.equal(parsed.state.installs[0].label, 'Vazirmatn VF');
  assert.equal(parsed.state.installs[1].command, 'dnf install vazirmatn-fonts-all');
  assert.equal(parsed.state.installs[1].tab, 'dnf');
  assert.equal(parsed.state.installs[1].label, 'Vazirmatn full');
  assert.equal(parsed.state.installs[2].scriptUrl, 'https://example.com/install.sh');
  assert.equal(parsed.state.installs[2].guideLabel, 'Docker');
  assert.equal(parsed.state.installs[2].guideUrl, 'https://example.com/docs/docker');
  assert.deepEqual(groupBuilderInstalls(parsed.state.installs), [
    { key: 'tab:dnf', indices: [0, 1] },
    { key: 'row:2', indices: [2] },
  ]);

  assert.deepEqual(
    parsed.state.links.map((row) => row.type),
    [
      'google_play',
      'fdroid',
      'flathub',
      'microsoft_store',
      'firefox_addon',
      'chrome_extension',
      'cafebazaar',
      'myket',
      'telegram',
    ],
  );
  assert.equal(parsed.state.persianSupport, 'full');
  assert.equal(parsed.state.worksInIran, 'yes');
  assert.equal(parsed.state.iranLink, 'iranian_made');
  assert.equal(parsed.state.needsSupport, true);
  assert.equal(parsed.state.supportNote, 'کمک برای ترجمه');
  assert.equal(parsed.state.supportUrl, 'https://example.com/support');

  const validated = validate(parsed.state);
  assert.equal(validated.valid, true, JSON.stringify(validated.errors));
});

test('parseYamlForBuilder sends unknown licenses to the custom-license field', () => {
  const parsed = parseYamlForBuilder(
    [
      'name: Demo App',
      'summary: یک ابزار آزمایشی.',
      'repo: https://github.com/example/demo',
      'category: dev-tools',
      'tags: [cli]',
      'license: Custom-1.0',
    ].join('\n'),
    { licenseOptions: ['MIT'] },
  );

  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.state.license, '');
  assert.equal(parsed.state.licenseOtherActive, true);
  assert.equal(parsed.state.licenseOther, 'Custom-1.0');
  assert.equal(effectiveLicense(parsed.state), 'Custom-1.0');
  assert.equal(validate(parsed.state).valid, true);
});

test('parseYamlForBuilder reports unparseable YAML with a Persian line number', () => {
  const syntax = parseYamlForBuilder('name: Demo\nsummary: [unclosed');
  assert.equal(syntax.ok, false);
  if (syntax.ok) return;
  assert.equal(syntax.line, 2);
  assert.equal(syntax.error.includes('خط ۲'), true);
  assert.equal(syntax.error.includes('YAML'), true);

  const empty = parseYamlForBuilder('   ');
  assert.equal(empty.ok, false);
  if (empty.ok) return;
  assert.equal(empty.line, null);
  assert.equal(empty.error.includes('خالی'), true);

  const notMapping = parseYamlForBuilder('- one\n- two');
  assert.equal(notMapping.ok, false);
  if (notMapping.ok) return;
  assert.equal(notMapping.line, 1);
  assert.equal(notMapping.error.includes('خط ۱'), true);
  assert.equal(notMapping.error.includes('نگاشت'), true);
});

test('parseYamlForBuilder keeps schema errors for the builder and warns on unknown keys', () => {
  const yaml = [
    'name: Broken Demo',
    'summary: خلاصهٔ آزمایشی.',
    'repo: ftp://example.com/demo',
    'platforms: [linux, solaris]',
    'interfaces: [quantum]',
    'category: nope',
    'tags: [Bad Tag]',
    'installs:',
    '  - manager: script',
    '    command: curl https://example.com/install.sh | sh',
    '    os: [linux]',
    '    oops: ignored',
    '  - manager: dnf',
    '    command: dnf install demo',
    '    os: []',
    '  - manager: dnf',
    '    command: dnf install demo-2',
    '    os: [linux, amiga]',
    'links:',
    '  - type: google_play',
    '    url: https://example.com/app',
    '    extra: ignored',
    '  - type: telegram',
    '    url: https://example.com/telegram',
    '  - type: unknown-store',
    '    url: https://example.com/store',
    'videos:',
    '  - https://example.com/video',
    'needs_support: true',
    'unexpected_top: value',
  ].join('\n');

  const parsed = parseYamlForBuilder(yaml);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  assert.deepEqual(parsed.unknownKeys, [
    'unexpected_top',
    'installs[0].oops',
    'links[0].extra',
  ]);
  assert.equal(parsed.state.repo, 'ftp://example.com/demo');
  assert.deepEqual(parsed.state.platforms, ['linux', 'solaris']);
  assert.deepEqual(parsed.state.interfaces, ['quantum']);
  assert.deepEqual(parsed.state.tags, ['Bad Tag']);
  assert.equal(parsed.state.installs.length, 3);
  assert.deepEqual(parsed.state.installs[0].os, ['linux']);
  assert.deepEqual(parsed.state.installs[1].os, []);
  assert.deepEqual(parsed.state.installs[2].os, ['linux', 'amiga']);
  assert.equal(parsed.state.links.length, 3);
  assert.deepEqual(parsed.state.videos, ['https://example.com/video']);
  assert.equal(parsed.state.needsSupport, true);

  const result = validate(parsed.state);
  assert.equal(result.valid, false);
  assert.ok(result.errors.repo);
  assert.ok(result.errors.platforms);
  assert.ok(result.errors.interfaces);
  assert.ok(result.errors.category);
  assert.ok(result.errors.tags);
  assert.ok(result.errors['installs.0.script_url']);
  assert.ok(result.errors['installs.1.os']);
  assert.ok(result.errors['installs.2.os']);
  assert.equal(
    result.errors['installs.2.os'].includes('معتبر نیست'),
    true,
  );
  assert.ok(result.errors['links.0.url']);
  assert.ok(result.errors['links.1.url']);
  assert.ok(result.errors['links.2.type']);
  assert.ok(result.errors['videos.0']);
});

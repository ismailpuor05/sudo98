import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOutdatedReportUrl,
  buildProjectAbout,
  buildReleasesUrl,
  buildTelegramShareUrl,
  getRelatedProjects,
  getRepoOwner,
  hasKnownInfoValue,
  interfaceLabels,
  orderInstalls,
  pickPrimaryBadge,
  resolveTagHref,
} from '../src/lib/project-detail.ts';
import type { Install, Project, Taxonomy } from '../src/lib/types.ts';

function makeProject(partial: Partial<Project> & { slug: string }): Project {
  return {
    name: partial.slug,
    summary: '',
    repo: 'https://github.com/example/repo',
    license: 'MIT',
    platforms: ['linux'],
    interfaces: [],
    installs: [],
    category: 'dev-tools',
    tags: [],
    alternative_to: [],
    links: [],
    videos: [],
    long_description: null,
    persian_support: 'unknown',
    works_in_iran: 'unknown',
    iran_link: 'unknown',
    needs_support: false,
    package_managers: [],
    primary_install: null,
    stats: null,
    developer: null,
    github_username: null,
    added_at: null,
    ...partial,
  };
}

const taxonomy: Taxonomy = {
  groups: [
    {
      id: 'platform',
      label: 'پلتفرم',
      param: 'platform',
      kind: 'tree',
      nodes: [
        { id: 'linux', label: 'لینوکس', match: { platforms: ['linux'] } },
        { id: 'web', label: 'وب', match: { platforms: ['web'] } },
      ],
    },
    {
      id: 'alternatives',
      label: 'جایگزین برای',
      param: 'alt',
      kind: 'dynamic',
      nodes: [
        {
          id: 'react-datepicker',
          label: 'react-datepicker',
          match: { alternative_to: ['react-datepicker'] },
        },
      ],
    },
    {
      id: 'developer',
      label: 'توسعه‌دهنده‌ها',
      param: 'developer',
      kind: 'dynamic',
      nodes: [
        { id: 'IamFILINT', label: 'IamFILINT', match: { developer: ['IamFILINT'] } },
      ],
    },
  ],
};

test('resolveTagHref builds BASE_URL-aware links for known nodes only', () => {
  assert.equal(
    resolveTagHref(taxonomy, 'platform', 'linux', '/sudo98/'),
    '/sudo98/?platform=linux',
  );
  assert.equal(
    resolveTagHref(taxonomy, 'alternatives', 'react-datepicker', '/'),
    '/?alt=react-datepicker',
  );
  assert.equal(
    resolveTagHref(taxonomy, 'developer', 'IamFILINT', '/sudo98/'),
    '/sudo98/?developer=IamFILINT',
  );
  assert.equal(resolveTagHref(taxonomy, 'platform', 'android', '/'), null);
  assert.equal(resolveTagHref(taxonomy, 'developer', 'unknown', '/'), null);
  assert.equal(resolveTagHref(taxonomy, 'missing', 'linux', '/'), null);
});

test('orderInstalls puts the primary command first and keeps secondary order', () => {
  const installs: Install[] = [
    { manager: 'npm', command: 'npm i one', primary: false, os: ['linux'] },
    { manager: 'pip', command: 'pip install one', primary: true, os: ['linux'] },
    { manager: 'cargo', command: 'cargo install one', primary: false, os: ['linux'] },
  ];

  assert.deepEqual(
    orderInstalls(installs).map((install) => install.command),
    ['pip install one', 'npm i one', 'cargo install one'],
  );
  assert.deepEqual(
    installs.map((install) => install.command),
    ['npm i one', 'pip install one', 'cargo install one'],
  );
});

test('getRelatedProjects is deterministic, excludes current and ranks shared topics first', () => {
  const current = makeProject({
    slug: 'current',
    name: 'Current',
    tags: ['nlp', 'persian'],
    iran_link: 'iranian_made',
  });
  const projects = [
    current,
    makeProject({ slug: 'same-link', name: 'Same Link', iran_link: 'iranian_made' }),
    makeProject({ slug: 'tag-match', name: 'Zeta', tags: ['persian'], iran_link: 'general' }),
    makeProject({
      slug: 'two-tags',
      name: 'Beta',
      tags: ['nlp', 'persian'],
      iran_link: 'general',
    }),
    makeProject({ slug: 'unrelated', name: 'Unrelated', tags: ['networking'] }),
    makeProject({ slug: 'unknown-link', name: 'Unknown', iran_link: 'unknown' }),
  ];

  const first = getRelatedProjects(projects, current, 4);
  const second = getRelatedProjects([...projects].reverse(), current, 4);

  assert.deepEqual(
    first.map((project) => project.slug),
    ['two-tags', 'tag-match', 'same-link'],
  );
  assert.deepEqual(
    second.map((project) => project.slug),
    first.map((project) => project.slug),
  );
  assert.equal(first.some((project) => project.slug === 'current'), false);
  assert.equal(first.some((project) => project.slug === 'unknown-link'), false);
});

test('pickPrimaryBadge keeps needs_support and unknown priority', () => {
  assert.deepEqual(
    pickPrimaryBadge(
      makeProject({ slug: 'a', needs_support: true, iran_link: 'iranian_made' }),
      { iranian_made: 'ساخته‌شده در ایران' },
      {},
    ),
    { text: 'نیاز به حمایت', help: true },
  );
  assert.equal(
    pickPrimaryBadge(makeProject({ slug: 'b', iran_link: 'unknown' }), {}, {}),
    null,
  );
});

test('info rows hide only empty and unknown values, not negative warnings', () => {
  assert.equal(hasKnownInfoValue(undefined), false);
  assert.equal(hasKnownInfoValue(''), false);
  assert.equal(hasKnownInfoValue('   '), false);
  assert.equal(hasKnownInfoValue('unknown'), false);

  assert.equal(hasKnownInfoValue('no'), true);
  assert.equal(hasKnownInfoValue('none'), true);
  assert.equal(hasKnownInfoValue('yes'), true);
  assert.equal(hasKnownInfoValue('partial'), true);
});

test('font is a known interface label', () => {
  assert.equal(interfaceLabels.font, 'فونت');
});

test('getRepoOwner parses the repository owner and only links GitHub profiles', () => {
  assert.deepEqual(getRepoOwner('https://github.com/example/repo'), {
    name: 'example',
    url: 'https://github.com/example',
  });
  assert.deepEqual(getRepoOwner('https://www.github.com/acme/tool/'), {
    name: 'acme',
    url: 'https://github.com/acme',
  });
  assert.deepEqual(getRepoOwner('https://gitlab.com/team/project'), {
    name: 'team',
    url: null,
  });
  assert.equal(getRepoOwner('https://github.com/only-owner'), null);
  assert.equal(getRepoOwner('not a url'), null);
});

test('buildTelegramShareUrl encodes the page URL and text', () => {
  assert.equal(
    buildTelegramShareUrl('https://example.com/p/demo?a=1', 'Demo & Friends'),
    'https://t.me/share/url?url=https%3A%2F%2Fexample.com%2Fp%2Fdemo%3Fa%3D1&text=Demo%20%26%20Friends',
  );
});

test('buildOutdatedReportUrl is env-gated and prefills the issue title/body', () => {
  const project = makeProject({
    slug: 'demo',
    name: 'Demo',
    repo: 'https://github.com/example/demo',
  });

  assert.equal(buildOutdatedReportUrl(null, project), null);
  assert.equal(buildOutdatedReportUrl('   ', project), null);

  const report = buildOutdatedReportUrl('https://github.com/acme/sudo98/', project, '/sudo98/');
  assert.ok(report);
  const url = new URL(report);
  assert.equal(url.origin + url.pathname, 'https://github.com/acme/sudo98/issues/new');
  assert.equal(url.searchParams.get('title'), 'اطلاعات پروژهٔ Demo قدیمی یا نادرست است');
  const body = url.searchParams.get('body') ?? '';
  assert.ok(body.includes('https://github.com/example/demo'));
  assert.ok(body.includes('/sudo98/p/demo'));
});

const aboutTaxonomy: Taxonomy = {
  groups: [
    {
      id: 'platform',
      label: 'پلتفرم',
      param: 'platform',
      kind: 'tree',
      nodes: [
        { id: 'linux', label: 'لینوکس', match: { platforms: ['linux'] } },
        { id: 'windows', label: 'ویندوز', match: { platforms: ['windows'] } },
        { id: 'macos', label: 'مک', match: { platforms: ['macos'] } },
        { id: 'android', label: 'اندروید', match: { platforms: ['android'] } },
        { id: 'ios', label: 'iOS', match: { platforms: ['ios'] } },
        { id: 'web', label: 'وب', match: { platforms: ['web'] } },
      ],
    },
    {
      id: 'category',
      label: 'دسته‌بندی',
      param: 'category',
      kind: 'tree',
      nodes: [{ id: 'dev-tools', label: 'ابزار برنامه‌نویسی', match: { category: ['dev-tools'] } }],
    },
    {
      id: 'tags',
      label: 'تگ‌ها',
      param: 'tag',
      kind: 'dynamic',
      source: 'tags',
      nodes: [{ id: 'persian', label: 'persian', match: { tags: ['persian'] } }],
    },
    {
      id: 'language',
      label: 'زبان‌ها',
      param: 'language',
      kind: 'dynamic',
      source: 'language',
      nodes: [{ id: 'TypeScript', label: 'TypeScript', match: { language: ['TypeScript'] } }],
    },
    {
      id: 'alternatives',
      label: 'جایگزین برای',
      param: 'alt',
      kind: 'tree',
      nodes: [
        {
          id: 'react-datepicker',
          label: 'react-datepicker',
          match: { alternative_to: ['react-datepicker'] },
        },
      ],
    },
    {
      id: 'iran-link',
      label: 'ارتباط با ایران',
      param: 'iran_link',
      kind: 'tree',
      nodes: [
        { id: 'iranian_made', label: 'ساخته‌شده در ایران', match: { iran_link: ['iranian_made'] } },
        {
          id: 'iranian_contributors',
          label: 'مشارکت‌کنندگان ایرانی',
          match: { iran_link: ['iranian_contributors'] },
        },
        {
          id: 'serves_iranians',
          label: 'برای کاربران ایرانی',
          match: { iran_link: ['serves_iranians'] },
        },
        { id: 'general', label: 'عمومی', match: { iran_link: ['general'] } },
      ],
    },
    {
      id: 'persian-support',
      label: 'پشتیبانی فارسی',
      param: 'persian',
      kind: 'tree',
      nodes: [
        { id: 'full', label: 'کامل', match: { persian_support: ['full'] } },
        { id: 'none', label: 'ندارد', match: { persian_support: ['none'] } },
      ],
    },
    {
      id: 'license',
      label: 'مجوز',
      param: 'license',
      kind: 'dynamic',
      source: 'license',
      nodes: [{ id: 'MIT', label: 'MIT', match: { license: ['MIT'] } }],
    },
    {
      id: 'works-in-iran',
      label: 'کارکرد در ایران',
      param: 'iran',
      kind: 'tree',
      nodes: [
        { id: 'yes', label: 'بله', match: { works_in_iran: ['yes'] } },
        { id: 'no', label: 'خیر', match: { works_in_iran: ['no'] } },
      ],
    },
  ],
};

const aboutLabels = {
  topics: {},
  alternatives: { 'react-datepicker': 'react-datepicker' },
};

test('buildProjectAbout keeps links, chips and known negative facts visible', () => {
  const stats = {
    repo: 'example/demo',
    stars: 42,
    language: 'TypeScript',
    latest_version: 'v1.2.3',
    released_at: '2026-11-15T10:00:00Z',
    pushed_at: null,
    archived: false,
    fetched_at: '2026-12-20T00:00:00Z',
  };
  const about = buildProjectAbout(
    makeProject({
      slug: 'demo',
      name: 'Demo',
      license: 'MIT',
      platforms: ['windows', 'web', 'linux'],
      tags: ['persian'],
      alternative_to: ['react-datepicker'],
      iran_link: 'iranian_made',
      persian_support: 'none',
      works_in_iran: 'no',
      needs_support: true,
      support_note: 'کمک لازم است',
      support_url: 'https://example.com/support',
      links: [
        { type: 'donate', url: 'https://example.com/donate' },
        { type: 'website', url: 'https://example.com' },
        {
          type: 'firefox_addon',
          url: 'https://addons.mozilla.org/firefox/addon/demo/',
        },
      ],
      stats,
    }),
    aboutTaxonomy,
    aboutLabels,
    '/sudo98/',
  );

  assert.deepEqual(
    about.links.map((link) => link.type),
    ['github', 'website', 'donate'],
  );
  assert.equal(about.links[0]?.label, 'گیت‌هاب پروژه');
  assert.equal(about.links[0]?.url, 'https://github.com/example/repo');
  assert.deepEqual(about.badges, [
    { id: 'linux', label: 'Linux', kind: 'os', href: '/sudo98/?platform=linux' },
    { id: 'windows', label: 'Windows', kind: 'os', href: '/sudo98/?platform=windows' },
    { id: 'web', label: 'Web', kind: 'os', href: '/sudo98/?platform=web' },
  ]);
  assert.equal(about.topics[0]?.href, '/sudo98/?category=dev-tools');
  assert.equal(about.topics[1]?.href, '/sudo98/?tag=persian');
  assert.equal(about.license, 'MIT');
  assert.equal(about.licenseHref, '/sudo98/?license=MIT');
  assert.equal(about.language, 'TypeScript');
  assert.equal(about.languageHref, '/sudo98/?language=TypeScript');

  const learning = buildProjectAbout(
    makeProject({
      slug: 'learning',
      category: 'learning-data',
      stats: {
        repo: 'example/learning',
        stars: 1,
        language: 'Rust',
        latest_version: null,
        released_at: null,
        pushed_at: null,
        archived: false,
        fetched_at: '2026-12-20T00:00:00Z',
      },
    }),
    aboutTaxonomy,
    aboutLabels,
    '/sudo98/',
  );
  assert.equal(learning.language, null);
  assert.equal(learning.languageHref, null);
  assert.deepEqual(about.platforms, [
    { id: 'linux', label: 'Linux', href: '/sudo98/?platform=linux' },
    { id: 'windows', label: 'Windows', href: '/sudo98/?platform=windows' },
    { id: 'web', label: 'Web', href: '/sudo98/?platform=web' },
  ]);
  assert.equal(about.alternatives[0]?.href, '/sudo98/?alt=react-datepicker');
  assert.deepEqual(about.iranLink, {
    id: 'iranian_made',
    label: 'ایرانی',
    href: '/sudo98/?iran_link=iranian_made',
  });
  assert.equal(Object.hasOwn(about, 'persianSupport'), false);
  assert.deepEqual(about.worksInIranWarning, { href: '/sudo98/?iran=no' });
  assert.deepEqual(about.needsSupport, {
    note: 'کمک لازم است',
    supportUrl: 'https://example.com/support',
  });
  assert.equal(about.stars, 42);
  assert.equal(about.latestVersion, 'v1.2.3');
  assert.equal(about.releaseHref, 'https://github.com/example/repo/releases');
  assert.equal(about.releasedAt, '2026-11-15T10:00:00Z');
});

test('buildProjectAbout hides unknown or empty facts and yes/unknown works_in_iran', () => {
  const about = buildProjectAbout(
    makeProject({
      slug: 'unknown',
      iran_link: 'unknown',
      persian_support: 'unknown',
      works_in_iran: 'yes',
      needs_support: false,
      stats: {
        repo: 'example/unknown',
        stars: null,
        language: null,
        latest_version: null,
        released_at: null,
        pushed_at: null,
        archived: null,
        fetched_at: '2026-12-20T00:00:00Z',
      },
    }),
    aboutTaxonomy,
    aboutLabels,
  );

  assert.equal(about.iranLink, null);
  assert.equal(about.worksInIranWarning, null);
  assert.equal(about.needsSupport, null);
  assert.equal(about.stars, null);
  assert.equal(about.latestVersion, null);
  assert.equal(about.releaseHref, null);
  assert.equal(about.releasedAt, null);
  assert.equal(about.licenseHref, '/?license=MIT');
  assert.equal(about.language, null);
  assert.equal(about.languageHref, null);
  assert.deepEqual(
    about.links.map((link) => link.type),
    ['github'],
  );
});

test('buildReleasesUrl only links valid GitHub repository releases pages', () => {
  assert.equal(
    buildReleasesUrl('https://github.com/example/repo'),
    'https://github.com/example/repo/releases',
  );
  assert.equal(
    buildReleasesUrl('https://www.github.com/example/repo.git/'),
    'https://www.github.com/example/repo/releases',
  );
  assert.equal(buildReleasesUrl('https://gitlab.com/team/project'), null);
  assert.equal(buildReleasesUrl('https://github.com/only-owner'), null);
  assert.equal(buildReleasesUrl('not a url'), null);
  assert.equal(buildReleasesUrl(''), null);
});

test('buildProjectAbout separates badges from deduped category and tags', () => {
  const about = buildProjectAbout(
    makeProject({
      slug: 'deduped',
      platforms: [],
      category: 'dev-tools',
      tags: ['dev-tools', 'cli', 'gui', 'obsidian'],
    }),
    aboutTaxonomy,
    aboutLabels,
  );

  assert.deepEqual(
    about.badges.map((badge) => [badge.id, badge.kind]),
    [
      ['terminal', 'other'],
      ['obsidian', 'other'],
    ],
  );
  assert.deepEqual(
    about.topics.map((topic) => topic.label),
    ['ابزار برنامه‌نویسی', 'gui'],
  );
});

test('buildProjectAbout uses short iran_link tags and hides general/unknown', () => {
  const contributors = buildProjectAbout(
    makeProject({ slug: 'contributors', iran_link: 'iranian_contributors' }),
    aboutTaxonomy,
    aboutLabels,
    '/sudo98/',
  );
  assert.deepEqual(contributors.iranLink, {
    id: 'iranian_contributors',
    label: 'مشارکت ایرانی',
    href: '/sudo98/?iran_link=iranian_contributors',
  });

  const serves = buildProjectAbout(
    makeProject({ slug: 'serves', iran_link: 'serves_iranians' }),
    aboutTaxonomy,
    aboutLabels,
  );
  assert.deepEqual(serves.iranLink, {
    id: 'serves_iranians',
    label: 'برای ایرانیان',
    href: '/?iran_link=serves_iranians',
  });

  for (const iranLink of ['general', 'unknown'] as const) {
    const hidden = buildProjectAbout(
      makeProject({ slug: iranLink, iran_link: iranLink }),
      aboutTaxonomy,
      aboutLabels,
    );
    assert.equal(hidden.iranLink, null, iranLink);
  }
});

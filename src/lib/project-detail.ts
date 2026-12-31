// Pure helpers for the static project detail page (/p/<slug>). Kept free of
// Astro/Preact imports so they can be unit-tested with Node's native runner.

// Explicit .ts extension so Node's test runner can load this module directly.
import { isStoreLinkType, projectLinkLabels } from './project-links.ts';
import { buildTagHref } from './url-state.ts';
import { taxonomyGroupLabels } from './facets.ts';
import {
  deriveProjectBadges,
  visibleProjectLanguage,
  visibleProjectTags,
  type ProjectBadgeId,
  type ProjectBadgeKind,
} from './project-badges.ts';
import {
  linkTypeValues,
  platformValues,
  type Install,
  type Interface,
  type IranLink,
  type LinkType,
  type Platform,
  type Project,
  type Taxonomy,
  type TaxonomyNode,
} from './types.ts';

/** Persian labels for interfaces (interfaces have no standalone taxonomy group). */
export const interfaceLabels: Record<Interface, string> = {
  cli: 'CLI',
  tui: 'TUI',
  gui: 'GUI',
  web: 'وب',
  library: 'کتابخانه',
  font: 'فونت',
};

/** Short platform names shown in one compact line on the project About panel. */
export const platformShortLabels: Record<Platform, string> = {
  linux: 'Linux',
  windows: 'Windows',
  macos: 'macOS',
  android: 'Android',
  ios: 'iOS',
  web: 'Web',
};

/**
 * Short Persian tags for verified iran_link values. `general` and `unknown`
 * are intentionally hidden from the About panel.
 */
export const iranLinkShortLabels: Partial<Record<IranLink, string>> = {
  iranian_made: 'ایرانی',
  iranian_contributors: 'مشارکت ایرانی',
  serves_iranians: 'برای ایرانیان',
};

export interface PrimaryBadge {
  text: string;
  help: boolean;
}

/**
 * Cards and the detail hero show at most one calm badge. Priority: needs
 * support, then the Iranian link, then Persian support. Unknown values never
 * become badges.
 */
export function pickPrimaryBadge(
  project: Project,
  iranLinkLabels: Record<string, string>,
  persianSupportLabels: Record<string, string>,
): PrimaryBadge | null {
  if (project.needs_support) {
    return { text: 'نیاز به حمایت', help: true };
  }

  if (project.iran_link === 'iranian_made') {
    return { text: iranLinkLabels.iranian_made ?? 'ساخته‌شده در ایران', help: false };
  }

  if (project.iran_link === 'serves_iranians') {
    return { text: iranLinkLabels.serves_iranians ?? 'برای کاربران ایرانی', help: false };
  }

  if (project.iran_link === 'iranian_contributors') {
    return {
      text: iranLinkLabels.iranian_contributors ?? 'مشارکت‌کنندگان ایرانی',
      help: false,
    };
  }

  if (project.persian_support === 'full') {
    return { text: 'فارسی کامل', help: false };
  }

  if (project.persian_support === 'partial') {
    return { text: persianSupportLabels.partial ?? 'فارسی نسبی', help: false };
  }

  return null;
}

/**
 * Info rows hide only unknown or empty values. Known negative values such as
 * works_in_iran "no" and persian_support "none" stay visible as useful warnings.
 */
export function hasKnownInfoValue(value: string | null | undefined): boolean {
  const trimmed = value?.trim();
  return Boolean(trimmed) && trimmed !== 'unknown';
}

function collectNodeIds(nodes: TaxonomyNode[], into: Set<string>): void {
  for (const node of nodes) {
    into.add(node.id);
    if (node.children) collectNodeIds(node.children, into);
  }
}

/**
 * BASE_URL-aware link to the catalog filtered by one taxonomy node. Returns
 * null when the group/node does not exist, so callers render a plain chip
 * instead of linking to a filter the explorer would silently ignore.
 */
export function resolveTagHref(
  taxonomy: Taxonomy,
  groupId: string,
  nodeId: string,
  base?: string,
): string | null {
  const group = taxonomy.groups.find((candidate) => candidate.id === groupId);
  if (!group) return null;

  const ids = new Set<string>();
  collectNodeIds(group.nodes, ids);
  if (!ids.has(nodeId)) return null;

  return buildTagHref(group.param, nodeId, base);
}


export interface RepoOwner {
  name: string;
  /** GitHub profile URL when the repository is hosted on github.com. */
  url: string | null;
}

/** Owner/login parsed from a repository URL; never guesses missing segments. */
export function getRepoOwner(repo: string): RepoOwner | null {
  try {
    const url = new URL(repo);
    const segments = url.pathname.split('/').filter(Boolean);
    if (segments.length < 2) return null;
    const name = decodeURIComponent(segments[0]);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    return {
      name,
      url: host === 'github.com' ? `https://github.com/${encodeURIComponent(name)}` : null,
    };
  } catch {
    return null;
  }
}

/**
 * Releases page URL for a GitHub repository; null for missing/invalid URLs and
 * hosts whose releases path is unknown.
 */
export function buildReleasesUrl(repo: string): string | null {
  const trimmed = repo.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (host !== 'github.com') return null;
    const path = url.pathname.replace(/\/+$/, '').replace(/\.git$/i, '');
    if (path.split('/').filter(Boolean).length < 2) return null;
    return `${url.origin}${path}/releases`;
  } catch {
    return null;
  }
}

/** Telegram share intent URL with the page URL and title encoded safely. */
export function buildTelegramShareUrl(pageUrl: string, text: string): string {
  return `https://t.me/share/url?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(text)}`;
}

/** Env-gated "report outdated" GitHub issue link; null without PUBLIC_REPO_URL. */
export function buildOutdatedReportUrl(
  repoBase: string | null,
  project: Pick<Project, 'name' | 'slug' | 'repo'>,
  base = '/',
): string | null {
  const trimmed = repoBase?.trim().replace(/\/+$/, '');
  if (!trimmed) return null;

  const pageBase = base.endsWith('/') ? base : `${base}/`;
  const title = `اطلاعات پروژهٔ ${project.name} قدیمی یا نادرست است`;
  const body = [
    `پروژه: ${project.name}`,
    `نشانی مخزن: ${project.repo}`,
    `صفحهٔ پروژه: ${pageBase}p/${project.slug}`,
    '',
    'چه اطلاعاتی قدیمی یا نادرست است؟',
  ].join('\n');

  return `${trimmed}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
}

export interface AboutChip {
  id: string;
  label: string;
  href: string | null;
}

export type AboutLinkType = LinkType | 'github';

export interface AboutLink {
  type: AboutLinkType;
  label: string;
  url: string;
}

export interface ProjectAboutLabels {
  topics: Record<string, string>;
  alternatives: Record<string, string>;
}

export interface AboutBadge {
  id: ProjectBadgeId;
  label: string;
  kind: ProjectBadgeKind;
  href: string | null;
}

export interface ProjectAboutData {
  links: AboutLink[];
  badges: AboutBadge[];
  topics: AboutChip[];
  platforms: AboutChip[];
  alternatives: AboutChip[];
  license: string;
  licenseHref: string | null;
  language: string | null;
  languageHref: string | null;
  stars: number | null;
  latestVersion: string | null;
  releaseHref: string | null;
  releasedAt: string | null;
  iranLink: AboutChip | null;
  worksInIranWarning: { href: string | null } | null;
  needsSupport: { note?: string; supportUrl?: string } | null;
}

function cleanText(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function chipFor(
  taxonomy: Taxonomy,
  groupId: string,
  id: string,
  labels: Record<string, string>,
  base?: string,
): AboutChip {
  return {
    id,
    label: labels[id] ?? id,
    href: resolveTagHref(taxonomy, groupId, id, base),
  };
}

/**
 * GitHub-style About panel model. Unknown/empty facts stay null; known
 * negative facts such as works_in_iran "no" remain visible. `general` and
 * `unknown` iran_link values stay hidden, and no persian_support chip is shown.
 */
export function buildProjectAbout(
  project: Project,
  taxonomy: Taxonomy,
  labels: ProjectAboutLabels,
  base?: string,
): ProjectAboutData {
  const repoUrl = project.repo.trim();
  const githubLink: AboutLink[] = repoUrl
    ? [
        {
          type: 'github',
          label: getRepoOwner(repoUrl)?.url ? 'گیت‌هاب پروژه' : 'سورس کد پروژه',
          url: repoUrl,
        },
      ]
    : [];
  const links = [
    ...githubLink,
    ...linkTypeValues
      .filter((type) => !isStoreLinkType(type))
      .flatMap((type): AboutLink[] => {
        const link = project.links.find((candidate) => candidate.type === type);
        return link ? [{ type, label: projectLinkLabels[type], url: link.url }] : [];
      }),
  ];

  const stats = project.stats;
  const language = visibleProjectLanguage(cleanText(stats?.language), project);
  const latestVersion = cleanText(stats?.latest_version);
  const iranLinkLabel = iranLinkShortLabels[project.iran_link];
  const derivedBadges = deriveProjectBadges(project);
  const visibleTags = visibleProjectTags(project, derivedBadges);

  return {
    links,
    badges: derivedBadges.map((badge) => ({
      id: badge.id,
      label: badge.label,
      kind: badge.kind,
      href: resolveTagHref(taxonomy, badge.groupId, badge.nodeId, base),
    })),
    topics: [
      ...(project.category
        ? [
            {
              id: project.category,
              label:
                taxonomyGroupLabels(taxonomy, 'category')[project.category] ?? project.category,
              href: resolveTagHref(taxonomy, 'category', project.category, base),
            },
          ]
        : []),
      ...visibleTags.map((id) => chipFor(taxonomy, 'tags', id, labels.topics, base)),
    ],
    platforms: [...project.platforms]
      .sort((a, b) => platformValues.indexOf(a) - platformValues.indexOf(b))
      .map((id) => ({
        id,
        label: platformShortLabels[id] ?? id,
        href: resolveTagHref(taxonomy, 'platform', id, base),
      })),
    alternatives: project.alternative_to.map((id) =>
      chipFor(taxonomy, 'alternatives', id, labels.alternatives, base),
    ),
    license: project.license,
    licenseHref: project.license.trim()
      ? resolveTagHref(taxonomy, 'license', project.license, base)
      : null,
    language,
    languageHref: language ? resolveTagHref(taxonomy, 'language', language, base) : null,
    stars: stats?.stars ?? null,
    latestVersion,
    releaseHref: latestVersion ? buildReleasesUrl(project.repo) : null,
    releasedAt: cleanText(stats?.released_at),
    iranLink: iranLinkLabel
      ? {
          id: project.iran_link,
          label: iranLinkLabel,
          href: resolveTagHref(taxonomy, 'iran-link', project.iran_link, base),
        }
      : null,
    worksInIranWarning:
      project.works_in_iran === 'no'
        ? { href: resolveTagHref(taxonomy, 'works-in-iran', 'no', base) }
        : null,
    needsSupport: project.needs_support
      ? { note: project.support_note, supportUrl: project.support_url }
      : null,
  };
}

/** Primary install first, then secondary commands in their authored order. */
export function orderInstalls(installs: readonly Install[]): Install[] {
  return [...installs].sort((a, b) => Number(b.primary) - Number(a.primary));
}

export interface RelatedProject {
  project: Project;
  score: number;
}

/**
 * Deterministic related projects: shared topics weigh most, then shared
 * alternatives, then a known shared iran_link. Ties break by name/slug.
 */
export function getRelatedProjects(
  projects: readonly Project[],
  current: Project,
  limit = 4,
): Project[] {
  const scored: RelatedProject[] = [];

  for (const candidate of projects) {
    if (candidate.slug === current.slug) continue;

    const sharedTopics = current.tags.filter((tag) =>
      candidate.tags.includes(tag),
    ).length;
    const sharedAlternatives = current.alternative_to.filter((alt) =>
      candidate.alternative_to.includes(alt),
    ).length;
    const sameIranLink =
      current.iran_link !== 'unknown' && candidate.iran_link === current.iran_link ? 1 : 0;

    const score = sharedTopics * 3 + sharedAlternatives * 2 + sameIranLink;
    if (score > 0) scored.push({ project: candidate, score });
  }

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      a.project.name.localeCompare(b.project.name, 'fa') ||
      a.project.slug.localeCompare(b.project.slug),
  );

  return scored.slice(0, Math.max(0, limit)).map((entry) => entry.project);
}

// Safe schema.org structured data for static project pages. This module is
// dependency-free (no Astro/Preact imports) so tests can run it under Node.

import type { Project } from './types';

export interface ProjectJsonLdOptions {
  /** Topic id -> Persian label map, used to build human-readable keywords. */
  topicLabels?: Record<string, string>;
  /** PUBLIC_SITE_URL; when unset, the `url` field is omitted entirely. */
  siteUrl?: string | null;
  /** Astro BASE_URL, e.g. "/" or "/sudo98/". */
  base?: string;
}

export interface SoftwareSourceCodeJsonLd {
  '@context': 'https://schema.org';
  '@type': 'SoftwareSourceCode';
  name: string;
  description: string;
  codeRepository: string;
  license?: string;
  keywords?: string[];
  inLanguage?: string;
  url?: string;
}

function normalizeBase(base: string | undefined): string {
  const trimmed = (base ?? '/').trim();
  if (!trimmed || trimmed === '/') return '/';
  return `/${trimmed.replace(/^\/+|\/+$/g, '')}/`;
}

function normalizeSiteUrl(siteUrl: string | null | undefined): string | null {
  const trimmed = siteUrl?.trim().replace(/\/+$/, '');
  return trimmed ? trimmed : null;
}

/** Absolute page URL, only when PUBLIC_SITE_URL is configured. */
export function buildProjectPageUrl(
  slug: string,
  siteUrl: string | null | undefined,
  base: string | undefined = '/',
): string | null {
  const site = normalizeSiteUrl(siteUrl);
  if (!site) return null;
  return `${site}${normalizeBase(base)}p/${slug}`;
}

/** Build the SoftwareSourceCode JSON-LD object for one project. */
export function buildProjectJsonLd(
  project: Project,
  options: ProjectJsonLdOptions = {},
): SoftwareSourceCodeJsonLd {
  const { topicLabels = {}, siteUrl = null, base = '/' } = options;

  const keywords = [
    ...new Set(
      project.topics
        .map((topic) => topicLabels[topic] ?? topic)
        .map((keyword) => keyword.trim())
        .filter(Boolean),
    ),
  ];

  const data: SoftwareSourceCodeJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareSourceCode',
    name: project.name,
    description: project.long_description?.text ?? project.summary,
    codeRepository: project.repo,
  };

  const license = project.license?.trim();
  if (license) data.license = license;

  if (keywords.length > 0) data.keywords = keywords;

  if (project.persian_support === 'full' || project.persian_support === 'partial') {
    data.inLanguage = 'fa';
  }

  const url = buildProjectPageUrl(project.slug, siteUrl, base);
  if (url) data.url = url;

  return data;
}

/**
 * Serialize JSON-LD for inline <script> injection. Escaping `<` prevents a
 * value containing `</script>` from ending the script element early.
 */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

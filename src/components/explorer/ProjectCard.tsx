import { Globe } from 'lucide-preact';
import GithubMark from '../icons/GithubMark';
import ProjectBadges from '../ProjectBadges';
import ProjectDeveloper from '../ProjectDeveloper';
import StarIcon from '../StarIcon';
import {
  deriveProjectBadges,
  visibleProjectLanguage,
  visibleProjectTags,
} from '../../lib/project-badges';
import { withBase } from '../../lib/url';
import { formatJalaliDate, formatNumber } from '../../lib/format';
import { findProjectLink, projectLinkLabels } from '../../lib/project-links';
import { resolveTagHref } from '../../lib/project-detail';
import { taxonomyGroupLabels } from '../../lib/facets';
import type { Project, Taxonomy } from '../../lib/types';

interface Props {
  project: Project;
  taxonomy: Taxonomy;
  topicLabels: Record<string, string>;
  persianSupportLabels: Record<string, string>;
  highlighted?: boolean;
  slot?: number;
  /** Inert preview used by the /submit builder (no links or navigation). */
  preview?: boolean;
}

const tagBaseClass =
  'relative z-10 inline-flex items-center rounded-sm border border-border px-2 py-0.5 text-xs text-fg-muted';
const tagLinkClass = `${tagBaseClass} transition-colors hover:border-border-strong hover:bg-surface-hover hover:text-link-hover`;

/**
 * LTR catalog card. The title anchor stretches over the card via an absolute
 * pseudo-element so the whole card opens the project without nesting anchors;
 * tag links and external icon links sit above that overlay with their own
 * stacking context.
 */
export default function ProjectCard({
  project,
  taxonomy,
  topicLabels: _topicLabels,
  persianSupportLabels,
  highlighted = false,
  slot,
  preview = false,
}: Props) {
  const stats = project.stats;
  const pushedDate = formatJalaliDate(stats?.pushed_at);
  const website = findProjectLink(project.links, 'website');
  const installMethods = project.package_managers.filter((method) => method.trim());
  const rawLanguage = stats?.language?.trim() || null;
  const persianSupportLabel =
    project.persian_support !== 'unknown'
      ? persianSupportLabels[project.persian_support] ?? project.persian_support
      : null;
  const hasName = project.name.trim().length > 0;
  const hasSummary = project.summary.trim().length > 0;
  const hasFooter = Boolean(
    stats?.stars != null ||
      stats?.latest_version ||
      pushedDate ||
      website ||
      project.repo.trim(),
  );

  const categoryLabels = taxonomyGroupLabels(taxonomy, 'category');
  const categoryLabel = project.category
    ? (categoryLabels[project.category] ?? project.category)
    : null;
  const language = visibleProjectLanguage(rawLanguage, project, categoryLabel);
  const developer = project.developer?.trim() || null;
  const developerHref = developer
    ? resolveTagHref(taxonomy, 'developer', developer)
    : null;
  const badges = deriveProjectBadges(project).map((badge) => ({
    ...badge,
    href: resolveTagHref(taxonomy, badge.groupId, badge.nodeId),
  }));
  const visibleTags = visibleProjectTags(project, badges, {
    hideGui: true,
    categoryLabel,
    languageLabel: language,
  });
  const tags = [
    ...(project.category
      ? [
          {
            key: `category:${project.category}`,
            label: categoryLabels[project.category] ?? project.category,
            href: resolveTagHref(taxonomy, 'category', project.category),
            mono: false,
            surface2: false,
            dir: 'auto' as const,
          },
        ]
      : []),
    ...(language
      ? [
          {
            key: `language:${language}`,
            label: language,
            href: resolveTagHref(taxonomy, 'language', language),
            mono: true,
            surface2: false,
            dir: 'ltr' as const,
          },
        ]
      : []),
    ...visibleTags
      .map((tag) => ({
        key: `tag:${tag}`,
        label: tag,
        href: resolveTagHref(taxonomy, 'tags', tag),
        mono: true,
        surface2: false,
        dir: 'ltr' as const,
      })),
    ...(persianSupportLabel
      ? [
          {
            key: `persian:${project.persian_support}`,
            label: `پشتیبانی فارسی: ${persianSupportLabel}`,
            href: resolveTagHref(taxonomy, 'persian-support', project.persian_support),
            mono: false,
            surface2: false,
            dir: 'auto' as const,
          },
        ]
      : []),
    ...(project.license.trim()
      ? [
          {
            key: 'license',
            label: project.license,
            href: resolveTagHref(taxonomy, 'license', project.license),
            mono: true,
            surface2: false,
            dir: 'ltr' as const,
          },
        ]
      : []),
    ...installMethods.map((method) => ({
      key: `manager:${method}`,
      label: method,
      href: resolveTagHref(taxonomy, 'package-managers', method),
      mono: true,
      surface2: true,
      dir: 'ltr' as const,
    })),
  ];

  return (
    <article
      dir="ltr"
      class={`card relative flex min-w-0 flex-col gap-3 ${
        highlighted ? 'border-focus ring-2 ring-focus' : ''
      }`}
      data-project={project.slug}
      data-catalog-slot={slot}
    >
      <div class="flex min-w-0 flex-col gap-2">
        {/* Real anchor; its stretched pseudo-element covers the whole card. */}
        {preview ? (
          <span dir="auto" class="block min-w-0 break-words text-lg font-bold text-fg">
            {hasName ? project.name : <span class="text-fg-muted">نام پروژه</span>}
          </span>
        ) : (
          <a
            href={withBase(`p/${project.slug}`)}
            dir="auto"
            class="block min-w-0 break-words text-lg font-bold text-fg transition-colors after:absolute after:inset-0 hover:text-link-hover"
          >
            {project.name}
          </a>
        )}

        {hasSummary ? (
          <p dir="auto" class="break-words text-sm text-fg-muted">
            {project.summary}
          </p>
        ) : preview ? (
          <p dir="auto" class="break-words text-sm text-fg-muted">
            خلاصهٔ پروژه
          </p>
        ) : null}

        <ProjectBadges badges={badges} preview={preview} />

        <div class="flex min-w-0 flex-wrap items-center gap-1.5">
          {tags.map((tag) => {
            const className = `${tag.mono ? `${tagBaseClass} font-mono` : tagBaseClass} ${
              tag.surface2 ? 'bg-surface-2' : 'bg-canvas'
            }`;
            if (preview || !tag.href) {
              return (
                <span key={tag.key} dir={tag.dir} class={className}>
                  {tag.label}
                </span>
              );
            }
            return (
              <a
                key={tag.key}
                href={tag.href}
                dir={tag.dir}
                class={`${tagLinkClass} ${tag.mono ? 'font-mono' : ''} ${
                  tag.surface2 ? 'bg-surface-2' : 'bg-canvas'
                }`}
              >
                {tag.label}
              </a>
            );
          })}
          <ProjectDeveloper developer={developer} href={developerHref} preview={preview} />
        </div>
      </div>

      {hasFooter && (
      <div class="mt-auto flex min-w-0 flex-wrap items-center justify-start gap-x-3 gap-y-2 border-t border-border pt-2.5">
        <div class="flex flex-wrap items-center gap-3 text-xs text-fg-muted">
          {stats?.stars != null && (
            <span class="inline-flex items-center gap-1" title="ستاره‌های گیت‌هاب">
              <StarIcon stars={stats.stars} />
              <span class="font-mono" dir="ltr">
                {formatNumber(stats.stars)}
              </span>
            </span>
          )}
          {stats?.latest_version && (
            <span class="font-mono" dir="ltr" title="آخرین نسخه در گیت‌هاب">
              {stats.latest_version}
            </span>
          )}
          {pushedDate && (
            <span class="font-mono" dir="ltr" title="آخرین به‌روزرسانی">
              {pushedDate}
            </span>
          )}
        </div>

        <div class="flex items-center gap-0.5">
          {website &&
            (preview ? (
              <span
                class="icon-btn relative z-10"
                title={projectLinkLabels.website}
                role="img"
                aria-label={`${projectLinkLabels.website} ${project.name}`}
              >
                <Globe size={15} strokeWidth={1.75} aria-hidden="true" />
              </span>
            ) : (
              <a
                href={website.url}
                target="_blank"
                rel="noopener noreferrer"
                class="icon-btn relative z-10"
                title={projectLinkLabels.website}
                aria-label={`${projectLinkLabels.website} ${project.name}`}
              >
                <Globe size={15} strokeWidth={1.75} aria-hidden="true" />
              </a>
            ))}
          {project.repo.trim() &&
            (preview ? (
              <span
                class="icon-btn relative z-10"
                title="باز کردن در گیت‌هاب"
                role="img"
                aria-label={`گیت‌هاب ${project.name}`}
              >
                <GithubMark size={15} />
              </span>
            ) : (
              /* Real anchor so middle-click natively opens GitHub in a new tab. */
              <a
                href={project.repo}
                target="_blank"
                rel="noopener noreferrer"
                class="icon-btn relative z-10"
                title="باز کردن در گیت‌هاب"
                aria-label={`گیت‌هاب ${project.name}`}
              >
                <GithubMark size={15} />
              </a>
            ))}
        </div>
      </div>
      )}
    </article>
  );
}

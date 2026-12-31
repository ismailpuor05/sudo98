import StarIcon from '../StarIcon';
import ProjectBadges from '../ProjectBadges';
import ProjectDeveloper from '../ProjectDeveloper';
import { withBase } from '../../lib/url';
import { formatNumber } from '../../lib/format';
import {
  categoryCoveredByBadges,
  deriveProjectBadges,
  limitProjectTags,
  LIST_TAG_LIMIT,
  visibleProjectLanguage,
  visibleProjectTags,
} from '../../lib/project-badges';
import { resolveTagHref } from '../../lib/project-detail';
import { taxonomyGroupLabels } from '../../lib/facets';
import type { Project, Taxonomy } from '../../lib/types';

interface Props {
  project: Project;
  taxonomy: Taxonomy;
  highlighted?: boolean;
  slot?: number;
}

const tagBaseClass =
  'relative z-10 inline-flex items-center rounded-sm border border-border bg-canvas px-2 py-0.5 text-xs text-fg-muted';
const tagLinkClass = `${tagBaseClass} transition-colors hover:border-border-strong hover:bg-surface-hover hover:text-link-hover`;

/**
 * Compact terminal-style list row: "Name · developer - summary" in one
 * wrapping LTR flow with the star count pinned to the right end. Badges,
 * category, language and tags share one wrapping metadata row above a
 * stretched title link.
 */
export default function ProjectListRow({
  project,
  taxonomy,
  highlighted = false,
  slot,
}: Props) {
  const hasName = project.name.trim().length > 0;
  const hasSummary = project.summary.trim().length > 0;
  const stars = project.stats?.stars ?? null;
  const rawLanguage = project.stats?.language?.trim() || null;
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
  const limitedTags = limitProjectTags(visibleTags, LIST_TAG_LIMIT);
  const showCategory = Boolean(
    project.category && !categoryCoveredByBadges(project.category, badges),
  );
  const chips = [
    ...(showCategory && project.category
      ? [
          {
            key: `category:${project.category}`,
            label: categoryLabel ?? project.category,
            href: resolveTagHref(taxonomy, 'category', project.category),
            mono: false,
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
            dir: 'ltr' as const,
          },
        ]
      : []),
    ...limitedTags.shown.map((tag) => ({
      key: `tag:${tag}`,
      label: tag,
      href: resolveTagHref(taxonomy, 'tags', tag),
      mono: true,
      dir: 'ltr' as const,
    })),
  ];

  return (
    <article
      dir="ltr"
      data-project={project.slug}
      data-catalog-slot={slot}
      class={`relative flex min-w-0 flex-col gap-1.5 rounded-sm px-2 py-1.5 transition-colors hover:bg-surface-hover ${
        highlighted ? 'bg-surface-hover' : ''
      }`}
    >
      <div class="flex min-w-0 items-start justify-between gap-3">
        <div class="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-1.5 gap-y-0.5 break-words">
          {hasName && (
            <a
              href={withBase(`p/${project.slug}`)}
              dir="auto"
              class="min-w-0 break-words font-mono text-sm text-accent-text transition-colors after:absolute after:inset-0 hover:text-link-hover"
            >
              {project.name}
            </a>
          )}
          {developer && (
            <span class="inline-flex min-w-0 max-w-full items-baseline gap-1 text-fg-muted">
              <span aria-hidden="true" class="shrink-0 text-xs">
                ·
              </span>
              <ProjectDeveloper developer={developer} href={developerHref} />
            </span>
          )}
          {hasSummary && (
            <>
              {hasName && (
                <span
                  aria-hidden="true"
                  class="hidden font-mono text-xs text-fg-muted sm:inline"
                >
                  {' - '}
                </span>
              )}
              <bdi
                dir="auto"
                class="min-w-0 break-words text-xs text-fg-muted"
              >
                {project.summary}
              </bdi>
            </>
          )}
        </div>

        {stars !== null && (
          <span
            class="mt-0.5 inline-flex shrink-0 items-center gap-1 text-xs text-fg-muted"
            title="ستاره‌های گیت‌هاب"
          >
            <StarIcon stars={stars} />
            <span class="font-mono" dir="ltr">
              {formatNumber(stars)}
            </span>
          </span>
        )}
      </div>

      <div class="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
        <ProjectBadges badges={badges} inline />

        {chips.map((chip) => {
          const className = `${tagBaseClass} ${chip.mono ? 'font-mono' : ''}`;
          if (!chip.href) {
            return (
              <span key={chip.key} dir={chip.dir} class={className}>
                {chip.label}
              </span>
            );
          }
          return (
            <a
              key={chip.key}
              href={chip.href}
              dir={chip.dir}
              class={`${tagLinkClass} ${chip.mono ? 'font-mono' : ''}`}
            >
              {chip.label}
            </a>
          );
        })}

        {limitedTags.hidden.length > 0 && (
          <span
            class="inline-flex items-center px-1 py-0.5 font-mono text-xs text-fg-muted"
            title={`تگ‌های بیشتر: ${limitedTags.hidden.join('، ')}`}
            dir="ltr"
          >
            +{formatNumber(limitedTags.hidden.length)}
          </span>
        )}

      </div>
    </article>
  );
}

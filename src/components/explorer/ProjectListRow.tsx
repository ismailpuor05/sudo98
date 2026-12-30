import StarIcon from '../StarIcon';
import ProjectBadges from '../ProjectBadges';
import { withBase } from '../../lib/url';
import { formatNumber } from '../../lib/format';
import { deriveProjectBadges, visibleProjectTags } from '../../lib/project-badges';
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
 * Compact terminal-style list row: name, " - " and the short description in
 * one LTR flow with the star count pinned to the right end. On narrow screens
 * the description drops under the name. Badges and neutral tags sit below,
 * above a stretched title link so the rest of the row still opens the project.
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
  const language = project.stats?.language?.trim() || null;
  const categoryLabels = taxonomyGroupLabels(taxonomy, 'category');
  const badges = deriveProjectBadges(project).map((badge) => ({
    ...badge,
    href: resolveTagHref(taxonomy, badge.groupId, badge.nodeId),
  }));
  const visibleTags = visibleProjectTags(project, badges);
  const chips = [
    ...(project.category
      ? [
          {
            key: `category:${project.category}`,
            label: categoryLabels[project.category] ?? project.category,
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
    ...visibleTags.map((tag) => ({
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
        <div class="min-w-0 flex-1 break-words">
          {hasName && (
            <a
              href={withBase(`p/${project.slug}`)}
              dir="auto"
              class="block break-words font-mono text-sm text-accent-text transition-colors after:absolute after:inset-0 hover:text-link-hover sm:inline"
            >
              {project.name}
            </a>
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
                class="block min-w-0 break-words text-xs text-fg-muted sm:inline"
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

      <ProjectBadges badges={badges} />

      {chips.length > 0 && (
        <div class="flex flex-wrap gap-1.5">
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
        </div>
      )}
    </article>
  );
}

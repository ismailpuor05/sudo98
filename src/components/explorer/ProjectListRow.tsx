import StarIcon from '../StarIcon';
import { withBase } from '../../lib/url';
import { formatNumber } from '../../lib/format';
import type { Project } from '../../lib/types';

interface Props {
  project: Project;
  highlighted?: boolean;
  slot?: number;
}

/**
 * Compact terminal-style list row: name, " - " and the short description in
 * one LTR flow with the star count pinned to the right end. On narrow screens
 * the description drops under the name. The whole row is one real anchor.
 */
export default function ProjectListRow({ project, highlighted = false, slot }: Props) {
  const hasName = project.name.trim().length > 0;
  const hasSummary = project.summary.trim().length > 0;
  const stars = project.stats?.stars ?? null;

  return (
    <a
      href={withBase(`p/${project.slug}`)}
      dir="ltr"
      data-project={project.slug}
      data-catalog-slot={slot}
      class={`group flex min-w-0 items-start justify-between gap-3 rounded-sm px-2 py-1.5 text-start transition-colors hover:bg-surface-hover ${
        highlighted ? 'bg-surface-hover' : ''
      }`}
    >
      <span class="min-w-0 flex-1 break-words">
        {hasName && (
          <span
            dir="auto"
            class="block break-words font-mono text-sm text-accent-text transition-colors sm:inline"
          >
            {project.name}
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
              class="block min-w-0 break-words text-xs text-fg-muted sm:inline"
            >
              {project.summary}
            </bdi>
          </>
        )}
      </span>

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
    </a>
  );
}

import { Globe, Star } from 'lucide-preact';
import GithubMark from '../icons/GithubMark';
import { withBase } from '../../lib/url';
import { formatNumber } from '../../lib/format';
import { findProjectLink, projectLinkLabels } from '../../lib/project-links';
import { pickPrimaryBadge } from '../../lib/project-detail';
import type { Project } from '../../lib/types';

interface Props {
  project: Project;
  topicLabels: Record<string, string>;
  iranLinkLabels: Record<string, string>;
  persianSupportLabels: Record<string, string>;
  highlighted?: boolean;
}

/**
 * LTR catalog card. The title anchor stretches over the card via an absolute
 * pseudo-element so the whole card opens the project without nesting anchors;
 * external icon links sit above that overlay with their own stacking context.
 */
export default function ProjectCard({
  project,
  topicLabels,
  iranLinkLabels,
  persianSupportLabels,
  highlighted = false,
}: Props) {
  const badge = pickPrimaryBadge(project, iranLinkLabels, persianSupportLabels);
  const stats = project.stats;
  const website = findProjectLink(project.links, 'website');
  const installMethods = project.package_managers;

  return (
    <article
      dir="ltr"
      class={`card relative flex min-w-0 flex-col gap-3 ${
        highlighted ? 'border-focus ring-2 ring-focus' : ''
      }`}
      data-project={project.slug}
    >
      <div class="flex min-w-0 flex-col gap-2">
        <div class="flex min-w-0 items-start justify-between gap-2">
          {/* Real anchor; its stretched pseudo-element covers the whole card. */}
          <a
            href={withBase(`p/${project.slug}`)}
            dir="auto"
            class="min-w-0 break-words text-lg font-bold text-fg transition-colors after:absolute after:inset-0 hover:underline"
          >
            {project.name}
          </a>

          {badge && (
            <div class="flex shrink-0 justify-end">
              <span
                class={
                  badge.help
                    ? 'badge badge-help'
                    : 'badge border border-border bg-surface-2 text-fg-muted'
                }
                dir="auto"
              >
                {badge.text}
              </span>
            </div>
          )}
        </div>

        <p dir="auto" class="break-words text-sm text-fg-muted">
          {project.summary}
        </p>

        <div class="flex flex-wrap gap-1.5">
          {project.topics.map((topic) => (
            <span
              class="inline-flex items-center rounded-sm border border-border bg-canvas px-2 py-0.5 text-xs text-fg-muted"
              dir="auto"
            >
              {topicLabels[topic] ?? topic}
            </span>
          ))}
          <span
            class="inline-flex items-center rounded-sm border border-border bg-canvas px-2 py-0.5 font-mono text-xs text-fg-muted"
            dir="ltr"
          >
            {project.license}
          </span>
          {installMethods.map((method) => (
            <span
              key={method}
              class="inline-flex items-center rounded-sm border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs text-fg-muted"
              dir="ltr"
              title="روش نصب"
            >
              {method}
            </span>
          ))}
        </div>
      </div>

      <div class="mt-auto flex min-w-0 flex-wrap items-center justify-start gap-x-3 gap-y-2 border-t border-border pt-2.5">
        <div class="flex flex-wrap items-center gap-3 text-xs text-fg-muted">
          {stats?.stars != null && (
            <span class="inline-flex items-center gap-1" title="ستاره‌های گیت‌هاب">
              <Star size={14} strokeWidth={1.75} class="text-accent-text" aria-hidden="true" />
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
          {stats?.pushed_at && (
            <span class="font-mono" dir="ltr" title="آخرین به‌روزرسانی">
              {stats.pushed_at.slice(0, 10)}
            </span>
          )}
        </div>

        <div class="flex items-center gap-0.5">
          {website && (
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
          )}
          {/* Real anchor so middle-click natively opens GitHub in a new tab. */}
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
        </div>
      </div>
    </article>
  );
}

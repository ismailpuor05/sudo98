import { Globe, Star } from 'lucide-preact';
import CopyCommandButton from '../CopyCommandButton';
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

export default function ProjectCard({
  project,
  topicLabels,
  iranLinkLabels,
  persianSupportLabels,
  highlighted = false,
}: Props) {
  const badge = pickPrimaryBadge(project, iranLinkLabels, persianSupportLabels);
  const install = project.primary_install;
  const stats = project.stats;
  const website = findProjectLink(project.links, 'website');

  return (
    <article
      class={`card flex min-w-0 flex-col gap-3 ${
        highlighted ? 'border-focus ring-2 ring-focus' : ''
      }`}
      data-project={project.slug}
    >
      <div class="flex min-w-0 flex-col gap-2">
        <div class="flex flex-wrap items-start justify-between gap-2">
          {/* Real anchor so middle-click opens the project page in a new tab. */}
          <a
            href={withBase(`p/${project.slug}`)}
            dir="auto"
            class="min-w-0 break-words text-lg font-bold text-fg transition-colors hover:underline"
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
        </div>
      </div>

      {install && (
        <div class="code-block min-w-0 overflow-hidden">
          <code class="min-w-0 flex-1 truncate text-fg" dir="ltr" title={install.command}>
            {install.command}
          </code>
          <CopyCommandButton command={install.command} manager={install.manager} />
        </div>
      )}

      <div class="mt-auto flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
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
              class="icon-btn"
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
            class="icon-btn"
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

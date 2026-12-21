import { ExternalLink, Star } from 'lucide-preact';
import CopyCommandButton from '../CopyCommandButton';
import GithubMark from '../icons/GithubMark';
import { withBase } from '../../lib/url';
import { formatNumber } from '../../lib/format';
import type { Project } from '../../lib/types';

interface Props {
  project: Project;
  topicLabels: Record<string, string>;
  iranLinkLabels: Record<string, string>;
  persianSupportLabels: Record<string, string>;
  highlighted?: boolean;
}

type PrimaryBadge = {
  text: string;
  help: boolean;
};

/**
 * Cards show at most one calm badge. Priority: needs support, then the
 * Iranian link, then Persian support. Unknown values never become badges.
 */
function pickPrimaryBadge(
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

  return (
    <article
      class={`card flex flex-col gap-3 ${
        highlighted ? 'border-focus ring-2 ring-focus' : ''
      }`}
      data-project={project.slug}
    >
      <div class="flex flex-col gap-2">
        <div class="flex flex-wrap items-start justify-between gap-2">
          {/* Real anchor so middle-click opens the project page in a new tab. */}
          <a
            href={withBase(`p/${project.slug}`)}
            dir="auto"
            class="min-w-0 text-lg font-bold text-fg transition-colors hover:underline"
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

        <p dir="auto" class="text-sm text-fg-muted">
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
        <div class="code-block">
          <code class="min-w-0 truncate text-fg" dir="ltr" title={install.command}>
            {install.command}
          </code>
          <CopyCommandButton command={install.command} manager={install.manager} />
        </div>
      )}

      <div class="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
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
          {project.homepage && (
            <a
              href={project.homepage}
              target="_blank"
              rel="noopener noreferrer"
              class="icon-btn"
              title="وب‌سایت پروژه"
              aria-label={`وب‌سایت ${project.name}`}
            >
              <ExternalLink size={15} strokeWidth={1.75} aria-hidden="true" />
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

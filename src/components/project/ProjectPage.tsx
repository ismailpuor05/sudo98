import { Star, User } from 'lucide-preact';
import InstallTabs from '../InstallTabs';
import VideoEmbed from '../VideoEmbed';
import ProjectAbout from './ProjectAbout';
import { useProjectAbout } from './useProjectAbout';
import { formatNumber } from '../../lib/format';
import type { ProjectAboutData, RepoOwner } from '../../lib/project-detail';
import type { Install, Project } from '../../lib/types';
import { withBase } from '../../lib/url';

export interface RelatedItem {
  slug: string;
  name: string;
  summary: string;
  stars: number | null;
}

interface Props {
  project: Project;
  installs: Install[];
  managerLabels: Record<string, string>;
  related: RelatedItem[];
  about: ProjectAboutData;
  owner: RepoOwner | null;
}

/**
 * Project detail body (LTR grid): main column on the left and the GitHub-style
 * About panel on the right at lg+; below lg the panel moves under the main
 * column. The panel open state is shared with ProjectHeader and persisted.
 */
export default function ProjectPage({
  project,
  installs,
  managerLabels,
  related,
  about,
  owner,
}: Props) {
  const [aboutOpen] = useProjectAbout();

  return (
    <div dir="ltr" class="flex min-w-0 flex-col gap-6">
      <div
        class={`grid min-w-0 gap-6 ${
          aboutOpen ? 'lg:grid-cols-[minmax(0,1fr)_16rem]' : ''
        }`}
      >
        <div class="flex min-w-0 flex-col gap-6">
          <section class="flex min-w-0 flex-col gap-2">
            <h1 dir="auto" class="min-w-0 text-xl font-light text-fg">
              {project.name}
            </h1>

            {owner && (
              <p class="flex flex-wrap items-center gap-1.5 text-xs text-fg-muted">
                <User
                  size={14}
                  strokeWidth={1.75}
                  class="shrink-0"
                  role="img"
                  aria-label="توسعه‌دهنده"
                  title="توسعه‌دهنده"
                />
                {owner.url ? (
                  <a
                    href={owner.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    dir="ltr"
                    class="font-mono text-xs text-fg transition-colors hover:underline"
                  >
                    {owner.name}
                  </a>
                ) : (
                  <span dir="ltr" class="font-mono text-xs text-fg">
                    {owner.name}
                  </span>
                )}
              </p>
            )}

            <p dir="auto" class="text-base text-fg-muted">
              {project.summary}
            </p>
          </section>

          {installs.length > 0 && (
            <section class="flex flex-col gap-2.5" aria-labelledby="install-heading">
              <h2 id="install-heading" class="text-base font-bold text-fg">
                نصب
              </h2>
              <InstallTabs installs={installs} managerLabels={managerLabels} />
            </section>
          )}

          {(project.long_description || project.videos.length > 0) && (
            <div class="flex flex-col gap-6">
              {project.long_description && (
                <section class="flex flex-col gap-2.5">
                  <h2 class="text-base font-bold text-fg">توضیحات</h2>
                  <div
                    class="prose"
                    dir="rtl"
                    dangerouslySetInnerHTML={{ __html: project.long_description.html }}
                  />
                </section>
              )}

              {project.videos.length > 0 && (
                <section class="flex flex-col gap-2.5">
                  <h2 class="text-base font-bold text-fg">ویدیوها</h2>
                  <div
                    class={`grid gap-4 ${
                      project.videos.length > 1 ? 'sm:grid-cols-2' : ''
                    }`}
                  >
                    {project.videos.map((video) => (
                      <VideoEmbed key={video.watch_url} video={video} projectName={project.name} />
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {related.length > 0 && (
            <section class="flex flex-col gap-2.5">
              <h2 class="text-base font-bold text-fg">پروژه‌های مرتبط</h2>
              <div class="grid gap-2 sm:grid-cols-2">
                {related.map((item) => (
                  <a
                    key={item.slug}
                    href={withBase(`p/${item.slug}`)}
                    class="flex min-w-0 flex-col gap-1.5 rounded-md border border-border bg-surface px-3 py-2 transition-colors hover:border-border-strong"
                  >
                    <span class="flex min-w-0 items-center justify-between gap-3">
                      <span dir="auto" class="min-w-0 truncate text-sm font-bold text-fg">
                        {item.name}
                      </span>
                      {item.stars !== null && (
                        <span
                          class="inline-flex shrink-0 items-center gap-1 text-xs text-fg-muted"
                          title="ستاره‌های گیت‌هاب"
                        >
                          <Star
                            size={13}
                            strokeWidth={1.75}
                            class="text-accent-text"
                            aria-hidden="true"
                          />
                          <span class="font-mono" dir="ltr">
                            {formatNumber(item.stars)}
                          </span>
                        </span>
                      )}
                    </span>
                    <span dir="auto" class="line-clamp-1 text-xs text-fg-muted">
                      {item.summary}
                    </span>
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>

        {aboutOpen && <ProjectAbout about={about} />}
      </div>
    </div>
  );
}

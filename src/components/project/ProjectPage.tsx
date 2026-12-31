import { useEffect } from 'preact/hooks';
import { User } from 'lucide-preact';
import GithubMark from '../icons/GithubMark';
import InstallTabs from '../InstallTabs';
import StarIcon from '../StarIcon';
import ProjectLinkIcon from '../ProjectLinkIcon';
import VideoEmbed from '../VideoEmbed';
import ProjectAbout from './ProjectAbout';
import { useProjectAbout } from './useProjectAbout';
import { formatNumber } from '../../lib/format';
import { recordRecentProject } from '../../lib/recent-projects';
import { isStoreLinkType, projectLinkLabels } from '../../lib/project-links';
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
  developerHref: string | null;
}

/**
 * Project detail body (LTR): main column plus one shared About panel. At lg+
 * it docks to the right edge at full viewport height below the header (open
 * state shared with ProjectHeader and persisted). Below lg its content appears
 * only in the rounded floating sheet opened from the header details button
 * (not persisted).
 */
export default function ProjectPage({
  project,
  installs,
  managerLabels,
  related,
  about,
  owner,
  developerHref,
}: Props) {
  const { open: aboutOpen, sheetOpen, setSheetOpen } = useProjectAbout();
  const storeLinks = project.links.filter((link) => isStoreLinkType(link.type));
  // Keep the author-row GitHub link only while no About panel is visible:
  // desktop uses the docked panel, mobile uses the floating sheet.
  const repoLinkClass = aboutOpen
    ? sheetOpen
      ? 'hidden'
      : 'inline-flex lg:hidden'
    : sheetOpen
      ? 'hidden lg:inline-flex'
      : 'inline-flex';

  useEffect(() => {
    recordRecentProject(project.slug);
  }, [project.slug]);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Escape') return;
      if (window.matchMedia('(min-width: 1024px)').matches) return;
      event.preventDefault();
      event.stopPropagation();
      setSheetOpen(false);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [sheetOpen, setSheetOpen]);

  return (
    <div dir="ltr" class="flex min-w-0 flex-1 flex-col lg:flex-row">
      <div class="min-w-0 flex-1">
        <div class="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 md:px-6 md:py-8">
          <section class="flex min-w-0 flex-col gap-2">
            <h1 dir="auto" class="min-w-0 text-xl font-light text-fg">
              {project.name}
            </h1>

            {owner && (
              <p class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-fg-muted">
                <span class="inline-flex min-w-0 items-center gap-1.5">
                  <User
                    size={14}
                    strokeWidth={1.75}
                    class="shrink-0"
                    role="img"
                    aria-label="توسعه‌دهنده"
                    title="توسعه‌دهنده"
                  />
                  {developerHref ? (
                    <a
                      href={developerHref}
                      dir="ltr"
                      class="font-mono text-xs text-fg transition-colors hover:text-fg hover:underline"
                    >
                      {owner.name}
                    </a>
                  ) : owner.url ? (
                    <a
                      href={owner.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      dir="ltr"
                      class="font-mono text-xs text-fg transition-colors hover:text-fg hover:underline"
                    >
                      {owner.name}
                    </a>
                  ) : (
                    <span dir="ltr" class="font-mono text-xs text-fg">
                      {owner.name}
                    </span>
                  )}
                </span>
                <a
                  href={project.repo}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-project-repo-link
                  class={`${repoLinkClass} shrink-0 items-center gap-1 rounded-sm text-xs text-fg-muted underline decoration-border-strong underline-offset-2 transition-colors hover:text-fg hover:decoration-fg`}
                >
                  <GithubMark size={14} class="shrink-0" />
                  <span dir="auto">{owner.url ? 'گیت‌هاب' : 'سورس کد'}</span>
                </a>
              </p>
            )}

            <p dir="auto" class="text-base text-fg-muted">
              {project.summary}
            </p>
          </section>

          {(installs.length > 0 || storeLinks.length > 0) && (
            <section class="flex flex-col gap-2.5" aria-labelledby="install-heading">
              <h2 id="install-heading" class="text-base font-bold text-fg">
                نصب
              </h2>
              {installs.length > 0 && (
                <InstallTabs installs={installs} managerLabels={managerLabels} />
              )}
              {storeLinks.length > 0 && (
                <div class="flex flex-wrap gap-2">
                  {storeLinks.map((link) => (
                    <a
                      key={link.type}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      class="btn-outline"
                    >
                      <ProjectLinkIcon type={link.type} size={15} />
                      <span dir="auto">{projectLinkLabels[link.type]}</span>
                    </a>
                  ))}
                </div>
              )}
            </section>
          )}

          {(project.long_description || project.videos.length > 0) && (
            <div class="flex flex-col gap-6">
              {project.long_description && (
                <section class="flex flex-col gap-2.5">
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
                    class="group flex min-w-0 flex-col gap-1.5 rounded-md border border-border bg-surface px-3 py-2 no-underline transition-colors hover:border-card-hover"
                  >
                    <span class="flex min-w-0 items-center justify-between gap-3">
                      <span
                        dir="auto"
                        class="min-w-0 truncate text-sm font-bold text-fg transition-colors group-hover:text-link-hover"
                      >
                        {item.name}
                      </span>
                      {item.stars !== null && (
                        <span
                          class="inline-flex shrink-0 items-center gap-1 text-xs text-fg-muted"
                          title="ستاره‌های گیت‌هاب"
                        >
                          <StarIcon stars={item.stars} size={13} />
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
      </div>

      {aboutOpen && <ProjectAbout about={about} variant="docked" />}

      {sheetOpen && (
        <>
          <div
            class="fixed inset-0 z-40 bg-transparent lg:hidden"
            aria-hidden="true"
            onClick={() => setSheetOpen(false)}
          />
          <ProjectAbout
            about={about}
            variant="sheet"
            onClose={() => setSheetOpen(false)}
          />
        </>
      )}
    </div>
  );
}

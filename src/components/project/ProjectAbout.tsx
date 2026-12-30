import {
  Code,
  ExternalLink,
  Scale,
  TriangleAlert,
  X,
} from 'lucide-preact';
import GithubMark from '../icons/GithubMark';
import ProjectBadges from '../ProjectBadges';
import ProjectLinkIcon from '../ProjectLinkIcon';
import StarIcon from '../StarIcon';
import { formatJalaliDate, formatNumber } from '../../lib/format';
import type { AboutChip, AboutLink, ProjectAboutData } from '../../lib/project-detail';

interface Props {
  about: ProjectAboutData;
  variant?: 'docked' | 'sheet';
  onClose?: () => void;
}

const chipClass =
  'inline-flex items-center rounded-sm border border-border bg-canvas px-2 py-0.5 text-xs text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg';
const staticChipClass =
  'inline-flex items-center rounded-sm border border-border bg-canvas px-2 py-0.5 text-xs text-fg-muted';

function Chip({ chip }: { chip: AboutChip }) {
  if (!chip.href) {
    return (
      <span dir="auto" class={staticChipClass}>
        {chip.label}
      </span>
    );
  }

  return (
    <a href={chip.href} dir="auto" class={chipClass}>
      {chip.label}
    </a>
  );
}

function ChipRow({ chips }: { chips: AboutChip[] }) {
  return (
    <div class="flex flex-wrap gap-1.5">
      {chips.map((chip) => (
        <Chip key={chip.id} chip={chip} />
      ))}
    </div>
  );
}

function AboutLinkIcon({ link }: { link: AboutLink }) {
  return (
    <li>
      <a
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex h-8 w-8 items-center justify-center rounded-md text-about-link transition-colors hover:bg-surface-hover"
        title={link.label}
        aria-label={link.label}
      >
        {link.type === 'github' ? (
          <GithubMark size={16} />
        ) : (
          <ProjectLinkIcon type={link.type} size={16} />
        )}
      </a>
    </li>
  );
}

/**
 * Shared About content: links, topic chips and verified facts. Unknown or
 * empty facts are omitted; the works-in-Iran warning only appears for "no".
 */
function AboutSections({
  about,
  showHeading,
}: {
  about: ProjectAboutData;
  showHeading: boolean;
}) {
  const hasLicense = about.license.trim().length > 0;
  const hasLanguage = about.language !== null;
  const releaseDate = formatJalaliDate(about.releasedAt);
  const hasFacts =
    hasLicense ||
    hasLanguage ||
    about.stars !== null ||
    about.latestVersion !== null ||
    releaseDate.length > 0 ||
    about.platforms.length > 0;
  const hasIranInfo =
    about.iranLink !== null ||
    about.worksInIranWarning !== null ||
    about.alternatives.length > 0;
  return (
    <>
      <section class="flex flex-col gap-3 py-4">
        {showHeading && <h2 class="text-base font-bold text-fg">درباره</h2>}

        {about.links.length > 0 && (
          <ul class="flex flex-wrap items-center gap-0.5" aria-label="پیوندهای پروژه">
            {about.links.map((link) => (
              <AboutLinkIcon key={link.type} link={link} />
            ))}
          </ul>
        )}

        {(about.badges.length > 0 || about.topics.length > 0) && (
          <div class="flex flex-col gap-1.5">
            <h3 class="text-xs text-fg-muted">تگ‌ها</h3>
            <ProjectBadges badges={about.badges} />
            {about.topics.length > 0 && <ChipRow chips={about.topics} />}
          </div>
        )}
      </section>

      {hasFacts && (
        <section class="border-t border-border py-4">
          <dl class="flex flex-col gap-3 text-sm">
            {hasLicense && (
              <div class="flex items-center justify-between gap-2">
                <dt class="inline-flex items-center gap-1.5 text-xs text-fg-muted">
                  <Scale size={14} strokeWidth={1.75} aria-hidden="true" />
                  مجوز
                </dt>
                <dd class="min-w-0 truncate font-mono text-xs text-fg" dir="ltr">
                  {about.licenseHref ? (
                    <a
                      href={about.licenseHref}
                      class="rounded-sm text-fg-muted underline decoration-border-strong underline-offset-2 transition-colors hover:text-fg hover:decoration-fg"
                    >
                      {about.license}
                    </a>
                  ) : (
                    about.license
                  )}
                </dd>
              </div>
            )}

            {hasLanguage && about.language && (
              <div class="flex items-center justify-between gap-2">
                <dt class="inline-flex items-center gap-1.5 text-xs text-fg-muted">
                  <Code size={14} strokeWidth={1.75} aria-hidden="true" />
                  زبان
                </dt>
                <dd class="min-w-0 truncate font-mono text-xs text-fg" dir="ltr">
                  {about.languageHref ? (
                    <a
                      href={about.languageHref}
                      class="rounded-sm text-fg-muted underline decoration-border-strong underline-offset-2 transition-colors hover:text-fg hover:decoration-fg"
                    >
                      {about.language}
                    </a>
                  ) : (
                    about.language
                  )}
                </dd>
              </div>
            )}

            {about.stars !== null && (
              <div class="flex items-center justify-between gap-2">
                <dt class="inline-flex items-center gap-1.5 text-xs text-fg-muted">
                  <StarIcon stars={about.stars} />
                  ستاره‌های گیت‌هاب
                </dt>
                <dd class="font-mono text-xs text-fg" dir="ltr">
                  {formatNumber(about.stars)}
                </dd>
              </div>
            )}

            {(about.latestVersion !== null || releaseDate.length > 0) && (
              <div class="flex items-start justify-between gap-2">
                <dt class="shrink-0 text-xs text-fg-muted">آخرین انتشار</dt>
                <dd class="flex min-w-0 flex-col items-end gap-0.5 text-end">
                  {about.latestVersion &&
                    (about.releaseHref ? (
                      <a
                        href={about.releaseHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        class="max-w-full truncate rounded-sm font-mono text-xs text-fg underline decoration-border-strong underline-offset-2 transition-colors hover:text-fg hover:decoration-fg"
                        dir="ltr"
                      >
                        {about.latestVersion}
                      </a>
                    ) : (
                      <span class="max-w-full truncate font-mono text-xs text-fg" dir="ltr">
                        {about.latestVersion}
                      </span>
                    ))}
                  {releaseDate.length > 0 && (
                    <span class="font-mono text-xs text-fg-muted" dir="ltr">
                      {releaseDate}
                    </span>
                  )}
                </dd>
              </div>
            )}

            {about.platforms.length > 0 && (
              <div class="flex items-start justify-between gap-2">
                <dt class="shrink-0 text-xs text-fg-muted">پلتفرم‌ها</dt>
                <dd
                  class="flex min-w-0 flex-wrap items-center justify-end gap-x-1.5 gap-y-0.5 text-xs"
                  dir="ltr"
                >
                  {about.platforms.map((platform, index) => (
                    <span key={platform.id} class="inline-flex items-center gap-1.5">
                      {index > 0 && (
                        <span aria-hidden="true" class="text-fg-muted">
                          ·
                        </span>
                      )}
                      {platform.href ? (
                        <a
                          href={platform.href}
                          class="text-fg-muted transition-colors hover:text-fg hover:underline"
                        >
                          {platform.label}
                        </a>
                      ) : (
                        <span class="text-fg-muted">{platform.label}</span>
                      )}
                    </span>
                  ))}
                </dd>
              </div>
            )}
          </dl>
        </section>
      )}

      {about.needsSupport && (
        <section class="flex flex-col gap-2 border-t border-border py-4">
          <span class="badge badge-help w-fit" dir="auto">
            نیاز به حمایت
          </span>
          {about.needsSupport.note && (
            <p class="text-xs text-fg-muted" dir="auto">
              {about.needsSupport.note}
            </p>
          )}
          {about.needsSupport.supportUrl && (
            <a
              href={about.needsSupport.supportUrl}
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex w-fit items-center gap-1 text-xs text-fg-muted transition-colors hover:text-fg"
            >
              <ExternalLink size={13} strokeWidth={1.75} aria-hidden="true" />
              <span dir="auto">حمایت از پروژه</span>
            </a>
          )}
        </section>
      )}

      {hasIranInfo && (
        <section class="flex flex-col gap-3 border-t border-border py-4">
          {about.iranLink && (
            <div class="flex flex-wrap gap-1.5">
              <Chip chip={about.iranLink} />
            </div>
          )}

          {about.worksInIranWarning && (
            <div
              role="note"
              class="flex items-start gap-2 border-s-2 border-warning ps-2 text-xs text-warning"
            >
              <TriangleAlert
                size={14}
                strokeWidth={1.75}
                class="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              {about.worksInIranWarning.href ? (
                <a
                  href={about.worksInIranWarning.href}
                  class="underline underline-offset-2 transition-colors hover:text-fg"
                  dir="auto"
                >
                  در ایران کار نمی‌کند.
                </a>
              ) : (
                <span dir="auto">در ایران کار نمی‌کند.</span>
              )}
            </div>
          )}

          {about.alternatives.length > 0 && (
            <div class="flex flex-col gap-1.5">
              <h3 class="text-xs text-fg-muted">جایگزین برای</h3>
              <ChipRow chips={about.alternatives} />
            </div>
          )}
        </section>
      )}
    </>
  );
}

/**
 * GitHub-style About panel reused in two variants: docked right rail at lg+
 * and the only below-lg presentation, a rounded floating sheet opened from the
 * header details button (no visible backdrop).
 */
export default function ProjectAbout({ about, variant = 'docked', onClose }: Props) {
  if (variant === 'sheet') {
    return (
      <div
        id="project-about-sheet"
        dir="ltr"
        role="dialog"
        aria-modal="true"
        aria-label="درباره"
        class="fixed inset-x-3 bottom-3 top-16 z-50 flex min-h-0 flex-col overflow-hidden rounded-lg border border-border-strong bg-surface shadow-panel sm:inset-x-auto sm:end-4 sm:w-96 lg:hidden"
      >
        <div class="flex shrink-0 items-center justify-between gap-2 border-b border-border px-5 py-3">
          <h2 class="text-base font-bold text-fg">درباره</h2>
          <button
            type="button"
            class="icon-btn h-7 w-7"
            title="بستن"
            aria-label="بستن"
            onClick={() => onClose?.()}
          >
            <X size={16} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
        <div class="flex min-h-0 flex-1 flex-col overflow-y-auto px-5">
          <AboutSections about={about} showHeading={false} />
        </div>
      </div>
    );
  }

  return (
    <aside
      id="project-about"
      aria-label="درباره"
      class="hidden min-w-0 flex-col border-border bg-about px-5 lg:sticky lg:top-12 lg:flex lg:h-[calc(100vh-3rem)] lg:w-64 lg:shrink-0 lg:self-start lg:overflow-y-auto lg:border-s"
    >
      <AboutSections about={about} showHeading />
    </aside>
  );
}

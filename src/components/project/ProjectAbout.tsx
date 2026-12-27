import {
  BookOpen,
  ExternalLink,
  Globe,
  HeartHandshake,
  Scale,
  Send,
  Star,
  TriangleAlert,
  X,
} from 'lucide-preact';
import { formatNumber } from '../../lib/format';
import type { AboutChip, AboutLink, ProjectAboutData } from '../../lib/project-detail';
import { withBase } from '../../lib/url';

interface Props {
  about: ProjectAboutData;
  variant?: 'docked' | 'inline' | 'sheet';
  onClose?: () => void;
}

const linkIcons = {
  website: Globe,
  docs: BookOpen,
  telegram: Send,
  donate: HeartHandshake,
} as const;

const chipClass =
  'inline-flex items-center rounded-sm border border-border bg-canvas px-2 py-0.5 text-xs text-fg-muted transition-colors hover:bg-surface-hover hover:text-link-hover';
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

function LinkRow({ link }: { link: AboutLink }) {
  const Icon = linkIcons[link.type];
  return (
    <li>
      <a
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        class="flex min-w-0 items-center gap-2 rounded-sm text-sm text-fg-muted transition-colors hover:text-link-hover"
      >
        <Icon size={15} strokeWidth={1.75} class="shrink-0" aria-hidden="true" />
        <span class="min-w-0 truncate" dir="auto">
          {link.label}
        </span>
        <ExternalLink size={12} strokeWidth={1.75} class="ms-auto shrink-0" aria-hidden="true" />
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
  const hasFacts =
    hasLicense ||
    about.stars !== null ||
    about.latestVersion !== null ||
    about.releasedAt !== null ||
    about.platforms.length > 0;
  const hasIranInfo =
    about.iranLink !== null ||
    about.worksInIranWarning !== null ||
    about.alternatives.length > 0;
  const releaseDate = about.releasedAt?.slice(0, 10) ?? null;

  return (
    <>
      <section class="flex flex-col gap-3 p-4">
        {showHeading && <h2 class="text-base font-bold text-fg">درباره</h2>}

        {about.links.length > 0 && (
          <ul class="flex flex-col gap-2">
            {about.links.map((link) => (
              <LinkRow key={link.type} link={link} />
            ))}
          </ul>
        )}

        {about.topics.length > 0 && (
          <div class="flex flex-col gap-1.5">
            <h3 class="text-xs text-fg-muted">تگ‌ها</h3>
            <ChipRow chips={about.topics} />
          </div>
        )}
      </section>

      {hasFacts && (
        <section class="border-t border-border p-4">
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
                      class="rounded-sm text-fg-muted underline decoration-border-strong underline-offset-2 transition-colors hover:text-link-hover hover:decoration-link-hover"
                    >
                      {about.license}
                    </a>
                  ) : (
                    about.license
                  )}
                </dd>
              </div>
            )}

            {about.stars !== null && (
              <div class="flex items-center justify-between gap-2">
                <dt class="inline-flex items-center gap-1.5 text-xs text-fg-muted">
                  <Star
                    size={14}
                    strokeWidth={1.75}
                    class="text-accent-text"
                    aria-hidden="true"
                  />
                  ستاره‌های گیت‌هاب
                </dt>
                <dd class="font-mono text-xs text-fg" dir="ltr">
                  {formatNumber(about.stars)}
                </dd>
              </div>
            )}

            {(about.latestVersion !== null || releaseDate !== null) && (
              <div class="flex items-start justify-between gap-2">
                <dt class="shrink-0 text-xs text-fg-muted">آخرین انتشار</dt>
                <dd class="flex min-w-0 flex-col items-end gap-0.5 text-end">
                  {about.latestVersion && (
                    <span class="max-w-full truncate font-mono text-xs text-fg" dir="ltr">
                      {about.latestVersion}
                    </span>
                  )}
                  {releaseDate && (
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
                          class="text-fg-muted transition-colors hover:text-link-hover hover:underline"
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
        <section class="flex flex-col gap-2 border-t border-border p-4">
          <a
            href={withBase('needs-support')}
            class="badge badge-help w-fit"
            dir="auto"
          >
            نیاز به حمایت
          </a>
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
              class="inline-flex w-fit items-center gap-1 text-xs text-fg-muted transition-colors hover:text-link-hover"
            >
              <ExternalLink size={13} strokeWidth={1.75} aria-hidden="true" />
              <span dir="auto">حمایت از پروژه</span>
            </a>
          )}
        </section>
      )}

      {hasIranInfo && (
        <section class="flex flex-col gap-3 border-t border-border p-4">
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
                  class="underline underline-offset-2 transition-colors hover:text-link-hover"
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
 * GitHub-style About panel reused in three variants: docked right rail at
 * lg+, inline mobile section before related projects, and a rounded floating
 * sheet opened from the mobile header details button (no visible backdrop).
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
        <div class="flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-3">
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
        <div class="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <AboutSections about={about} showHeading={false} />
        </div>
      </div>
    );
  }

  if (variant === 'inline') {
    return (
      <aside
        id="project-about-inline"
        aria-label="درباره"
        class="flex min-w-0 flex-col border-t border-border bg-sidebar"
      >
        <AboutSections about={about} showHeading />
      </aside>
    );
  }

  return (
    <aside
      id="project-about"
      aria-label="درباره"
      class="hidden min-w-0 flex-col border-border bg-sidebar lg:sticky lg:top-12 lg:flex lg:h-[calc(100vh-3rem)] lg:w-64 lg:shrink-0 lg:self-start lg:overflow-y-auto lg:border-s"
    >
      <AboutSections about={about} showHeading />
    </aside>
  );
}

import { useMemo, useState } from 'preact/hooks';
import {
  AppWindow,
  ChevronDown,
  Code,
  Gamepad2,
  Globe,
  GraduationCap,
  Languages,
  Laptop,
  LayoutGrid,
  Library,
  Search,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-preact';
import { siAndroid, siApple, siLinux, type SimpleIcon } from 'simple-icons';
import FacetCardRow, { type FacetCard } from './FacetCardRow';
import { buildTagsDirectory } from '../../lib/tags-directory';
import { buildTagHref } from '../../lib/url-state';
import { formatNumber } from '../../lib/format';
import type { Taxonomy } from '../../lib/types';

interface Props {
  taxonomy: Taxonomy;
  counts: Record<string, Record<string, number>>;
  projectNames: Record<string, string[]>;
  totalProjects: number;
}

interface ToneClasses {
  box: string;
  text: string;
  tone: string;
}

const categoryIcons: Record<string, typeof Code> = {
  gui: AppWindow,
  'dev-tools': Code,
  terminal: Terminal,
  libraries: Library,
  farsi: Languages,
  'network-security': ShieldCheck,
  apps: LayoutGrid,
  games: Gamepad2,
  'learning-data': GraduationCap,
};

// Full class strings keep Tailwind's scanner happy; colors live in global.css.
const categoryTones: Record<string, ToneClasses> = {
  gui: {
    box: 'bg-tone-apps-soft text-tone-apps',
    text: 'text-tone-apps',
    tone: 'var(--tone-apps)',
  },
  'dev-tools': {
    box: 'bg-tone-dev-tools-soft text-tone-dev-tools',
    text: 'text-tone-dev-tools',
    tone: 'var(--tone-dev-tools)',
  },
  terminal: {
    box: 'bg-tone-terminal-soft text-tone-terminal',
    text: 'text-tone-terminal',
    tone: 'var(--tone-terminal)',
  },
  libraries: {
    box: 'bg-tone-libraries-soft text-tone-libraries',
    text: 'text-tone-libraries',
    tone: 'var(--tone-libraries)',
  },
  farsi: {
    box: 'bg-tone-farsi-soft text-tone-farsi',
    text: 'text-tone-farsi',
    tone: 'var(--tone-farsi)',
  },
  'network-security': {
    box: 'bg-tone-network-security-soft text-tone-network-security',
    text: 'text-tone-network-security',
    tone: 'var(--tone-network-security)',
  },
  apps: {
    box: 'bg-tone-apps-soft text-tone-apps',
    text: 'text-tone-apps',
    tone: 'var(--tone-apps)',
  },
  games: {
    box: 'bg-tone-games-soft text-tone-games',
    text: 'text-tone-games',
    tone: 'var(--tone-games)',
  },
  'learning-data': {
    box: 'bg-tone-learning-data-soft text-tone-learning-data',
    text: 'text-tone-learning-data',
    tone: 'var(--tone-learning-data)',
  },
};

// Each platform gets a distinct calm tone; no shared coral.
const platformTones: Record<string, ToneClasses> = {
  windows: {
    box: 'bg-tone-dev-tools-soft text-tone-dev-tools',
    text: 'text-tone-dev-tools',
    tone: 'var(--tone-dev-tools)',
  },
  linux: {
    box: 'bg-tone-games-soft text-tone-games',
    text: 'text-tone-games',
    tone: 'var(--tone-games)',
  },
  macos: {
    box: 'bg-tone-learning-data-soft text-tone-learning-data',
    text: 'text-tone-learning-data',
    tone: 'var(--tone-learning-data)',
  },
  android: {
    box: 'bg-tone-apps-soft text-tone-apps',
    text: 'text-tone-apps',
    tone: 'var(--tone-apps)',
  },
  ios: {
    box: 'bg-tone-farsi-soft text-tone-farsi',
    text: 'text-tone-farsi',
    tone: 'var(--tone-farsi)',
  },
  web: {
    box: 'bg-tone-terminal-soft text-tone-terminal',
    text: 'text-tone-terminal',
    tone: 'var(--tone-terminal)',
  },
};

const fallbackTone: ToneClasses = {
  box: 'bg-accent-soft text-accent-text',
  text: 'text-accent-text',
  tone: 'var(--accent)',
};

function isLatinLabel(text: string): boolean {
  return /^[\x20-\x7E]+$/.test(text);
}

function BrandGlyph({ icon, size }: { icon: SimpleIcon; size: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
      class="shrink-0"
    >
      <path d={icon.path} />
    </svg>
  );
}

function PlatformGlyph({ id, size }: { id: string; size: number }) {
  if (id === 'linux') return <BrandGlyph icon={siLinux} size={size} />;
  if (id === 'macos' || id === 'ios') return <BrandGlyph icon={siApple} size={size} />;
  if (id === 'android') return <BrandGlyph icon={siAndroid} size={size} />;
  const Icon = id === 'windows' ? Laptop : Globe;
  return <Icon size={size} strokeWidth={1.75} aria-hidden="true" />;
}

/**
 * Client island for /tags: search plus two horizontal card rows («کاربرد» and
 * «سیستم») and a collapsed «بیشتر» section of compact filter chips. Every item
 * links to the home explorer with its matching facet param.
 */
export default function TagsBrowser({
  taxonomy,
  counts,
  projectNames,
  totalProjects,
}: Props) {
  const [query, setQuery] = useState('');
  const [moreOpen, setMoreOpen] = useState(false);
  const hasQuery = query.trim().length > 0;

  const directory = useMemo(
    () => buildTagsDirectory(taxonomy, counts, query, projectNames),
    [taxonomy, counts, query, projectNames],
  );

  const categoryCards: FacetCard[] = directory.categories.map((item) => {
    const Icon = categoryIcons[item.id] ?? Code;
    const tone = categoryTones[item.id] ?? fallbackTone;
    return {
      id: item.id,
      label: item.label,
      count: item.count,
      projects: item.projects,
      href: buildTagHref(item.param, item.id),
      toneClass: tone.box,
      toneTextClass: tone.text,
      tone: tone.tone,
      icon: (size) => <Icon size={size} strokeWidth={1.75} aria-hidden="true" />,
    };
  });

  const platformCards: FacetCard[] = directory.platforms.map((item) => {
    const tone = platformTones[item.id] ?? fallbackTone;
    return {
      id: item.id,
      label: item.label,
      count: item.count,
      projects: item.projects,
      href: buildTagHref(item.param, item.id),
      toneClass: tone.box,
      toneTextClass: tone.text,
      tone: tone.tone,
      icon: (size) => <PlatformGlyph id={item.id} size={size} />,
    };
  });

  const hasResults =
    categoryCards.length > 0 || platformCards.length > 0 || directory.more.length > 0;

  return (
    <div dir="ltr" class="flex flex-col gap-5">
      <div class="relative flex max-w-md items-center">
        <span class="pointer-events-none absolute start-3 flex items-center text-fg-muted">
          <Search size={15} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <input
          type="search"
          dir="auto"
          class="input h-9 ps-9 pe-9"
          placeholder="جست‌وجوی دسته‌ها..."
          aria-label="جست‌وجوی دسته‌ها"
          value={query}
          onInput={(event) => setQuery((event.target as HTMLInputElement).value)}
        />
        {query && (
          <button
            type="button"
            class="icon-btn absolute end-1.5 h-7 w-7"
            title="پاک کردن جست‌وجو"
            aria-label="پاک کردن جست‌وجو"
            onClick={() => setQuery('')}
          >
            <X size={14} strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
      </div>

      {!hasResults ? (
        <p class="py-8 text-center text-sm text-fg-muted" dir="auto">
          دسته‌ای با این عبارت پیدا نشد.
        </p>
      ) : (
        <>
          <div class="flex items-center justify-between gap-2 border-b border-border pb-2 text-xs text-fg-muted">
            <span dir="auto">
              {hasQuery ? 'نتیجه جست‌وجو' : 'دسته‌ها، سیستم‌ها و برچسب‌ها'}
            </span>
            <span dir="auto">از {formatNumber(totalProjects)} پروژه</span>
          </div>

          <div class="flex flex-col gap-5">
            {categoryCards.length > 0 && <FacetCardRow title="کاربرد" cards={categoryCards} />}
            {platformCards.length > 0 && <FacetCardRow title="سیستم" cards={platformCards} />}

            {directory.more.length > 0 && (
            <details
              class="group border-t border-border pt-3"
              open={hasQuery || moreOpen}
              onToggle={(event) => {
                if (!hasQuery) setMoreOpen((event.currentTarget as HTMLDetailsElement).open);
              }}
            >
              <summary class="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-md py-1 text-sm font-bold text-fg hover:text-accent-text">
                <ChevronDown
                  size={16}
                  strokeWidth={1.75}
                  aria-hidden="true"
                  class="transition-transform group-open:rotate-180"
                />
                <span dir="auto">بیشتر</span>
                <span class="text-xs font-normal text-fg-muted" dir="auto">
                  تگ‌ها، پکیج‌منیجرها و مجوزها
                </span>
              </summary>

              <div class="flex flex-col gap-4 pb-1 pt-3">
                {directory.more.map((group) => (
                  <section key={group.id} class="flex flex-col gap-2" aria-label={group.label}>
                    <h2 class="text-xs font-bold text-fg-muted" dir="auto">
                      {group.label}
                    </h2>
                    <div class="flex flex-wrap gap-1.5">
                      {group.chips.map((chip) => {
                        const latin = isLatinLabel(chip.label);
                        return (
                          <a
                            key={chip.id}
                            href={buildTagHref(group.param, chip.id)}
                            title={chip.label}
                            class="inline-flex max-w-full items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-fg transition-colors hover:border-border-strong hover:bg-surface-2"
                          >
                            <span
                              class={`truncate ${latin ? 'font-mono' : ''}`}
                              dir={latin ? 'ltr' : 'auto'}
                            >
                              {chip.label}
                            </span>
                            <span class="shrink-0 font-mono text-fg-muted" dir="ltr">
                              {formatNumber(chip.count)}
                            </span>
                          </a>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            </details>
            )}
          </div>
        </>
      )}
    </div>
  );
}

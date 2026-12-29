import { useMemo, useState } from 'preact/hooks';
import {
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
  totalProjects: number;
}

const categoryIcons: Record<string, typeof Code> = {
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
const categoryTones: Record<string, string> = {
  'dev-tools': 'bg-tone-dev-tools-soft text-tone-dev-tools',
  terminal: 'bg-tone-terminal-soft text-tone-terminal',
  libraries: 'bg-tone-libraries-soft text-tone-libraries',
  farsi: 'bg-tone-farsi-soft text-tone-farsi',
  'network-security': 'bg-tone-network-security-soft text-tone-network-security',
  apps: 'bg-tone-apps-soft text-tone-apps',
  games: 'bg-tone-games-soft text-tone-games',
  'learning-data': 'bg-tone-learning-data-soft text-tone-learning-data',
};

const platformTone = 'bg-accent-soft text-accent-text';

function isLatinLabel(text: string): boolean {
  return /^[\x20-\x7E]+$/.test(text);
}

function BrandGlyph({ icon }: { icon: SimpleIcon }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={18}
      height={18}
      fill="currentColor"
      aria-hidden="true"
      class="shrink-0"
    >
      <path d={icon.path} />
    </svg>
  );
}

function PlatformGlyph({ id }: { id: string }) {
  if (id === 'linux') return <BrandGlyph icon={siLinux} />;
  if (id === 'macos' || id === 'ios') return <BrandGlyph icon={siApple} />;
  if (id === 'android') return <BrandGlyph icon={siAndroid} />;
  const Icon = id === 'windows' ? Laptop : Globe;
  return <Icon size={18} strokeWidth={1.75} aria-hidden="true" />;
}

/**
 * Client island for /tags: search plus two horizontal card rows («کاربرد» and
 * «سیستم») and a collapsed «بیشتر» section of compact filter chips. Every item
 * links to the home explorer with its matching facet param.
 */
export default function TagsBrowser({ taxonomy, counts, totalProjects }: Props) {
  const [query, setQuery] = useState('');
  const [moreOpen, setMoreOpen] = useState(false);
  const hasQuery = query.trim().length > 0;

  const directory = useMemo(
    () => buildTagsDirectory(taxonomy, counts, query),
    [taxonomy, counts, query],
  );

  const categoryCards: FacetCard[] = directory.categories.map((item) => {
    const Icon = categoryIcons[item.id] ?? Code;
    return {
      id: item.id,
      label: item.label,
      count: item.count,
      href: buildTagHref(item.param, item.id),
      toneClass: categoryTones[item.id] ?? 'bg-accent-soft text-accent-text',
      icon: <Icon size={18} strokeWidth={1.75} aria-hidden="true" />,
    };
  });

  const platformCards: FacetCard[] = directory.platforms.map((item) => ({
    id: item.id,
    label: item.label,
    count: item.count,
    href: buildTagHref(item.param, item.id),
    toneClass: platformTone,
    icon: <PlatformGlyph id={item.id} />,
  }));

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

      <div class="flex items-center justify-between gap-2 border-b border-border pb-2 text-xs text-fg-muted">
        <span dir="auto">
          {hasQuery ? 'نتیجه جست‌وجو' : 'دسته‌ها، سیستم‌ها و برچسب‌ها'}
        </span>
        <span dir="auto">از {formatNumber(totalProjects)} پروژه</span>
      </div>

      {!hasResults ? (
        <p class="border-y border-border py-8 text-center text-sm text-fg-muted" dir="auto">
          دسته‌ای با این عبارت پیدا نشد.
        </p>
      ) : (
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
      )}
    </div>
  );
}

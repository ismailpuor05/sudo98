import type { ComponentChildren } from 'preact';
import { useMemo, useState } from 'preact/hooks';
import {
  AppWindow,
  Code,
  GraduationCap,
  Languages,
  LayoutGrid,
  Package,
  Scale,
  Search,
  ShieldCheck,
  Tag,
  X,
} from 'lucide-preact';
import { formatNumber } from '../../lib/format';
import {
  buildTagsDirectory,
  type DirectoryEntry,
  type DirectorySectionId,
} from '../../lib/tags-directory';
import { buildTagHref } from '../../lib/url-state';
import type { Taxonomy } from '../../lib/types';
import {
  badgeToneClasses,
  ProjectBadgeIcon,
  type BadgeIconKey,
} from '../ProjectBadgeIcon';

interface Props {
  taxonomy: Taxonomy;
  counts: Record<string, Record<string, number>>;
  totalProjects: number;
}

interface EntryVisual {
  box: string;
  icon: (size: number) => ComponentChildren;
}

const neutralBox = 'bg-surface-2 text-fg-muted';

function lucideVisual(Icon: typeof Tag, box: string): EntryVisual {
  return {
    box,
    icon: (size) => <Icon size={size} strokeWidth={1.75} aria-hidden="true" />,
  };
}

function badgeVisual(id: BadgeIconKey, box?: string): EntryVisual {
  const tone =
    box ?? badgeToneClasses[id as keyof typeof badgeToneClasses] ?? neutralBox;
  return {
    box: tone,
    icon: (size) => <ProjectBadgeIcon id={id} size={size} />,
  };
}

function entryVisual(sectionId: DirectorySectionId, entryId: string): EntryVisual {
  switch (sectionId) {
    case 'usage':
      switch (entryId) {
        case 'gui':
          return lucideVisual(AppWindow, 'bg-tone-apps-soft text-tone-apps');
        case 'dev-tools':
          return lucideVisual(Code, 'bg-tone-dev-tools-soft text-tone-dev-tools');
        case 'terminal':
          return badgeVisual('terminal');
        case 'libraries':
          return badgeVisual('library');
        case 'farsi':
          return lucideVisual(Languages, 'bg-tone-farsi-soft text-tone-farsi');
        case 'network-security':
          return lucideVisual(ShieldCheck, 'bg-tone-network-security-soft text-tone-network-security');
        case 'apps':
          return lucideVisual(LayoutGrid, 'bg-tone-apps-soft text-tone-apps');
        case 'games':
          return badgeVisual('game');
        case 'learning-data':
          return lucideVisual(GraduationCap, 'bg-tone-learning-data-soft text-tone-learning-data');
        default:
          return lucideVisual(Tag, neutralBox);
      }
    case 'system':
      if (entryId === 'ios') {
        return badgeVisual('ios', 'bg-tone-farsi-soft text-tone-farsi');
      }
      return badgeVisual(entryId as BadgeIconKey);
    case 'apps-extensions':
      return badgeVisual(entryId as BadgeIconKey);
    case 'topics':
      if (entryId === 'cli') return badgeVisual('terminal');
      return lucideVisual(Tag, neutralBox);
    case 'package-managers':
      return lucideVisual(Package, neutralBox);
    case 'licenses':
      return lucideVisual(Scale, neutralBox);
  }
}

function isLatinLabel(text: string): boolean {
  return /^[\x20-\x7E]+$/.test(text);
}

/**
 * Client island for /tags: search over every section plus a compact responsive
 * directory. Every entry links to the home explorer with its matching facet
 * param. Topics are split into fixed presentation groups with empty groups hidden.
 */
export default function TagsBrowser({ taxonomy, counts, totalProjects }: Props) {
  const [query, setQuery] = useState('');
  const hasQuery = query.trim().length > 0;

  const directory = useMemo(
    () => buildTagsDirectory(taxonomy, counts, query),
    [taxonomy, counts, query],
  );

  const hasResults = directory.sections.length > 0;

  return (
    <div dir="ltr" class="flex min-w-0 flex-col gap-5">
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

          <div class="flex min-w-0 flex-col gap-6">
            {directory.sections.map((section) => {
              const headingId = `tags-section-${section.id}`;
              const renderEntries = (entries: DirectoryEntry[]) => (
                <div class="grid min-w-0 grid-cols-2 gap-1 lg:grid-cols-4">
                  {entries.map((entry) => {
                    const visual = entryVisual(section.id, entry.id);
                    const latin = isLatinLabel(entry.label);
                    return (
                      <a
                        key={`${entry.param}:${entry.id}`}
                        href={buildTagHref(entry.param, entry.id)}
                        title={entry.label}
                        class="flex min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-start transition-colors hover:bg-surface-hover"
                      >
                        <span
                          aria-hidden="true"
                          class={`flex h-6 w-6 shrink-0 items-center justify-center rounded-sm ${visual.box}`}
                        >
                          {visual.icon(14)}
                        </span>
                        <span
                          dir="ltr"
                          title={entry.label}
                          class="min-w-0 flex-1 truncate text-start text-sm text-fg"
                        >
                          <bdi
                            dir={latin ? 'ltr' : 'auto'}
                            class={latin ? 'font-mono' : ''}
                          >
                            {entry.label}
                          </bdi>
                        </span>
                        <span
                          class="shrink-0 font-mono text-xs text-fg-muted"
                          dir="ltr"
                        >
                          {formatNumber(entry.count)}
                        </span>
                      </a>
                    );
                  })}
                </div>
              );

              return (
                <section
                  key={section.id}
                  class="flex min-w-0 flex-col gap-2"
                  aria-labelledby={headingId}
                >
                  <h2 id={headingId} class="text-start text-sm font-bold text-fg-muted">
                    <span dir="auto">{section.label}</span>
                  </h2>

                  {section.id === 'topics' ? (
                    <div class="flex min-w-0 flex-col gap-4">
                      {section.groups.map((group) => {
                        const groupHeadingId = `tags-topic-group-${group.id}`;
                        return (
                          <section
                            key={group.id}
                            class="flex min-w-0 flex-col gap-2"
                            aria-labelledby={groupHeadingId}
                          >
                            <h3
                              id={groupHeadingId}
                              class="text-start text-xs font-normal text-fg-muted"
                            >
                              <span dir="auto">{group.label}</span>
                            </h3>
                            {renderEntries(group.entries)}
                          </section>
                        );
                      })}
                    </div>
                  ) : (
                    renderEntries(section.entries)
                  )}
                </section>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

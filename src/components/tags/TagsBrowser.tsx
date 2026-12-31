import { useEffect, useMemo, useState } from 'preact/hooks';
import { ChevronDown, ChevronRight, Search, X } from 'lucide-preact';
import { formatNumber } from '../../lib/format';
import {
  addRecentTag,
  isRecordableRecentTag,
  loadRecentTags,
  saveRecentTags,
} from '../../lib/recent-tags';
import {
  notifySidebarCollectionsChanged,
  touchRecentOrder,
} from '../../lib/sidebar-collections';
import {
  buildTagsDirectory,
  directorySectionEntryCount,
  type DirectoryEntry,
  type DirectorySectionId,
  type TagsDirectoryScope,
} from '../../lib/tags-directory';
import {
  DEFAULT_OPEN_TAG_SECTIONS,
  loadOpenTagSections,
  resolveOpenTagSections,
  saveOpenTagSections,
} from '../../lib/tags-prefs';
import { buildTagHref } from '../../lib/url-state';
import { tagVisualKey } from '../../lib/tag-presentation';
import type { Taxonomy } from '../../lib/types';
import { TagVisual } from '../TagVisual';

interface Props {
  taxonomy: Taxonomy;
  counts: Record<string, Record<string, number>>;
  totalProjects: number;
}

function isLatinLabel(text: string): boolean {
  return /^[\x20-\x7E]+$/.test(text);
}

function scopeChipClass(selected: boolean): string {
  return `inline-flex min-h-8 min-w-0 max-w-full items-center rounded-full border px-3 py-1 text-xs transition-colors ${
    selected
      ? 'border-border-strong bg-surface-hover text-fg'
      : 'border-border bg-canvas text-fg-muted hover:border-border-strong hover:bg-surface-hover hover:text-fg'
  }`;
}

/**
 * Client island for /tags: scoped search over every section plus a compact
 * responsive directory. Every entry links to the home explorer with its
 * matching facet param and records itself in sidebar Recents so it can be
 * pinned from there. Sections are collapsible with saved open state; topic
 * section is split into fixed presentation groups with empty groups hidden.
 */
export default function TagsBrowser({ taxonomy, counts, totalProjects }: Props) {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<TagsDirectoryScope>('all');
  const [savedOpen, setSavedOpen] = useState<DirectorySectionId[]>([
    ...DEFAULT_OPEN_TAG_SECTIONS,
  ]);
  const [expanded, setExpanded] = useState<Set<DirectorySectionId>>(
    () => new Set(DEFAULT_OPEN_TAG_SECTIONS),
  );
  const hasQuery = query.trim().length > 0;

  // Unfiltered directory powers stable scope chips; the current scope filters
  // both visible sections and the search target.
  const fullDirectory = useMemo(
    () => buildTagsDirectory(taxonomy, counts),
    [taxonomy, counts],
  );
  const directory = useMemo(
    () => buildTagsDirectory(taxonomy, counts, query, scope),
    [taxonomy, counts, query, scope],
  );

  useEffect(() => {
    const stored = loadOpenTagSections();
    setSavedOpen(stored);
    setExpanded(new Set(stored));
  }, []);

  // While searching or scoped, force matching/section rows open without
  // touching the saved preference. Clearing restores the saved state.
  useEffect(() => {
    setExpanded(
      new Set(resolveOpenTagSections(directory.sections, savedOpen, { hasQuery, scope })),
    );
  }, [directory.sections, savedOpen, hasQuery, scope]);

  const toggleSection = (sectionId: DirectorySectionId) => {
    if (hasQuery || scope !== 'all') {
      setExpanded((previous) => {
        const next = new Set(previous);
        if (next.has(sectionId)) next.delete(sectionId);
        else next.add(sectionId);
        return next;
      });
      return;
    }

    const next = savedOpen.includes(sectionId)
      ? savedOpen.filter((id) => id !== sectionId)
      : [...savedOpen, sectionId];
    setSavedOpen(next);
    setExpanded(new Set(next));
    saveOpenTagSections(next);
  };

  const recordRecent = (groupId: string, nodeId: string) => {
    const tag = { groupId, nodeId };
    if (!isRecordableRecentTag(tag)) return;

    const nextRecent = addRecentTag(loadRecentTags(), tag);
    saveRecentTags(nextRecent);
    touchRecentOrder({ kind: 'tag', groupId, nodeId });
    notifySidebarCollectionsChanged();
  };

  const hasResults = directory.sections.length > 0;

  return (
    <div
      dir="ltr"
      class="tags-browser flex min-w-0 flex-col gap-3 lg:gap-5"
    >
      <div class="flex min-w-0 flex-col gap-2">
        <div class="flex max-w-md items-center gap-2">
          <div class="relative flex min-w-0 flex-1 items-center">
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
        </div>

        <div
          class="flex min-w-0 flex-wrap items-center gap-1.5"
          role="group"
          aria-label="محدوده نمایش"
        >
          <button
            type="button"
            dir="auto"
            class={scopeChipClass(scope === 'all')}
            aria-pressed={scope === 'all'}
            onClick={() => setScope('all')}
          >
            همه
          </button>
          {fullDirectory.sections.map((section) => (
            <button
              key={section.id}
              type="button"
              dir="auto"
              class={scopeChipClass(scope === section.id)}
              aria-pressed={scope === section.id}
              onClick={() => setScope(section.id)}
            >
              {section.label}
            </button>
          ))}
        </div>
      </div>

      {!hasResults ? (
        <p class="py-8 text-center text-sm text-fg-muted" dir="auto">
          دسته‌ای با این عبارت پیدا نشد.
        </p>
      ) : (
        <>
          <div class="flex items-center justify-between gap-2 border-b border-border pb-1.5 text-xs text-fg-muted lg:pb-2">
            <span dir="auto">
              {hasQuery ? 'نتیجه جست‌وجو' : 'دسته‌ها، سیستم‌ها و برچسب‌ها'}
            </span>
            <span dir="auto">از {formatNumber(totalProjects)} پروژه</span>
          </div>

          <div class="flex min-w-0 flex-col gap-3 lg:gap-5">
            {directory.sections.map((section) => {
              const headingId = `tags-section-${section.id}`;
              const bodyId = `tags-section-body-${section.id}`;
              const isOpen = expanded.has(section.id);
              const entryCount = directorySectionEntryCount(section);
              const renderEntries = (
                entries: DirectoryEntry[],
                id?: string,
                open = true,
              ) => (
                <div
                  id={id}
                  class={
                    open
                      ? 'grid min-w-0 grid-cols-2 gap-0.5 lg:grid-cols-4 lg:gap-1'
                      : 'hidden'
                  }
                >
                  {entries.map((entry) => {
                    const latin = isLatinLabel(entry.label);
                    const genericIcon =
                      entry.groupId === 'package-managers' ||
                      entry.groupId === 'license' ||
                      entry.groupId === 'language' ||
                      entry.groupId === 'developer' ||
                      (entry.groupId === 'tags' &&
                        tagVisualKey(entry.groupId, entry.id) === 'lucide:tag');
                    return (
                      <div
                        key={`${entry.param}:${entry.id}`}
                        class="relative flex min-w-0 items-center rounded-md transition-colors hover:bg-surface-hover"
                      >
                        <a
                          href={buildTagHref(entry.param, entry.id)}
                          title={entry.label}
                          class="flex min-h-10 min-w-0 flex-1 items-center gap-1.5 px-1.5 py-1.5 text-start lg:min-h-0 lg:gap-2 lg:px-2"
                          onClick={() => recordRecent(entry.groupId, entry.id)}
                        >
                          <TagVisual
                            groupId={entry.groupId}
                            nodeId={entry.id}
                            mobileHidden={genericIcon}
                          />
                          <span
                            dir="ltr"
                            title={entry.label}
                            class="tags-entry-label min-w-0 flex-1 text-start text-xs text-fg lg:text-sm"
                          >
                            <bdi
                              dir={latin ? 'ltr' : 'auto'}
                              class={latin ? 'font-mono' : ''}
                            >
                              {entry.label}
                            </bdi>
                          </span>
                          <span
                            class="tags-entry-count shrink-0 font-mono text-xs text-fg-muted"
                            dir="ltr"
                          >
                            {formatNumber(entry.count)}
                          </span>
                        </a>
                      </div>
                    );
                  })}
                </div>
              );

              return (
                <section
                  key={section.id}
                  class="flex min-w-0 flex-col gap-1.5 border-t border-border pt-3 first:border-t-0 first:pt-0 lg:gap-2 lg:pt-5"
                  aria-labelledby={headingId}
                >
                  <h2 id={headingId} class="text-start text-base font-bold text-fg">
                    <button
                      type="button"
                      class="flex min-h-8 w-full min-w-0 items-center justify-between gap-2 rounded-md py-0.5 text-start"
                      aria-expanded={isOpen}
                      aria-controls={bodyId}
                      onClick={() => toggleSection(section.id)}
                    >
                      <span class="flex min-w-0 items-center gap-1.5">
                        {isOpen ? (
                          <ChevronDown
                            size={16}
                            strokeWidth={1.75}
                            class="shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <ChevronRight
                            size={16}
                            strokeWidth={1.75}
                            class="shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <span dir="auto">{section.label}</span>
                      </span>
                      <span
                        class="shrink-0 font-mono text-xs font-normal text-fg-muted"
                        dir="ltr"
                      >
                        {formatNumber(entryCount)}
                      </span>
                    </button>
                  </h2>

                  {section.id === 'topics' ? (
                    <div
                      id={bodyId}
                      class={
                        isOpen
                          ? 'ms-2 flex min-w-0 flex-col gap-2.5 border-s border-border ps-2 lg:gap-4 lg:ps-3'
                          : 'hidden'
                      }
                    >
                      {section.groups.map((group) => {
                        const groupHeadingId = `tags-topic-group-${group.id}`;
                        return (
                          <section
                            key={group.id}
                            class="flex min-w-0 flex-col gap-1.5 lg:gap-2"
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
                    renderEntries(section.entries, bodyId, isOpen)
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

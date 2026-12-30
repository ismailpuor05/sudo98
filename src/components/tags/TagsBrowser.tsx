import { useEffect, useMemo, useState } from 'preact/hooks';
import { Pin, PinOff, Search, X } from 'lucide-preact';
import { formatNumber } from '../../lib/format';
import { loadPinnedTags, savePinnedTags, togglePinnedTag } from '../../lib/pinned-tags';
import {
  addRecentTag,
  loadRecentTags,
  saveRecentTags,
  type RecentTag,
} from '../../lib/recent-tags';
import {
  notifySidebarCollectionsChanged,
  SIDEBAR_COLLECTIONS_EVENT,
  touchRecentOrder,
} from '../../lib/sidebar-collections';
import {
  buildTagsDirectory,
  type DirectoryEntry,
} from '../../lib/tags-directory';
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

function tagKey(groupId: string, nodeId: string): string {
  return `${groupId}:${nodeId}`;
}

/**
 * Client island for /tags: search over every section plus a compact responsive
 * directory. Every entry links to the home explorer with its matching facet
 * param and can be pinned to the shared sidebar storage. Topics are split into
 * fixed presentation groups with empty groups hidden.
 */
export default function TagsBrowser({ taxonomy, counts, totalProjects }: Props) {
  const [query, setQuery] = useState('');
  const [pinnedTags, setPinnedTags] = useState<RecentTag[]>([]);
  const [pinManage, setPinManage] = useState(false);
  const hasQuery = query.trim().length > 0;

  useEffect(() => {
    const reload = () => setPinnedTags(loadPinnedTags());
    reload();

    const onCollections = () => reload();
    const onStorage = () => reload();
    window.addEventListener(SIDEBAR_COLLECTIONS_EVENT, onCollections);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(SIDEBAR_COLLECTIONS_EVENT, onCollections);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const directory = useMemo(
    () => buildTagsDirectory(taxonomy, counts, query),
    [taxonomy, counts, query],
  );

  const pinnedKeys = useMemo(
    () => new Set(pinnedTags.map((tag) => tagKey(tag.groupId, tag.nodeId))),
    [pinnedTags],
  );

  const togglePin = (groupId: string, nodeId: string) => {
    const tag = { groupId, nodeId };
    const current = loadPinnedTags();
    const wasPinned = current.some(
      (item) => item.groupId === groupId && item.nodeId === nodeId,
    );
    const next = togglePinnedTag(current, tag);
    savePinnedTags(next);
    setPinnedTags(next);

    // Match sidebar unpin behaviour: the tag returns to Recents.
    if (wasPinned) {
      const nextRecent = addRecentTag(loadRecentTags(), tag);
      saveRecentTags(nextRecent);
      touchRecentOrder({ kind: 'tag', groupId, nodeId });
    }
    notifySidebarCollectionsChanged();
  };

  const hasResults = directory.sections.length > 0;

  return (
    <div
      dir="ltr"
      class="tags-browser flex min-w-0 flex-col gap-3 lg:gap-5"
      data-pin-manage={pinManage ? 'true' : 'false'}
    >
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
        <button
          type="button"
          class={`tags-pin-manage btn-outline h-9 shrink-0 px-2.5 ${
            pinManage ? 'border-border-strong bg-surface-hover text-fg' : ''
          }`}
          title="مدیریت پین‌ها"
          aria-label="مدیریت پین‌ها"
          aria-pressed={pinManage}
          onClick={() => setPinManage((value) => !value)}
        >
          <Pin size={14} strokeWidth={1.75} aria-hidden="true" />
          <span>مدیریت پین‌ها</span>
        </button>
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
              const renderEntries = (entries: DirectoryEntry[]) => (
                <div class="grid min-w-0 grid-cols-2 gap-0.5 lg:grid-cols-4 lg:gap-1">
                  {entries.map((entry) => {
                    const latin = isLatinLabel(entry.label);
                    const pinned = pinnedKeys.has(tagKey(entry.groupId, entry.id));
                    const genericIcon =
                      entry.groupId === 'package-managers' ||
                      entry.groupId === 'license' ||
                      entry.groupId === 'language' ||
                      (entry.groupId === 'tags' &&
                        tagVisualKey(entry.groupId, entry.id) === 'lucide:tag');
                    return (
                      <div
                        key={`${entry.param}:${entry.id}`}
                        class="group relative flex min-w-0 items-center rounded-md transition-colors hover:bg-surface-hover"
                      >
                        <a
                          href={buildTagHref(entry.param, entry.id)}
                          title={entry.label}
                          class="flex min-h-10 min-w-0 flex-1 items-center gap-1.5 px-1.5 py-1.5 text-start lg:min-h-0 lg:gap-2 lg:px-2"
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
                        <button
                          type="button"
                          class={`tags-entry-pin icon-btn hover-reveal absolute end-0.5 top-1/2 z-10 h-6 w-6 -translate-y-1/2 bg-surface-hover ${
                            pinned
                              ? 'text-accent-text opacity-100'
                              : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100'
                          }`}
                          title={pinned ? 'برداشتن پین' : 'پین کردن'}
                          aria-label={`${pinned ? 'برداشتن پین' : 'پین کردن'} ${entry.label}`}
                          aria-pressed={pinned}
                          onClick={() => togglePin(entry.groupId, entry.id)}
                        >
                          {pinned ? (
                            <PinOff size={14} strokeWidth={1.75} aria-hidden="true" />
                          ) : (
                            <Pin size={14} strokeWidth={1.75} aria-hidden="true" />
                          )}
                        </button>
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
                    <span dir="auto">{section.label}</span>
                  </h2>

                  {section.id === 'topics' ? (
                    <div class="ms-2 flex min-w-0 flex-col gap-2.5 border-s border-border ps-2 lg:gap-4 lg:ps-3">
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

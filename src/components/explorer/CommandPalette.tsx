import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Hash, Package, Search, X } from 'lucide-preact';
import { highlightParts } from '../../lib/highlight';
import {
  PALETTE_TABS,
  filterPaletteTags,
  flattenPaletteTags,
  matchAlternativeProjects,
  matchProjectNames,
  type PaletteTab,
  type PaletteTag,
} from '../../lib/palette';
import { searchProjectResults, type createProjectSearch } from '../../lib/search';
import { sortProjects } from '../../lib/filters';
import { formatNumber } from '../../lib/format';
import { withBase } from '../../lib/url';
import type { FacetGroupView } from '../../lib/filters';
import type { Project } from '../../lib/types';

interface Props {
  initialTab?: PaletteTab;
  projects: Project[];
  categories: FacetGroupView[];
  searchIndex: ReturnType<typeof createProjectSearch>;
  onSelectProject: (slug: string) => void;
  onSelectTag: (groupId: string, nodeId: string) => void;
  onClose: () => void;
}

interface TagSection {
  groupId: string;
  groupLabel: string;
  entries: Array<{ tag: PaletteTag; index: number }>;
}

function Highlight({ text, query }: { text: string; query: string }) {
  const parts = highlightParts(text, query);

  return (
    <>
      {parts.map((part, index) =>
        part.match ? (
          <mark
            key={index}
            class="rounded-sm bg-surface-2 px-0.5 font-bold text-fg"
          >
            {part.text}
          </mark>
        ) : (
          <span key={index}>{part.text}</span>
        ),
      )}
    </>
  );
}

/**
 * Claude-style Command Palette. Scoped tabs share one local query; choosing a
 * project reveals/highlights its catalog card, and choosing a category applies
 * the facet and records it in recent-tags. Keyboard handling matches e.code so
 * layout-independent shortcuts keep working while the modal is open.
 */
export default function CommandPalette({
  initialTab = 'projects',
  projects,
  categories,
  searchIndex,
  onSelectProject,
  onSelectTag,
  onClose,
}: Props) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<PaletteTab>(initialTab);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  // Auto-focus on open, restore focus and body scroll on close.
  useEffect(() => {
    previousFocus.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    inputRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      const target = previousFocus.current;
      if (target && target.isConnected) target.focus();
    };
  }, []);

  const projectBySlug = useMemo(
    () => new Map(projects.map((project) => [project.slug, project])),
    [projects],
  );

  const suggestions = useMemo(
    () => sortProjects(projects, 'updated').slice(0, 8),
    [projects],
  );

  const allTags = useMemo(() => flattenPaletteTags(categories), [categories]);
  const filteredTags = useMemo(() => filterPaletteTags(allTags, query), [allTags, query]);
  const hasQuery = query.trim().length > 0;

  const projectResults = useMemo<Project[]>(() => {
    if (tab === 'tags') return [];

    if (tab === 'alternatives') {
      const matched = matchAlternativeProjects(projects, query);
      if (hasQuery) return matched;
      return sortProjects(
        projects.filter((project) => project.alternative_to.length > 0),
        'updated',
      );
    }

    if (!hasQuery) return suggestions;

    if (tab === 'projects') {
      // Names first; fall back to the shared MiniSearch index only when no
      // project title matches the query.
      const nameMatches = matchProjectNames(projects, query);
      if (nameMatches.length > 0) return nameMatches;
    }

    // "همه" (and the project fallback) reuse the full project index.
    return searchProjectResults(searchIndex, query)
      .map((slug) => projectBySlug.get(slug))
      .filter((project): project is Project => Boolean(project));
  }, [tab, query, hasQuery, projects, suggestions, searchIndex, projectBySlug]);

  const tagSections = useMemo<TagSection[]>(() => {
    if (tab !== 'tags') return [];

    const sections: TagSection[] = [];
    let index = 0;
    for (const tag of filteredTags) {
      let section = sections.find((candidate) => candidate.groupId === tag.groupId);
      if (!section) {
        section = { groupId: tag.groupId, groupLabel: tag.groupLabel, entries: [] };
        sections.push(section);
      }
      section.entries.push({ tag, index });
      index += 1;
    }
    return sections;
  }, [tab, filteredTags]);

  const resultCount = tab === 'tags' ? filteredTags.length : projectResults.length;
  const activeResult = resultCount > 0 ? Math.min(activeIndex, resultCount - 1) : 0;

  useEffect(() => {
    if (resultCount === 0) return;
    const container = resultsRef.current;
    if (!container) return;
    const row = container.querySelector(`[data-palette-index="${activeResult}"]`);
    if (row instanceof HTMLElement) row.scrollIntoView({ block: 'nearest' });
  }, [activeResult, resultCount, tab]);

  const changeQuery = (value: string) => {
    setQuery(value);
    setActiveIndex(0);
  };

  const changeTab = (next: PaletteTab) => {
    setTab(next);
    setActiveIndex(0);
    inputRef.current?.focus();
  };

  const cycleTab = (delta: number) => {
    const current = PALETTE_TABS.findIndex((item) => item.id === tab);
    const next = PALETTE_TABS[(current + delta + PALETTE_TABS.length) % PALETTE_TABS.length];
    changeTab(next.id);
  };

  const selectActive = () => {
    if (resultCount === 0) return;

    if (tab === 'tags') {
      const tag = filteredTags[activeResult];
      if (tag) onSelectTag(tag.groupId, tag.nodeId);
      return;
    }

    const project = projectResults[activeResult];
    if (project) onSelectProject(project.slug);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.code === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }

    if (event.code === 'Tab') {
      event.preventDefault();
      event.stopPropagation();
      cycleTab(event.shiftKey ? -1 : 1);
      return;
    }

    if (event.isComposing) return;

    if (event.code === 'ArrowDown') {
      event.preventDefault();
      event.stopPropagation();
      if (resultCount > 0) setActiveIndex((activeResult + 1) % resultCount);
      return;
    }

    if (event.code === 'ArrowUp') {
      event.preventDefault();
      event.stopPropagation();
      if (resultCount > 0) {
        setActiveIndex((activeResult - 1 + resultCount) % resultCount);
      }
      return;
    }

    if (event.code === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      selectActive();
    }
  };

  return (
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-fg/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        dir="rtl"
        role="dialog"
        aria-modal="true"
        aria-label="جستجو و دسترسی سریع"
        class="flex max-h-96 w-full max-w-xl flex-col overflow-hidden rounded-lg border border-border-strong bg-surface shadow-panel"
        onKeyDown={handleKeyDown}
      >
        <div class="flex shrink-0 items-center gap-2.5 border-b border-border px-4 py-3">
          <Search size={17} strokeWidth={1.75} class="shrink-0 text-fg-muted" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            dir="auto"
            value={query}
            placeholder="جست‌وجو در پروژه‌ها، دسته‌ها و جایگزین‌ها..."
            aria-label="جست‌وجو"
            class="min-w-0 flex-1 bg-transparent text-base text-fg placeholder:text-fg-muted focus:outline-none"
            onInput={(event) => changeQuery((event.target as HTMLInputElement).value)}
          />
          {query && (
            <button
              type="button"
              class="icon-btn h-8 w-8"
              title="پاک کردن جست‌وجو"
              aria-label="پاک کردن جست‌وجو"
              onClick={() => {
                changeQuery('');
                inputRef.current?.focus();
              }}
            >
              <X size={15} strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            class="icon-btn h-8 w-8"
            title="بستن (Esc)"
            aria-label="بستن"
            onClick={onClose}
          >
            <X size={16} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div
          role="tablist"
          aria-label="بخش‌های جست‌وجو"
          class="flex shrink-0 flex-wrap items-center gap-1 border-b border-border px-3 py-2"
        >
          {PALETTE_TABS.map((item) => {
            const active = item.id === tab;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                tabIndex={-1}
                class={`rounded-full px-3 py-1 text-xs transition-colors ${
                  active
                    ? 'bg-surface-hover font-bold text-fg'
                    : 'text-fg-muted hover:bg-surface-hover hover:text-fg'
                }`}
                onClick={() => changeTab(item.id)}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {tab === 'tags' && (
          <div class="flex shrink-0 justify-end border-b border-border px-4 py-1.5">
            <a
              href={withBase('tags')}
              class="inline-flex items-center gap-1 text-xs text-fg-muted transition-colors hover:text-fg"
              onClick={onClose}
            >
              <span>مشاهده صفحه همه دسته‌ها</span>
              <span aria-hidden="true">←</span>
            </a>
          </div>
        )}

        <div
          ref={resultsRef}
          role="listbox"
          aria-label="نتایج"
          class="flex max-h-64 min-h-0 flex-col gap-0.5 overflow-y-auto p-1.5"
        >
          {resultCount === 0 ? (
            <p class="px-3 py-6 text-center text-sm text-fg-muted">نتیجه‌ای پیدا نشد</p>
          ) : tab === 'tags' ? (
            tagSections.map((section) => (
              <div key={section.groupId} class="flex flex-col gap-0.5">
                <div class="px-2.5 pb-0.5 pt-2 text-xs font-bold text-fg-muted">
                  {section.groupLabel}
                </div>
                {section.entries.map(({ tag, index }) => (
                  <button
                    key={`${tag.groupId}:${tag.nodeId}`}
                    type="button"
                    role="option"
                    aria-selected={index === activeResult}
                    data-palette-index={index}
                    class={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-start text-sm transition-colors ${
                      index === activeResult
                        ? 'bg-surface-hover text-fg'
                        : 'text-fg-muted hover:bg-surface-hover hover:text-fg'
                    }`}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => onSelectTag(tag.groupId, tag.nodeId)}
                  >
                    <Hash size={15} strokeWidth={1.75} class="shrink-0" aria-hidden="true" />
                    <span class="min-w-0 flex-1 truncate" dir="auto">
                      <Highlight text={tag.label} query={query} />
                    </span>
                    <span class="shrink-0 text-xs text-fg-muted">{tag.groupLabel}</span>
                    <span class="shrink-0 font-mono text-xs text-fg-muted" dir="ltr">
                      {formatNumber(tag.count)}
                    </span>
                  </button>
                ))}
              </div>
            ))
          ) : (
            projectResults.map((project, index) => (
              // Real anchor so middle-click / Ctrl-click opens the project page
              // in a new tab; keyboard Enter selects via selectActive().
              <a
                key={project.slug}
                href={withBase(`p/${project.slug}`)}
                role="option"
                aria-selected={index === activeResult}
                data-palette-index={index}
                class={`flex w-full items-start gap-2.5 rounded-md px-2.5 py-2 text-start transition-colors ${
                  index === activeResult
                    ? 'bg-surface-hover text-fg'
                    : 'text-fg-muted hover:bg-surface-hover hover:text-fg'
                }`}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={onClose}
              >
                <span class="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border bg-surface-2 text-fg-muted">
                  <Package size={14} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span class="flex min-w-0 flex-1 flex-col">
                  <span class="truncate text-sm font-bold text-fg" dir="auto">
                    <Highlight text={project.name} query={query} />
                  </span>
                  <span class="truncate text-xs text-fg-muted" dir="auto">
                    <Highlight text={project.summary} query={query} />
                  </span>
                </span>
              </a>
            ))
          )}
        </div>

        <div class="flex shrink-0 flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t border-border px-4 py-2 text-xs text-fg-muted">
          <span>
            <span class="font-mono">Esc</span> بستن
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <span class="font-mono">↑↓</span> حرکت
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <span class="font-mono">Enter</span> انتخاب
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <span class="font-mono">Tab</span> تغییر بخش
          </span>
        </div>
      </div>
    </div>
  );
}

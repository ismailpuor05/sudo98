import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Hash, Layers, Package, User, X } from 'lucide-preact';
import { highlightParts } from '../../lib/highlight';
import {
  PALETTE_TABS,
  adjacentPaletteTab,
  collectPaletteDevelopers,
  filterPaletteTags,
  filterPaletteTagsByTab,
  flattenPaletteTags,
  isDeveloperTag,
  isTopicTag,
  matchAlternativeProjects,
  matchPaletteDevelopers,
  matchProjectNames,
  resolvePaletteDevelopers,
  type PaletteDeveloper,
  type PaletteTab,
  type PaletteTag,
} from '../../lib/palette';
import { searchProjectResults, type createProjectSearch } from '../../lib/search';
import { sortProjects } from '../../lib/filters';
import { formatNumber } from '../../lib/format';
import { withBase } from '../../lib/url';
import {
  MAX_RECENT_TAGS,
  addRecentTag,
  isRecordableRecentTag,
  loadRecentTags,
  saveRecentTags,
  type RecentTag,
} from '../../lib/recent-tags';
import {
  MAX_RECENT_PROJECTS,
  loadRecentProjects,
  recordRecentProject,
} from '../../lib/recent-projects';
import {
  notifySidebarCollectionsChanged,
  touchRecentOrder,
} from '../../lib/sidebar-collections';
import type { FacetGroupView } from '../../lib/filters';
import type { Project } from '../../lib/types';

export interface CommandPaletteProps {
  initialTab?: PaletteTab;
  initialQuery?: string;
  /** Let a parent wrapper own focus restoration when it mounted before this dialog. */
  restoreFocus?: boolean;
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

type MixedEntry =
  | { kind: 'project'; key: string; project: Project }
  | { kind: 'developer'; key: string; developer: PaletteDeveloper }
  | { kind: 'tag'; key: string; tag: PaletteTag };

type ProjectListEntry =
  | { kind: 'project'; key: string; project: Project }
  | { kind: 'developer'; key: string; developer: PaletteDeveloper };

const FOCUSABLE_SELECTOR =
  'input:not([disabled]), button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

const rowClass = (active: boolean) =>
  `flex min-h-8 w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-start text-sm transition-colors ${
    active ? 'bg-surface-hover text-fg' : 'text-fg-muted hover:bg-surface-hover hover:text-fg'
  }`;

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
 * Claude-style search dialog. LTR chrome with `dir="auto"` Persian text, one
 * clear-or-close action, transparent layout-neutral backdrop, compact
 * single-line rows and a small recent history when the input is empty.
 * Tabs are همه | پروژه‌ها | تگ‌ها (topics) | دسته‌ها (other facets) |
 * جایگزین‌ها | توسعه‌دهنده‌ها. Keyboard handling matches e.code so layout-independent shortcuts
 * keep working while focus stays trapped inside the dialog.
 */
export default function CommandPalette({
  initialTab = 'all',
  initialQuery = '',
  restoreFocus = true,
  projects,
  categories,
  searchIndex,
  onSelectProject,
  onSelectTag,
  onClose,
}: CommandPaletteProps) {
  const [query, setQuery] = useState(initialQuery);
  const [tab, setTab] = useState<PaletteTab>(initialTab);
  const [activeIndex, setActiveIndex] = useState(0);
  const [recentProjects, setRecentProjects] = useState<string[]>([]);
  const [recentTags, setRecentTags] = useState<RecentTag[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  // Auto-focus on open and restore focus on close. Body scroll is untouched so
  // the page behind never shifts or shrinks.
  useEffect(() => {
    previousFocus.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    inputRef.current?.focus();

    return () => {
      if (!restoreFocus) return;
      const target = previousFocus.current;
      if (target && target.isConnected) target.focus();
    };
  }, []);

  useEffect(() => {
    setRecentProjects(loadRecentProjects());
    setRecentTags(loadRecentTags());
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
  const topicTags = useMemo(() => filterPaletteTagsByTab(allTags, 'topics'), [allTags]);
  const categoryTags = useMemo(() => filterPaletteTagsByTab(allTags, 'categories'), [allTags]);

  const filteredAllTags = useMemo(() => filterPaletteTags(allTags, query), [allTags, query]);
  const filteredTopicTags = useMemo(
    () => filterPaletteTags(topicTags, query),
    [topicTags, query],
  );
  const filteredCategoryTags = useMemo(
    () => filterPaletteTags(categoryTags, query),
    [categoryTags, query],
  );

  const recentProjectResults = useMemo<Project[]>(
    () =>
      recentProjects
        .map((slug) => projectBySlug.get(slug))
        .filter((project): project is Project => Boolean(project))
        .slice(0, MAX_RECENT_PROJECTS),
    [recentProjects, projectBySlug],
  );

  const recentTagResults = useMemo<PaletteTag[]>(() => {
    const byKey = new Map(allTags.map((tag) => [`${tag.groupId}:${tag.nodeId}`, tag]));
    return recentTags
      .map((tag) => byKey.get(`${tag.groupId}:${tag.nodeId}`))
      .filter((tag): tag is PaletteTag => Boolean(tag))
      .slice(0, MAX_RECENT_TAGS);
  }, [recentTags, allTags]);

  const recentTopicTags = useMemo(
    () => recentTagResults.filter((tag) => isTopicTag(tag)),
    [recentTagResults],
  );
  const recentCategoryTags = useMemo(
    () => recentTagResults.filter((tag) => !isTopicTag(tag) && !isDeveloperTag(tag)),
    [recentTagResults],
  );

  const hasQuery = query.trim().length > 0;
  const inputEmpty = query.length === 0;
  const isTagTab = tab === 'topics' || tab === 'categories';
  const isDeveloperTab = tab === 'developers';

  const developers = useMemo(() => collectPaletteDevelopers(projects), [projects]);
  const matchedDevelopers = useMemo(
    () => (hasQuery ? matchPaletteDevelopers(developers, query) : []),
    [developers, hasQuery, query],
  );
  const recentDeveloperNames = useMemo(
    () =>
      recentTags
        .filter((tag) => tag.groupId === 'developer')
        .map((tag) => tag.nodeId),
    [recentTags],
  );
  const developerTab = useMemo(
    () => resolvePaletteDevelopers(developers, recentDeveloperNames, query),
    [developers, recentDeveloperNames, query],
  );
  const visibleDevelopers = developerTab.items;
  const usingRecentDevelopers = isDeveloperTab && developerTab.usingRecent;

  const usingRecentTags =
    isTagTab &&
    !hasQuery &&
    (tab === 'topics' ? recentTopicTags.length > 0 : recentCategoryTags.length > 0);

  const visibleTags = useMemo<PaletteTag[]>(() => {
    if (!isTagTab) return [];
    if (!hasQuery) {
      const recent = tab === 'topics' ? recentTopicTags : recentCategoryTags;
      if (recent.length > 0) return recent;
    }
    return tab === 'topics' ? filteredTopicTags : filteredCategoryTags;
  }, [
    isTagTab,
    hasQuery,
    tab,
    recentTopicTags,
    recentCategoryTags,
    filteredTopicTags,
    filteredCategoryTags,
  ]);

  const recentAlternatives = useMemo(
    () => recentProjectResults.filter((project) => project.alternative_to.length > 0),
    [recentProjectResults],
  );

  const usingRecentProjects =
    !hasQuery &&
    ((tab === 'projects' && recentProjectResults.length > 0) ||
      (tab === 'alternatives' && recentAlternatives.length > 0));

  const showAllRecent =
    tab === 'all' &&
    !hasQuery &&
    (recentProjectResults.length > 0 || recentTagResults.length > 0);

  const projectResults = useMemo<Project[]>(() => {
    if (isTagTab || isDeveloperTab || tab === 'all') return [];

    if (tab === 'alternatives') {
      if (!hasQuery) {
        if (recentAlternatives.length > 0) return recentAlternatives;
        return sortProjects(
          projects.filter((project) => project.alternative_to.length > 0),
          'updated',
        );
      }
      return matchAlternativeProjects(projects, query);
    }

    if (!hasQuery) {
      return recentProjectResults.length > 0 ? recentProjectResults : suggestions;
    }

    // Names first; fall back to the shared MiniSearch index only when no
    // project title matches the query.
    const nameMatches = matchProjectNames(projects, query);
    if (nameMatches.length > 0) return nameMatches;

    return searchProjectResults(searchIndex, query)
      .map((slug) => projectBySlug.get(slug))
      .filter((project): project is Project => Boolean(project));
  }, [
    isTagTab,
    isDeveloperTab,
    tab,
    hasQuery,
    query,
    recentAlternatives,
    recentProjectResults,
    projects,
    suggestions,
    searchIndex,
    projectBySlug,
  ]);

  const projectList = useMemo<ProjectListEntry[]>(() => {
    const projectEntries: ProjectListEntry[] = projectResults.map((project) => ({
      kind: 'project' as const,
      key: `project:${project.slug}`,
      project,
    }));
    if (tab !== 'projects' || !hasQuery) return projectEntries;

    const developerEntries: ProjectListEntry[] = matchedDevelopers.map((developer) => ({
      kind: 'developer' as const,
      key: `developer:${developer.name}`,
      developer,
    }));
    return [...developerEntries, ...projectEntries];
  }, [tab, hasQuery, projectResults, matchedDevelopers]);

  const mixedEntries = useMemo<MixedEntry[]>(() => {
    if (tab !== 'all') return [];

    if (!hasQuery) {
      const recent: MixedEntry[] = [
        ...recentProjectResults.map((project) => ({
          kind: 'project' as const,
          key: `project:${project.slug}`,
          project,
        })),
        ...recentTagResults.map((tag) => ({
          kind: 'tag' as const,
          key: `tag:${tag.groupId}:${tag.nodeId}`,
          tag,
        })),
      ];
      if (recent.length > 0) return recent;
      return suggestions.map((project) => ({
        kind: 'project' as const,
        key: `project:${project.slug}`,
        project,
      }));
    }

    const matchedProjects = searchProjectResults(searchIndex, query)
      .map((slug) => projectBySlug.get(slug))
      .filter((project): project is Project => Boolean(project));

    return [
      ...matchedDevelopers.map((developer) => ({
        kind: 'developer' as const,
        key: `developer:${developer.name}`,
        developer,
      })),
      ...matchedProjects.map((project) => ({
        kind: 'project' as const,
        key: `project:${project.slug}`,
        project,
      })),
      ...filteredAllTags.map((tag) => ({
        kind: 'tag' as const,
        key: `tag:${tag.groupId}:${tag.nodeId}`,
        tag,
      })),
    ];
  }, [
    tab,
    hasQuery,
    query,
    recentProjectResults,
    recentTagResults,
    suggestions,
    searchIndex,
    projectBySlug,
    filteredAllTags,
    matchedDevelopers,
  ]);

  const tagSections = useMemo<TagSection[]>(() => {
    if (!isTagTab) return [];

    if (usingRecentTags) {
      return [
        {
          groupId: '__recent__',
          groupLabel: 'اخیر',
          entries: visibleTags.map((tag, index) => ({ tag, index })),
        },
      ];
    }

    const sections: TagSection[] = [];
    let index = 0;
    for (const tag of visibleTags) {
      let section = sections.find((candidate) => candidate.groupId === tag.groupId);
      if (!section) {
        section = { groupId: tag.groupId, groupLabel: tag.groupLabel, entries: [] };
        sections.push(section);
      }
      section.entries.push({ tag, index });
      index += 1;
    }
    return sections;
  }, [isTagTab, usingRecentTags, visibleTags]);

  const resultCount =
    tab === 'all'
      ? mixedEntries.length
      : isTagTab
        ? visibleTags.length
        : isDeveloperTab
          ? visibleDevelopers.length
          : projectList.length;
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

  const cycleTab = (delta: -1 | 1) => {
    changeTab(adjacentPaletteTab(tab, delta));
  };

  const rememberProject = (slug: string) => {
    const next = recordRecentProject(slug);
    setRecentProjects(next);
  };

  const rememberTag = (groupId: string, nodeId: string) => {
    const next = addRecentTag(loadRecentTags(), { groupId, nodeId });
    saveRecentTags(next);
    setRecentTags(next);
    if (isRecordableRecentTag({ groupId, nodeId })) {
      touchRecentOrder({ kind: 'tag', groupId, nodeId });
      notifySidebarCollectionsChanged();
    }
  };

  const clearOrClose = () => {
    if (!inputEmpty) {
      changeQuery('');
      inputRef.current?.focus();
      return;
    }
    onClose();
  };

  const selectActive = () => {
    if (resultCount === 0) return;

    if (tab === 'all') {
      const entry = mixedEntries[activeResult];
      if (!entry) return;
      if (entry.kind === 'project') {
        rememberProject(entry.project.slug);
        onSelectProject(entry.project.slug);
      } else if (entry.kind === 'developer') {
        rememberTag('developer', entry.developer.name);
        onSelectTag('developer', entry.developer.name);
      } else {
        rememberTag(entry.tag.groupId, entry.tag.nodeId);
        onSelectTag(entry.tag.groupId, entry.tag.nodeId);
      }
      return;
    }

    if (isTagTab) {
      const tag = visibleTags[activeResult];
      if (tag) {
        rememberTag(tag.groupId, tag.nodeId);
        onSelectTag(tag.groupId, tag.nodeId);
      }
      return;
    }

    if (isDeveloperTab) {
      const developer = visibleDevelopers[activeResult];
      if (developer) {
        rememberTag('developer', developer.name);
        onSelectTag('developer', developer.name);
      }
      return;
    }

    const entry = projectList[activeResult];
    if (!entry) return;
    if (entry.kind === 'developer') {
      rememberTag('developer', entry.developer.name);
      onSelectTag('developer', entry.developer.name);
    } else {
      rememberProject(entry.project.slug);
      onSelectProject(entry.project.slug);
    }
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.code === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      clearOrClose();
      return;
    }

    // Keep focus inside the dialog while preserving normal Tab order.
    if (event.code === 'Tab') {
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusables = Array.from(
        dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((element) => element.getClientRects().length > 0);
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
      return;
    }

    if (event.isComposing) return;

    if (event.code === 'ArrowLeft' || event.code === 'ArrowRight') {
      if (inputEmpty && event.target === inputRef.current) {
        event.preventDefault();
        cycleTab(event.code === 'ArrowLeft' ? -1 : 1);
      }
      return;
    }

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

  const renderTagRow = (tag: PaletteTag, index: number, key: string) => {
    const topic = isTopicTag(tag);
    return (
      <button
        key={key}
        type="button"
        role="option"
        aria-selected={index === activeResult}
        data-palette-index={index}
        class={rowClass(index === activeResult)}
        onMouseEnter={() => setActiveIndex(index)}
        onClick={() => {
          rememberTag(tag.groupId, tag.nodeId);
          onSelectTag(tag.groupId, tag.nodeId);
        }}
      >
        {topic ? (
          <Hash size={15} strokeWidth={1.75} class="shrink-0" aria-hidden="true" />
        ) : (
          <Layers size={15} strokeWidth={1.75} class="shrink-0" aria-hidden="true" />
        )}
        <span class="min-w-0 flex-1 truncate text-start" dir="ltr">
          <span dir="auto">
            <Highlight text={tag.label} query={query} />
          </span>
        </span>
        <span class="shrink-0 text-xs text-fg-muted" dir="auto">
          {tag.groupLabel}
        </span>
        <span class="shrink-0 font-mono text-xs text-fg-muted" dir="ltr">
          {formatNumber(tag.count)}
        </span>
      </button>
    );
  };

  const renderDeveloperRow = (developer: PaletteDeveloper, index: number, key: string) => (
    <button
      key={key}
      type="button"
      role="option"
      aria-selected={index === activeResult}
      data-palette-index={index}
      class={rowClass(index === activeResult)}
      onMouseEnter={() => setActiveIndex(index)}
      onClick={() => {
        rememberTag('developer', developer.name);
        onSelectTag('developer', developer.name);
      }}
    >
      <User size={15} strokeWidth={1.75} class="shrink-0" aria-hidden="true" />
      <span class="min-w-0 flex-1 truncate text-start" dir="auto">
        نمایش همه پروژه‌های {developer.name}
      </span>
      <span class="shrink-0 text-xs text-fg-muted" dir="auto">
        توسعه‌دهنده
      </span>
      <span class="shrink-0 font-mono text-xs text-fg-muted" dir="ltr">
        {formatNumber(developer.count)}
      </span>
    </button>
  );

  const renderDeveloperTabRow = (
    developer: PaletteDeveloper,
    index: number,
    key: string,
  ) => {
    const username =
      developer.githubUsername && developer.githubUsername !== developer.name
        ? developer.githubUsername
        : null;
    return (
      <button
        key={key}
        type="button"
        role="option"
        aria-selected={index === activeResult}
        data-palette-index={index}
        class={rowClass(index === activeResult)}
        onMouseEnter={() => setActiveIndex(index)}
        onClick={() => {
          rememberTag('developer', developer.name);
          onSelectTag('developer', developer.name);
        }}
      >
        <User size={15} strokeWidth={1.75} class="shrink-0" aria-hidden="true" />
        <span class="min-w-0 flex-1 truncate text-start" dir="ltr">
          <span dir="auto">
            <Highlight text={developer.name} query={query} />
          </span>
        </span>
        {username && (
          <span class="hidden shrink-0 font-mono text-xs text-fg-muted sm:inline" dir="ltr">
            @{username}
          </span>
        )}
        <span class="shrink-0 font-mono text-xs text-fg-muted" dir="ltr">
          {formatNumber(developer.count)}
        </span>
      </button>
    );
  };

  const renderProjectRow = (project: Project, index: number, highlighted: boolean) => (
    // Real anchor so middle-click / Ctrl-click opens the project page in a new
    // tab; keyboard Enter selects via selectActive().
    <a
      key={project.slug}
      href={withBase(`p/${project.slug}`)}
      role="option"
      aria-selected={index === activeResult}
      data-palette-index={index}
      class={rowClass(index === activeResult)}
      onMouseEnter={() => setActiveIndex(index)}
      onClick={() => {
        rememberProject(project.slug);
        onClose();
      }}
    >
      {highlighted ? (
        <span
          class="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-sm bg-highlight-soft text-highlight"
          aria-hidden="true"
        >
          <Package size={13} strokeWidth={1.75} />
        </span>
      ) : (
        <Package size={15} strokeWidth={1.75} class="shrink-0" aria-hidden="true" />
      )}
      <span class="min-w-0 flex-1 truncate text-start" dir="ltr">
        <span dir="auto">
          <Highlight text={project.name} query={query} />
        </span>
      </span>
    </a>
  );

  const showAllCategoriesLink = isTagTab;

  return (
    <div
      class="fixed inset-0 z-50 flex items-start justify-center p-4 sm:items-center"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        dir="ltr"
        role="dialog"
        aria-modal="true"
        aria-label="جستجو و دسترسی سریع"
        class="flex h-128 max-h-full w-full max-w-xl flex-col overflow-hidden rounded-lg border border-border-strong bg-surface shadow-panel"
        onKeyDown={handleKeyDown}
      >
        <div class="flex shrink-0 items-center gap-2 border-b border-border px-3 py-2.5">
          <input
            ref={inputRef}
            type="text"
            dir="auto"
            value={query}
            placeholder="جست‌وجو در پروژه‌ها، دسته‌ها، توسعه‌دهنده‌ها و جایگزین‌ها..."
            aria-label="جست‌وجو"
            autocomplete="off"
            spellcheck={false}
            class="min-w-0 flex-1 bg-transparent text-base text-fg placeholder:text-fg-muted focus:outline-none"
            onInput={(event) => changeQuery((event.target as HTMLInputElement).value)}
          />
          <button
            type="button"
            class="icon-btn h-8 w-8"
            title={inputEmpty ? 'بستن' : 'پاک کردن جست‌وجو'}
            aria-label={inputEmpty ? 'بستن' : 'پاک کردن جست‌وجو'}
            onClick={clearOrClose}
          >
            <X size={16} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div
          role="tablist"
          aria-label="بخش‌های جست‌وجو"
          class="filter-rail flex shrink-0 items-center justify-start gap-0.5 overflow-x-auto border-b border-border px-2 py-1.5"
        >
          {PALETTE_TABS.map((item) => {
            const active = item.id === tab;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                class={`shrink-0 whitespace-nowrap rounded-md px-2 py-1 text-xs transition-colors ${
                  active
                    ? 'bg-surface-hover font-bold text-fg'
                    : 'text-fg-muted hover:bg-surface-hover hover:text-fg'
                }`}
                onClick={() => changeTab(item.id)}
              >
                <span dir="auto">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div
          ref={resultsRef}
          role="listbox"
          aria-label="نتایج"
          class="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto p-1.5"
        >
          {showAllCategoriesLink && (
            <div class="flex shrink-0 justify-start border-b border-border px-1 pb-1.5">
              <a
                href={withBase('tags')}
                class="inline-flex items-center gap-1 text-xs text-fg-muted transition-colors hover:text-fg"
                onClick={onClose}
              >
                <span dir="auto">مشاهده صفحه دسته‌ها</span>
                <span aria-hidden="true">→</span>
              </a>
            </div>
          )}

          {resultCount === 0 ? (
            <p class="px-3 py-6 text-center text-sm text-fg-muted" dir="auto">
              نتیجه‌ای پیدا نشد
            </p>
          ) : tab === 'all' ? (
            <>
              {showAllRecent && (
                <div
                  class="px-2.5 pb-0.5 pt-1 text-xs font-bold text-fg-muted"
                  dir="auto"
                >
                  اخیر
                </div>
              )}
              {mixedEntries.map((entry, index) =>
                entry.kind === 'project'
                  ? renderProjectRow(entry.project, index, true)
                  : entry.kind === 'developer'
                    ? renderDeveloperRow(entry.developer, index, entry.key)
                    : renderTagRow(entry.tag, index, entry.key),
              )}
            </>
          ) : isTagTab ? (
            tagSections.map((section) => (
              <div key={section.groupId} class="flex flex-col gap-0.5">
                <div
                  class="px-2.5 pb-0.5 pt-1 text-xs font-bold text-fg-muted"
                  dir="auto"
                >
                  {section.groupLabel}
                </div>
                {section.entries.map(({ tag, index }) =>
                  renderTagRow(tag, index, `${tag.groupId}:${tag.nodeId}`),
                )}
              </div>
            ))
          ) : isDeveloperTab ? (
            <>
              {usingRecentDevelopers && (
                <div
                  class="px-2.5 pb-0.5 pt-1 text-xs font-bold text-fg-muted"
                  dir="auto"
                >
                  اخیر
                </div>
              )}
              {visibleDevelopers.map((developer, index) =>
                renderDeveloperTabRow(developer, index, `developer:${developer.name}`),
              )}
            </>
          ) : (
            <>
              {usingRecentProjects && (
                <div
                  class="px-2.5 pb-0.5 pt-1 text-xs font-bold text-fg-muted"
                  dir="auto"
                >
                  اخیر
                </div>
              )}
              {projectList.map((entry, index) =>
                entry.kind === 'developer'
                  ? renderDeveloperRow(entry.developer, index, entry.key)
                  : renderProjectRow(entry.project, index, false),
              )}
            </>
          )}
        </div>

        <div class="flex h-10 shrink-0 flex-nowrap items-center justify-between gap-3 overflow-hidden whitespace-nowrap border-t border-border px-3 text-xs text-fg-muted">
          <div class="flex min-w-0 items-center gap-x-3">
            <span class="inline-flex items-center gap-1.5">
              <kbd class="kbd-key">Esc</kbd>
              <span dir="auto">بستن</span>
            </span>
            <span class="inline-flex items-center gap-1.5">
              <span class="inline-flex items-center gap-1">
                <kbd class="kbd-key">↑</kbd>
                <kbd class="kbd-key">↓</kbd>
              </span>
              <span dir="auto">حرکت</span>
            </span>
            <span class="inline-flex items-center gap-1.5">
              <kbd class="kbd-key">Enter</kbd>
              <span dir="auto">باز کردن</span>
            </span>
          </div>

          {/* Always occupies its slot on sm+; visibility toggles with the input. */}
          <span
            class={`${
              inputEmpty ? '' : 'invisible '
            }hidden shrink-0 items-center gap-1.5 sm:inline-flex`}
          >
            <span class="inline-flex items-center gap-1">
              <kbd class="kbd-key">←</kbd>
              <kbd class="kbd-key">→</kbd>
            </span>
            <span dir="auto">تغییر بخش</span>
          </span>
        </div>
      </div>
    </div>
  );
}

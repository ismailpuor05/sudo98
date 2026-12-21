import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import ScopeControl from './ScopeControl';
import ProjectCard from './ProjectCard';
import EmptyState from './EmptyState';
import SponsorStrip from './SponsorStrip';
import { createProjectSearch, searchProjectSlugs, type SearchScope } from '../../lib/search';
import {
  buildFacetView,
  computeFacetCounts,
  filterProjects,
  selectedFacetChips,
  sortProjects,
  topFacetTags,
  type FacetNodeView,
  type FacetTagRef,
  type SelectedFacetChip,
  type SelectedFacets,
  type SortKey,
} from '../../lib/filters';
import {
  applyQuickFilters,
  computeQuickFilterCounts,
  quickFilterById,
  type ActiveQuickFilterId,
  type QuickFilterId,
} from '../../lib/quick-filters';
import {
  addRecentTag,
  loadRecentTags,
  removeRecentTag,
  saveRecentTags,
  type RecentTag,
} from '../../lib/recent-tags';
import { buildCatalogHref, parseCatalogUrl } from '../../lib/url-state';
import {
  isGroupOpen,
  readStoredGroupState,
  readStoredSidebarCollapsed,
  readStoredView,
  saveStoredGroupOpen,
  saveStoredSidebarCollapsed,
  saveStoredView,
} from '../../lib/prefs';
import { taxonomyGroupLabels } from '../../lib/facets';
import { withBase } from '../../lib/url';
import { formatNumber } from '../../lib/format';
import type { Project, Sponsor, Taxonomy } from '../../lib/types';

interface Props {
  projects: Project[];
  taxonomy: Taxonomy;
  sponsors: Sponsor[];
  totalProjects: number;
  homeHref: string;
  roadmapHref: string;
  sponsorsHref: string;
  submitHref: string;
  repoHref: string | null;
  contributingHref: string | null;
}

type ViewMode = 'grid' | 'list';

const QUICK_GROUP_ID = 'quick-filters';

/** Add every facet from a URL to "اخیرها" without touching the rest. */
function mergeRecentFacets(
  list: readonly RecentTag[],
  facets: Record<string, string[]>,
): RecentTag[] {
  let next = [...list];
  for (const [groupId, nodeIds] of Object.entries(facets)) {
    for (const nodeId of nodeIds) next = addRecentTag(next, { groupId, nodeId });
  }
  return next;
}

/** Single-key shortcuts must never fire while the user is typing. */
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

/**
 * The single hydrated island of the home page. All filtering, counting and
 * sorting comes from src/lib; this component only wires state to the UI.
 *
 * Step 3a: q/scope/sort/view, facets and quick filters live in the URL
 * (replaceState while typing/filtering, popstate to restore history), and the
 * keyboard shortcuts below all match `event.code` so they work on Persian
 * keyboard layouts.
 */
export default function Explorer({
  projects,
  taxonomy,
  sponsors,
  totalProjects,
  homeHref,
  roadmapHref,
  sponsorsHref,
  submitHref,
  repoHref,
  contributingHref,
}: Props) {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SearchScope>('all');
  const [selected, setSelected] = useState<SelectedFacets>({});
  const [quickFilters, setQuickFilters] = useState<ActiveQuickFilterId[]>([]);
  const [recentTags, setRecentTags] = useState<RecentTag[]>([]);
  const [sort, setSort] = useState<SortKey>('updated');
  const [view, setView] = useState<ViewMode>('grid');
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [groupOpen, setGroupOpen] = useState<Record<string, boolean>>({});
  const [highlightedSlug, setHighlightedSlug] = useState<string | null>(null);
  // False until the first load has applied URL + saved prefs, so the URL is
  // never rewritten with the empty initial state.
  const [urlReady, setUrlReady] = useState(false);

  const highlightTimer = useRef<number | null>(null);

  // One timestamp per mount so every quick-filter count agrees.
  const now = useMemo(() => Date.now(), []);

  const labels = useMemo(
    () => ({
      topics: taxonomyGroupLabels(taxonomy, 'topics'),
      iranLink: taxonomyGroupLabels(taxonomy, 'iran-link'),
      persianSupport: taxonomyGroupLabels(taxonomy, 'persian-support'),
    }),
    [taxonomy],
  );

  // Topic labels let search match both raw ids (`persian`) and «فارسی».
  const searchIndex = useMemo(
    () => createProjectSearch(projects, labels.topics),
    [projects, labels.topics],
  );

  // In tags scope the query filters sidebar labels only, so it must not shrink
  // the project set (or the facet counts).
  const searchIds = useMemo(
    () => (scope === 'tags' ? null : searchProjectSlugs(searchIndex, query)),
    [scope, query, searchIndex],
  );

  const labelQuery = scope === 'projects' ? '' : query;

  // Search + facet filters, before quick filters. Used as the base for quick
  // filter counts, sorting and final results.
  const baseProjects = useMemo(
    () => filterProjects(projects, taxonomy, selected, searchIds),
    [projects, taxonomy, selected, searchIds],
  );

  const filtered = useMemo(
    () => sortProjects(applyQuickFilters(baseProjects, quickFilters, now), sort),
    [baseProjects, quickFilters, now, sort],
  );

  // Facet counts include search + quick filters + all other facet groups except
  // the facet's own group (handled inside computeFacetCounts).
  const quickFilteredProjects = useMemo(
    () => applyQuickFilters(projects, quickFilters, now),
    [projects, quickFilters, now],
  );

  const counts = useMemo(
    () => computeFacetCounts(quickFilteredProjects, taxonomy, selected, searchIds),
    [quickFilteredProjects, taxonomy, selected, searchIds],
  );

  const facetGroups = useMemo(() => buildFacetView(taxonomy, counts, ''), [taxonomy, counts]);

  const quickCounts = useMemo<Record<QuickFilterId, number>>(
    () => computeQuickFilterCounts(baseProjects, quickFilters, now),
    [baseProjects, quickFilters, now],
  );

  // Baseline counts (no filters) for the "most-populated tags" fallback.
  const baselineGroups = useMemo(() => {
    const baselineCounts = computeFacetCounts(projects, taxonomy, {});
    return buildFacetView(taxonomy, baselineCounts, '');
  }, [projects, taxonomy]);

  const topItems = useMemo(() => topFacetTags(baselineGroups, 5), [baselineGroups]);

  // Lookup for resolving stored recent tags to labels/counts.
  const tagLookup = useMemo(() => {
    const map = new Map<string, FacetTagRef>();

    function walk(groupId: string, nodes: FacetNodeView[]): void {
      for (const nodeView of nodes) {
        map.set(`${groupId}:${nodeView.node.id}`, {
          groupId,
          nodeId: nodeView.node.id,
          label: nodeView.node.label,
          count: nodeView.count,
        });
        walk(groupId, nodeView.children);
      }
    }

    for (const group of facetGroups) walk(group.group.id, group.nodes);
    return map;
  }, [facetGroups]);

  const recentItems = useMemo(
    () =>
      recentTags
        .map((tag) => tagLookup.get(`${tag.groupId}:${tag.nodeId}`))
        .filter((item): item is FacetTagRef => Boolean(item)),
    [recentTags, tagLookup],
  );

  const chips = useMemo<SelectedFacetChip[]>(() => {
    const facetChips = selectedFacetChips(taxonomy, selected);
    const quickChips = quickFilters.flatMap((id): SelectedFacetChip[] => {
      const def = quickFilterById(id);
      return def
        ? [{ groupId: QUICK_GROUP_ID, groupLabel: 'فیلتر سریع', nodeId: id, nodeLabel: def.label }]
        : [];
    });
    return [...facetChips, ...quickChips];
  }, [taxonomy, selected, quickFilters]);

  // First load: URL wins over saved prefs for view; facets/qf/scope/sort come
  // only from the URL. Recent tags are restored and the deep-linked tags are
  // recorded, so "اخیرها" keeps working on shared links.
  useEffect(() => {
    const parsed = parseCatalogUrl(window.location.search, taxonomy.groups);
    const nextView = parsed.hasView ? parsed.view : (readStoredView() ?? parsed.view);

    setQuery(parsed.q);
    setScope(parsed.scope);
    setSort(parsed.sort);
    setView(nextView);
    setSelected(parsed.facets);
    setQuickFilters(parsed.quickFilters);

    if (parsed.hasView) saveStoredView(nextView);

    const storedCollapsed = readStoredSidebarCollapsed();
    if (storedCollapsed !== null) setCollapsed(storedCollapsed);

    setGroupOpen(readStoredGroupState());

    const recents = mergeRecentFacets(loadRecentTags(), parsed.facets);
    if (Object.keys(parsed.facets).length > 0) saveRecentTags(recents);
    setRecentTags(recents);

    setUrlReady(true);
  }, [taxonomy]);

  // Back/forward navigation restores the URL state without adding history.
  useEffect(() => {
    const onPopState = () => {
      const parsed = parseCatalogUrl(window.location.search, taxonomy.groups);

      setQuery(parsed.q);
      setScope(parsed.scope);
      setSort(parsed.sort);
      setView(parsed.hasView ? parsed.view : (readStoredView() ?? parsed.view));
      setSelected(parsed.facets);
      setQuickFilters(parsed.quickFilters);

      if (Object.keys(parsed.facets).length > 0) {
        setRecentTags((previous) => {
          const next = mergeRecentFacets(previous, parsed.facets);
          saveRecentTags(next);
          return next;
        });
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [taxonomy]);

  // Keep the URL in sync while typing/filtering. replaceState keeps a single
  // history entry; defaults and invalid values are omitted by the serializer.
  useEffect(() => {
    if (!urlReady) return;

    const href = buildCatalogHref(
      { q: query, scope, sort, view, facets: selected, quickFilters },
      taxonomy.groups,
    );
    const current = `${window.location.pathname}${window.location.search}`;
    if (current !== href) window.history.replaceState(window.history.state, '', href);
  }, [urlReady, query, scope, sort, view, selected, quickFilters, taxonomy]);

  useEffect(() => {
    if (urlReady) saveStoredView(view);
  }, [urlReady, view]);

  useEffect(() => {
    if (urlReady) saveStoredSidebarCollapsed(collapsed);
  }, [urlReady, collapsed]);

  useEffect(() => {
    const onResize = () => {
      if (window.matchMedia('(min-width: 768px)').matches) setDrawerOpen(false);
    };

    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const toggleSidebar = () => {
    if (window.matchMedia('(min-width: 768px)').matches) {
      setCollapsed((value) => !value);
    } else {
      setDrawerOpen((value) => !value);
    }
  };

  const closeSidebar = () => {
    if (window.matchMedia('(min-width: 768px)').matches) {
      setCollapsed(true);
    } else {
      setDrawerOpen(false);
    }
  };

  const toggleView = () => {
    setView((current) => (current === 'grid' ? 'list' : 'grid'));
  };

  const focusSearch = () => {
    const input = document.getElementById('search-input');
    if (input instanceof HTMLInputElement) {
      input.focus();
      input.select();
    }
  };

  /** Esc closes the drawer and clears/blurs the search input. */
  const onEscape = () => {
    setDrawerOpen(false);
    setHighlightedSlug(null);

    const input = document.getElementById('search-input');
    if (input instanceof HTMLInputElement && document.activeElement === input) {
      setQuery('');
      input.blur();
      return;
    }

    if (query) setQuery('');
  };

  const recordRecent = (groupId: string, nodeId: string) => {
    setRecentTags((previous) => {
      const next = addRecentTag(previous, { groupId, nodeId });
      saveRecentTags(next);
      return next;
    });
  };

  /** Apply a tag without toggling it off, and remember it in "اخیرها". */
  const applyTag = (groupId: string, nodeId: string) => {
    setSelected((previous) => {
      const current = previous[groupId] ?? [];
      if (current.includes(nodeId)) return previous;
      return { ...previous, [groupId]: [...current, nodeId] };
    });
    recordRecent(groupId, nodeId);
  };

  const toggleFacet = (groupId: string, nodeId: string) => {
    const wasSelected = (selected[groupId] ?? []).includes(nodeId);

    setSelected((previous) => {
      const current = previous[groupId] ?? [];
      const next = current.includes(nodeId)
        ? current.filter((id) => id !== nodeId)
        : [...current, nodeId];

      const copy = { ...previous };
      if (next.length > 0) copy[groupId] = next;
      else delete copy[groupId];
      return copy;
    });

    if (!wasSelected) recordRecent(groupId, nodeId);
  };

  const toggleQuickFilter = (id: ActiveQuickFilterId) => {
    setQuickFilters((previous) =>
      previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id],
    );
  };

  const clearFilters = () => {
    setSelected({});
    setQuickFilters([]);
  };

  const removeChip = (groupId: string, nodeId: string) => {
    if (groupId === QUICK_GROUP_ID) {
      toggleQuickFilter(nodeId as ActiveQuickFilterId);
    } else {
      toggleFacet(groupId, nodeId);
    }
  };

  const removeRecent = (groupId: string, nodeId: string) => {
    setRecentTags((previous) => {
      const next = removeRecentTag(previous, groupId, nodeId);
      saveRecentTags(next);
      return next;
    });
  };

  const toggleGroup = (groupId: string) => {
    setGroupOpen((previous) => {
      const next = { ...previous, [groupId]: !isGroupOpen(previous, groupId) };
      saveStoredGroupOpen(groupId, next[groupId]);
      return next;
    });
  };

  const resetAll = () => {
    clearFilters();
    setQuery('');
    setScope('all');
  };

  const randomProject = () => {
    if (filtered.length === 0) return;

    const pick = filtered[Math.floor(Math.random() * filtered.length)];
    const element = document.querySelector(`[data-project="${pick.slug}"]`);

    setHighlightedSlug(pick.slug);
    element?.scrollIntoView({ behavior: 'smooth', block: 'center' });

    if (highlightTimer.current !== null) window.clearTimeout(highlightTimer.current);
    highlightTimer.current = window.setTimeout(() => setHighlightedSlug(null), 1800);
  };

  // Latest handlers for the mount-once keyboard listener below.
  const shortcutHandlers = useRef({
    random: () => {},
    toggleSidebar: () => {},
    toggleView: () => {},
    focusSearch: () => {},
    onEscape: () => {},
  });
  shortcutHandlers.current = {
    random: randomProject,
    toggleSidebar,
    toggleView,
    focusSearch,
    onEscape,
  };

  // Keyboard shortcuts match `event.code` (Persian-layout safe).
  // Ctrl+K / "/" search, Ctrl+B sidebar, Ctrl+Shift+L theme (ThemeToggle),
  // Alt+R and R random, V grid/list, Esc clear/blur search + close drawer.
  // Single-key shortcuts are ignored while typing. No Ctrl+Shift+V.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const ctrl = event.ctrlKey && !event.altKey && !event.metaKey;
      const alt = event.altKey && !event.ctrlKey && !event.metaKey;
      const plain = !event.ctrlKey && !event.altKey && !event.metaKey;

      if (event.code === 'Escape') {
        shortcutHandlers.current.onEscape();
        return;
      }

      if (ctrl && !event.shiftKey && event.code === 'KeyK') {
        event.preventDefault();
        shortcutHandlers.current.focusSearch();
        return;
      }

      if (ctrl && !event.shiftKey && event.code === 'KeyB') {
        event.preventDefault();
        shortcutHandlers.current.toggleSidebar();
        return;
      }

      if (alt && event.code === 'KeyR') {
        event.preventDefault();
        shortcutHandlers.current.random();
        return;
      }

      if (isTypingTarget(event.target)) return;

      if (plain && event.code === 'Slash') {
        event.preventDefault();
        shortcutHandlers.current.focusSearch();
        return;
      }

      if (plain && event.code === 'KeyV') {
        event.preventDefault();
        shortcutHandlers.current.toggleView();
        return;
      }

      if (plain && event.code === 'KeyR') {
        event.preventDefault();
        shortcutHandlers.current.random();
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (highlightTimer.current !== null) window.clearTimeout(highlightTimer.current);
    };
  }, []);

  const allActive = Object.keys(selected).length === 0 && quickFilters.length === 0;

  return (
    <div id="app-shell" dir="ltr" class="flex min-h-screen bg-canvas">
      {drawerOpen && (
        <div
          class="fixed inset-0 z-30 bg-fg/40 md:hidden"
          aria-hidden="true"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      <Sidebar
        groups={facetGroups}
        selected={selected}
        tagQuery={labelQuery}
        quickCounts={quickCounts}
        activeQuick={quickFilters}
        allActive={allActive}
        totalProjects={totalProjects}
        recentItems={recentItems}
        topItems={topItems}
        collapsed={collapsed}
        drawerOpen={drawerOpen}
        groupOpen={groupOpen}
        tagsHref={withBase('tags')}
        onOpenSearch={focusSearch}
        onApplyTag={applyTag}
        onRemoveRecent={removeRecent}
        onToggleQuick={toggleQuickFilter}
        onToggleGroup={toggleGroup}
        onSelectAll={clearFilters}
        onClose={closeSidebar}
        homeHref={homeHref}
        roadmapHref={roadmapHref}
        sponsorsHref={sponsorsHref}
        submitHref={submitHref}
        repoHref={repoHref}
        contributingHref={contributingHref}
      />

      <main dir="rtl" class="min-h-screen min-w-0 flex-1 bg-canvas">
        <Topbar
          homeHref={homeHref}
          query={query}
          onQueryChange={setQuery}
          sort={sort}
          onSortChange={setSort}
          view={view}
          onViewChange={setView}
          onRandom={randomProject}
          canRandom={filtered.length > 0}
          sidebarCollapsed={collapsed}
          onToggleSidebar={toggleSidebar}
          chips={chips}
          onRemoveChip={removeChip}
          onClearAllChips={clearFilters}
        />

        <div class="mx-auto flex w-full max-w-6xl flex-col gap-3.5 px-4 py-4 md:px-5 md:py-5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <ScopeControl scope={scope} onScopeChange={setScope} />
            <span class="font-mono text-xs text-fg-muted" dir="rtl">
              {formatNumber(filtered.length)} پروژه
            </span>
          </div>

          {filtered.length > 0 ? (
            <section
              class={
                view === 'grid'
                  ? 'grid gap-3 sm:grid-cols-2 xl:grid-cols-3'
                  : 'flex flex-col gap-2.5'
              }
              aria-label="فهرست پروژه‌ها"
            >
              {filtered.map((project) => (
                <ProjectCard
                  key={project.slug}
                  project={project}
                  topicLabels={labels.topics}
                  iranLinkLabels={labels.iranLink}
                  persianSupportLabels={labels.persianSupport}
                  highlighted={project.slug === highlightedSlug}
                />
              ))}
            </section>
          ) : (
            <EmptyState onReset={resetAll} />
          )}

          <SponsorStrip sponsors={sponsors} />
        </div>
      </main>
    </div>
  );
}

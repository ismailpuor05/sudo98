import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import CommandPalette from './CommandPalette';
import ProjectCard from './ProjectCard';
import EmptyState from './EmptyState';
import SponsorStrip from './SponsorStrip';
import { DESKTOP_MEDIA_QUERY } from './layout';
import { createProjectSearch, searchProjectSlugs, type SearchScope } from '../../lib/search';
import {
  buildFacetView,
  computeFacetCounts,
  filterProjects,
  selectedFacetChips,
  sortProjects,
  type FacetNodeView,
  type FacetTagRef,
  type SelectedFacetChip,
  type SelectedFacets,
  type SortKey,
} from '../../lib/filters';
import {
  applyQuickFilters,
  quickFilterById,
  type ActiveQuickFilterId,
} from '../../lib/quick-filters';
import {
  addRecentTag,
  loadRecentTags,
  removeRecentTag,
  saveRecentTags,
  type RecentTag,
} from '../../lib/recent-tags';
import {
  loadPinnedTags,
  partitionPinnedTags,
  removePinnedTag,
  savePinnedTags,
  togglePinnedTag,
} from '../../lib/pinned-tags';
import { buildCatalogHref, parseCatalogUrl } from '../../lib/url-state';
import { withBase } from '../../lib/url';
import {
  readStoredSidebarCollapsed,
  readStoredView,
  saveStoredSidebarCollapsed,
  saveStoredView,
} from '../../lib/prefs';
import { taxonomyGroupLabels } from '../../lib/facets';
import { formatNumber } from '../../lib/format';
import type { PaletteTab } from '../../lib/palette';
import type { PrimaryNavId } from './sidebar/SidebarPrimaryNav';
import type { Project, Sponsor, Taxonomy } from '../../lib/types';

interface Props {
  projects: Project[];
  taxonomy: Taxonomy;
  sponsors: Sponsor[];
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
  const [pinnedTags, setPinnedTags] = useState<RecentTag[]>([]);
  const [sort, setSort] = useState<SortKey>('updated');
  const [view, setView] = useState<ViewMode>('grid');
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteTab, setPaletteTab] = useState<PaletteTab>('projects');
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

  // The sidebar tag search is gone, so a query from the URL always filters
  // the catalog projects; the modal tabs scope searches inside the palette.
  const searchIds = useMemo(
    () => searchProjectSlugs(searchIndex, query),
    [query, searchIndex],
  );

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

  // Baseline counts (no filters) power Command Palette category browsing.
  const baselineGroups = useMemo(() => {
    const baselineCounts = computeFacetCounts(projects, taxonomy, {});
    return buildFacetView(taxonomy, baselineCounts, '');
  }, [projects, taxonomy]);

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

  const visibleTagItems = useMemo(() => {
    const { pinned, recents } = partitionPinnedTags(pinnedTags, recentTags);
    const resolve = (tags: RecentTag[]): FacetTagRef[] =>
      tags
        .map((tag) => tagLookup.get(`${tag.groupId}:${tag.nodeId}`))
        .filter((item): item is FacetTagRef => Boolean(item));
    return { pinned: resolve(pinned), recents: resolve(recents) };
  }, [pinnedTags, recentTags, tagLookup]);

  const pinnedItems = visibleTagItems.pinned;
  const recentItems = visibleTagItems.recents;

  const chips = useMemo<SelectedFacetChip[]>(() => {
    const list: SelectedFacetChip[] = [];
    const trimmedQuery = query.trim();
    if (trimmedQuery) {
      list.push({
        groupId: 'query',
        groupLabel: 'جست‌وجو',
        nodeId: 'q',
        nodeLabel: trimmedQuery,
      });
    }

    const facetChips = selectedFacetChips(taxonomy, selected);
    const quickChips = quickFilters.flatMap((id): SelectedFacetChip[] => {
      const def = quickFilterById(id);
      return def
        ? [{ groupId: QUICK_GROUP_ID, groupLabel: 'فیلتر سریع', nodeId: id, nodeLabel: def.label }]
        : [];
    });
    return [...list, ...facetChips, ...quickChips];
  }, [query, taxonomy, selected, quickFilters]);

  // Active primary-nav preset, used for the neutral active sidebar pill.
  const activePreset = useMemo<PrimaryNavId | null>(() => {
    if (query.trim()) return null;

    const selectedEntries = Object.entries(selected).filter(([, ids]) => ids.length > 0);
    if (quickFilters.length === 0 && selectedEntries.length === 0) return 'all';

    if (
      quickFilters.length === 0 &&
      selectedEntries.length === 1 &&
      selectedEntries[0][0] === 'persian-support' &&
      selectedEntries[0][1].length === 1 &&
      selectedEntries[0][1][0] === 'full' &&
      sort === 'stars'
    ) {
      return 'persian';
    }

    if (
      quickFilters.length === 1 &&
      quickFilters[0] === 'recent' &&
      selectedEntries.length === 0 &&
      sort === 'updated'
    ) {
      return 'hot';
    }

    if (
      quickFilters.length === 1 &&
      quickFilters[0] === 'needs-support' &&
      selectedEntries.length === 0
    ) {
      return 'support';
    }

    return null;
  }, [query, selected, quickFilters, sort]);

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

    const recents = mergeRecentFacets(loadRecentTags(), parsed.facets);
    if (Object.keys(parsed.facets).length > 0) saveRecentTags(recents);
    setRecentTags(recents);
    setPinnedTags(loadPinnedTags());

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
      if (window.matchMedia(DESKTOP_MEDIA_QUERY).matches) setDrawerOpen(false);
    };

    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const toggleSidebar = () => {
    if (window.matchMedia(DESKTOP_MEDIA_QUERY).matches) {
      setCollapsed((value) => !value);
    } else {
      setDrawerOpen((value) => !value);
    }
  };

  const closeSidebar = () => {
    if (window.matchMedia(DESKTOP_MEDIA_QUERY).matches) {
      setCollapsed(true);
    } else {
      setDrawerOpen(false);
    }
  };

  const toggleView = () => {
    setView((current) => (current === 'grid' ? 'list' : 'grid'));
  };

  const openPalette = (tab: PaletteTab = 'projects') => {
    if (paletteOpen) return;
    setPaletteTab(tab);
    setPaletteOpen(true);
  };

  const closePalette = () => setPaletteOpen(false);

  /** Esc closes the drawer and clears the active search query. */
  const onEscape = () => {
    setDrawerOpen(false);
    setHighlightedSlug(null);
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
    setQuery('');
    setScope('all');
  };

  const removeChip = (groupId: string, nodeId: string) => {
    if (groupId === 'query') {
      setQuery('');
    } else if (groupId === QUICK_GROUP_ID) {
      toggleQuickFilter(nodeId as ActiveQuickFilterId);
    } else {
      toggleFacet(groupId, nodeId);
    }
  };

  const togglePin = (groupId: string, nodeId: string) => {
    const tag = { groupId, nodeId };
    const wasPinned = pinnedTags.some(
      (item) => item.groupId === groupId && item.nodeId === nodeId,
    );

    setPinnedTags((previous) => {
      const next = togglePinnedTag(previous, tag);
      savePinnedTags(next);
      return next;
    });

    // Restore an unpinned tag to recents even if it had been evicted there.
    if (wasPinned) {
      setRecentTags((previous) => {
        const next = addRecentTag(previous, tag);
        saveRecentTags(next);
        return next;
      });
    }
  };

  /** Menu delete: remove the tag from recents and/or unpin it. */
  const removeTag = (groupId: string, nodeId: string) => {
    setRecentTags((previous) => {
      const next = removeRecentTag(previous, groupId, nodeId);
      saveRecentTags(next);
      return next;
    });
    setPinnedTags((previous) => {
      const next = removePinnedTag(previous, groupId, nodeId);
      savePinnedTags(next);
      return next;
    });
  };

  /** Absolute link for a single tag/category, used by the کپی لینک action. */
  const getTagHref = (groupId: string, nodeId: string): string => {
    const href = buildCatalogHref(
      {
        q: '',
        scope: 'all',
        sort: 'updated',
        view: 'grid',
        facets: { [groupId]: [nodeId] },
        quickFilters: [],
      },
      taxonomy.groups,
    );
    return `${window.location.origin}${href}`;
  };

  const showTopPersian = () => {
    setSelected({ 'persian-support': ['full'] });
    setQuickFilters([]);
    setQuery('');
    setScope('all');
    setSort('stars');
  };

  const showHotToday = () => {
    setSelected({});
    setQuickFilters(['recent']);
    setQuery('');
    setScope('all');
    setSort('updated');
  };

  const showNeedsSupport = () => {
    setSelected({});
    setQuickFilters(['needs-support']);
    setQuery('');
    setScope('all');
  };

  const revealProject = (slug: string) => {
    const element = document.querySelector(`[data-project="${slug}"]`);
    setHighlightedSlug(slug);
    element?.scrollIntoView({ behavior: 'smooth', block: 'center' });

    if (highlightTimer.current !== null) window.clearTimeout(highlightTimer.current);
    highlightTimer.current = window.setTimeout(() => setHighlightedSlug(null), 1800);
  };

  const randomProject = () => {
    if (filtered.length === 0) return;

    const pick = filtered[Math.floor(Math.random() * filtered.length)];
    revealProject(pick.slug);
  };

  const selectPaletteProject = (slug: string) => {
    const project = projects.find((item) => item.slug === slug);
    if (!project) return;

    // Keyboard Enter in the palette opens the static project detail page.
    setPaletteOpen(false);
    setDrawerOpen(false);
    window.location.assign(withBase(`p/${project.slug}`));
  };

  const selectPaletteTag = (groupId: string, nodeId: string) => {
    applyTag(groupId, nodeId);
    setPaletteOpen(false);
    setDrawerOpen(false);
  };

  // Latest handlers for the mount-once keyboard listener below.
  const shortcutHandlers = useRef({
    random: () => {},
    toggleSidebar: () => {},
    toggleView: () => {},
    openPalette: (_tab: PaletteTab = 'projects') => {},
    onEscape: () => {},
    paletteOpen: false,
  });
  shortcutHandlers.current = {
    random: randomProject,
    toggleSidebar,
    toggleView,
    openPalette,
    onEscape,
    paletteOpen,
  };

  // Keyboard shortcuts match `event.code` (Persian-layout safe).
  // Ctrl+K / "/" Command Palette, Ctrl+B sidebar, Ctrl+Shift+L theme
  // (ThemeToggle), Alt+R and R random, V grid/list, Esc clears query + closes
  // drawer. The palette handles its own keys while open. No Ctrl+Shift+V.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (shortcutHandlers.current.paletteOpen) return;

      const ctrl = event.ctrlKey && !event.altKey && !event.metaKey;
      const alt = event.altKey && !event.ctrlKey && !event.metaKey;
      const plain = !event.ctrlKey && !event.altKey && !event.metaKey;

      if (event.code === 'Escape') {
        shortcutHandlers.current.onEscape();
        return;
      }

      if (ctrl && !event.shiftKey && event.code === 'KeyK') {
        event.preventDefault();
        shortcutHandlers.current.openPalette('projects');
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
        shortcutHandlers.current.openPalette('projects');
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

  return (
    <div id="app-shell" dir="ltr" class="flex min-h-screen bg-canvas">
      {drawerOpen && (
        <div
          class="fixed inset-0 z-30 bg-fg/40 lg:hidden"
          aria-hidden="true"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      <Sidebar
        pinnedItems={pinnedItems}
        recentItems={recentItems}
        activePreset={activePreset}
        collapsed={collapsed}
        drawerOpen={drawerOpen}
        onOpenSearch={() => openPalette('projects')}
        onOpenAllTags={() => openPalette('tags')}
        onSelectAll={() => {
          clearFilters();
          setDrawerOpen(false);
        }}
        onSelectPersian={() => {
          showTopPersian();
          setDrawerOpen(false);
        }}
        onSelectHot={() => {
          showHotToday();
          setDrawerOpen(false);
        }}
        onSelectSupport={() => {
          showNeedsSupport();
          setDrawerOpen(false);
        }}
        onApplyTag={(groupId, nodeId) => {
          applyTag(groupId, nodeId);
          setDrawerOpen(false);
        }}
        onTogglePin={togglePin}
        onRemoveTag={removeTag}
        getTagHref={getTagHref}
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

        <div class="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-3.5 px-4 pb-20 pt-4 md:px-5 md:pb-24 md:pt-5">
          {filtered.length > 0 ? (
            <section
              class={
                view === 'grid'
                  ? 'project-grid min-w-0'
                  : 'flex min-w-0 flex-col gap-2.5'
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
            <EmptyState onReset={clearFilters} />
          )}

          <SponsorStrip sponsors={sponsors} />
        </div>

        {/* Floating count stays inside the RTL main, so start-4 is physical right. */}
        <div
          class="pointer-events-none fixed bottom-4 start-4 z-10"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          <span
            class="inline-flex items-center rounded-full border border-border bg-surface-2 px-2.5 py-1 font-mono text-xs text-fg-muted shadow-card"
            dir="rtl"
          >
            {formatNumber(filtered.length)} پروژه
          </span>
        </div>
      </main>

      {paletteOpen && (
        <CommandPalette
          initialTab={paletteTab}
          projects={projects}
          categories={baselineGroups}
          searchIndex={searchIndex}
          onSelectProject={selectPaletteProject}
          onSelectTag={selectPaletteTag}
          onClose={closePalette}
        />
      )}
    </div>
  );
}

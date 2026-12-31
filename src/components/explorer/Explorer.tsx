import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import LazyCommandPalette from './LazyCommandPalette';
import ProjectCard from './ProjectCard';
import ProjectListRow from './ProjectListRow';
import EmptyState from './EmptyState';
import { createProjectSearch, searchProjectSlugs, type SearchScope } from '../../lib/search';
import {
  buildFacetView,
  computeFacetCounts,
  filterProjects,
  selectedFacetChips,
  sortProjects,
  type SelectedFacetChip,
  type SelectedFacets,
  type SortKey,
} from '../../lib/filters';
import {
  applyQuickFilters,
  quickFilterById,
  type ActiveQuickFilterId,
} from '../../lib/quick-filters';
import { CATALOG_SORTS, buildCatalogHref, parseCatalogUrl } from '../../lib/url-state';
import { withBase } from '../../lib/url';
import {
  readStoredSort,
  readStoredView,
  saveStoredSort,
  saveStoredView,
} from '../../lib/prefs';
import { buildSidebarTagHref } from '../../lib/catalog-links';
import { catalogDestinationUrl, isPlainPrimaryClick } from '../../lib/catalog-navigation';
import { filterProjectsByCollection } from '../../lib/collections';
import { useSidebarVisibility } from '../shell/useSidebarVisibility';
import { useSidebarTags } from '../shell/useSidebarTags';
import { taxonomyGroupLabels } from '../../lib/facets';
import type { PaletteTab } from '../../lib/palette';
import type { PrimaryNavId } from './sidebar/SidebarItems';
import type { Collection, CollectionLink, Project, Taxonomy } from '../../lib/types';

interface Props {
  projects: Project[];
  taxonomy: Taxonomy;
  collections: Collection[];
  allCollections: CollectionLink[];
  homeHref: string;
  submitHref: string;
  repoHref: string | null;
  contributingHref: string | null;
}

type ViewMode = 'grid' | 'list';

const QUICK_GROUP_ID = 'quick-filters';
const COLLECTION_GROUP_ID = 'collection';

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
  collections,
  allCollections,
  homeHref,
  submitHref,
  repoHref,
  contributingHref,
}: Props) {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SearchScope>('all');
  const [selected, setSelected] = useState<SelectedFacets>({});
  const [quickFilters, setQuickFilters] = useState<ActiveQuickFilterId[]>([]);
  const [collectionId, setCollectionId] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>('updated');
  const [view, setView] = useState<ViewMode>('grid');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteTab, setPaletteTab] = useState<PaletteTab>('all');
  const [highlightedSlug, setHighlightedSlug] = useState<string | null>(null);
  // False until the first load has applied URL + saved prefs, so the URL is
  // never rewritten with the empty initial state.
  const [urlReady, setUrlReady] = useState(false);

  const highlightTimer = useRef<number | null>(null);

  // One timestamp per mount so every quick-filter count agrees.
  const now = useMemo(() => Date.now(), []);

  const catalogSlots = useMemo(
    () => new Map(projects.map((project, slot) => [project.slug, slot])),
    [projects],
  );
  const labels = useMemo(
    () => ({
      topics: taxonomyGroupLabels(taxonomy, 'tags'),
    }),
    [taxonomy],
  );

  // Topic labels let search match both raw ids (`persian`) and «فارسی».
  const searchIndex = useMemo(
    () => createProjectSearch(projects, labels.topics),
    [projects, labels.topics],
  );

  const collectionIds = useMemo(
    () => collections.map((collection) => collection.id),
    [collections],
  );

  const activeCollection = useMemo(
    () => (collectionId ? (collections.find((item) => item.id === collectionId) ?? null) : null),
    [collectionId, collections],
  );

  const collectionProjects = useMemo(
    () => filterProjectsByCollection(projects, activeCollection),
    [projects, activeCollection],
  );

  // The sidebar tag search is gone, so a query from the URL always filters
  // the catalog projects; the modal tabs scope searches inside the palette.
  const searchIds = useMemo(
    () => searchProjectSlugs(searchIndex, query),
    [query, searchIndex],
  );

  // Collection + search + facet filters, before quick filters. Used as the
  // base for quick filter counts, sorting and final results.
  const baseProjects = useMemo(
    () => filterProjects(collectionProjects, taxonomy, selected, searchIds),
    [collectionProjects, taxonomy, selected, searchIds],
  );

  const filtered = useMemo(
    () => sortProjects(applyQuickFilters(baseProjects, quickFilters, now), sort),
    [baseProjects, quickFilters, now, sort],
  );

  // Facet counts include collection + search + quick filters + all other facet
  // groups except the facet's own group (handled inside computeFacetCounts).
  const quickFilteredProjects = useMemo(
    () => applyQuickFilters(collectionProjects, quickFilters, now),
    [collectionProjects, quickFilters, now],
  );

  const counts = useMemo(
    () => computeFacetCounts(quickFilteredProjects, taxonomy, selected, searchIds),
    [quickFilteredProjects, taxonomy, selected, searchIds],
  );

  const facetGroups = useMemo(() => buildFacetView(taxonomy, counts, ''), [taxonomy, counts]);

  const { collapsed, drawerMounted, setDrawerOpen, toggleSidebar, closeSidebar } =
    useSidebarVisibility({ paletteOpen });
  const {
    pinnedEntries,
    recentEntries,
    addRecent,
    addRecentFromFacets,
    togglePin,
    removeTag,
    togglePinProject,
    removeProject,
    clearRecents,
  } = useSidebarTags(facetGroups, projects);

  // Baseline counts (no filters) power Command Palette category browsing.
  const baselineGroups = useMemo(() => {
    const baselineCounts = computeFacetCounts(projects, taxonomy, {});
    return buildFacetView(taxonomy, baselineCounts, '');
  }, [projects, taxonomy]);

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

    if (activeCollection) {
      list.push({
        groupId: COLLECTION_GROUP_ID,
        groupLabel: 'مجموعه',
        nodeId: activeCollection.id,
        nodeLabel: activeCollection.title,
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
  }, [query, activeCollection, taxonomy, selected, quickFilters]);

  // Active primary-nav preset, used for the neutral active sidebar pill.
  const activePreset = useMemo<PrimaryNavId | null>(() => {
    if (collectionId || query.trim()) return null;

    const selectedEntries = Object.entries(selected).filter(([, ids]) => ids.length > 0);
    if (quickFilters.length === 0 && selectedEntries.length === 0) return 'all';

    return null;
  }, [collectionId, query, selected, quickFilters]);

  // Apply a catalog query string to the client state. Used by the first load,
  // back/forward history and intercepted same-page filter links.
  const applyCatalogSearch = (search: string, saveUrlPrefs: boolean) => {
    const params = new URLSearchParams(search);
    const parsed = parseCatalogUrl(search, taxonomy.groups, collectionIds);
    const nextView = parsed.hasView ? parsed.view : (readStoredView() ?? parsed.view);
    const urlSort = params.get('sort');
    const hasUrlSort = CATALOG_SORTS.includes(urlSort as SortKey);
    const nextSort = hasUrlSort ? (urlSort as SortKey) : (readStoredSort() ?? parsed.sort);

    setQuery(parsed.q);
    setScope(parsed.scope);
    setSort(nextSort);
    setView(nextView);
    setSelected(parsed.facets);
    setQuickFilters(parsed.quickFilters);
    setCollectionId(parsed.collection);

    if (saveUrlPrefs) {
      if (parsed.hasView) saveStoredView(nextView);
      if (hasUrlSort) saveStoredSort(nextSort);
    }

    addRecentFromFacets(parsed.facets);
  };

  // First load: URL wins over saved prefs for view; facets/qf/scope/sort come
  // only from the URL. Recent tags are restored and the deep-linked tags are
  // recorded, so "اخیرها" keeps working on shared links.
  useEffect(() => {
    applyCatalogSearch(window.location.search, true);
    setUrlReady(true);
  }, [taxonomy, collectionIds]);

  // Back/forward navigation restores the URL state without adding history.
  useEffect(() => {
    const onPopState = () => applyCatalogSearch(window.location.search, false);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [taxonomy, collectionIds]);

  // Filter links on the catalog apply in place with pushState; modified and
  // new-tab clicks are left to the browser so Ctrl/middle click still opens a tab.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!isPlainPrimaryClick(event)) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest('a[href]');
      if (!(anchor instanceof HTMLAnchorElement)) return;

      const url = catalogDestinationUrl(anchor.href, window.location.href, homeHref, {
        target: anchor.target,
        hasDownload: anchor.hasAttribute('download'),
      });
      if (!url) return;

      const next = `${url.pathname}${url.search}`;
      const current = `${window.location.pathname}${window.location.search}`;
      event.preventDefault();
      if (next === current) return;
      window.history.pushState(null, '', next);
      applyCatalogSearch(url.search, true);
    };

    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [taxonomy, collectionIds, homeHref]);

  // Keep the URL in sync while typing/filtering. replaceState keeps a single
  // history entry; defaults and invalid values are omitted by the serializer.
  useEffect(() => {
    if (!urlReady) return;

    const href = buildCatalogHref(
      {
        q: query,
        scope,
        sort,
        view,
        collection: collectionId,
        facets: selected,
        quickFilters,
      },
      taxonomy.groups,
      undefined,
      collectionIds,
    );
    const current = `${window.location.pathname}${window.location.search}`;
    if (current !== href) window.history.replaceState(window.history.state, '', href);
  }, [
    urlReady,
    query,
    scope,
    sort,
    view,
    collectionId,
    collectionIds,
    selected,
    quickFilters,
    taxonomy,
  ]);

  useEffect(() => {
    if (urlReady) saveStoredView(view);
  }, [urlReady, view]);

  useEffect(() => {
    if (urlReady) saveStoredSort(sort);
  }, [urlReady, sort]);

  // Keep the first-paint CSS attributes in sync before the next paint and
  // reveal the catalog only after the URL filter state has been applied.
  useLayoutEffect(() => {
    if (!urlReady) return;
    document.documentElement.dataset.view = view;
    document.documentElement.dataset.sort = sort;
    delete document.documentElement.dataset.catalogPending;
  }, [urlReady, view, sort]);

  const toggleView = () => {
    setView((current) => (current === 'grid' ? 'list' : 'grid'));
  };

  const openPalette = (tab: PaletteTab = 'all') => {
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

  /** Apply a tag without toggling it off, and remember it in "اخیرها". */
  const applyTag = (groupId: string, nodeId: string) => {
    setSelected((previous) => {
      const current = previous[groupId] ?? [];
      if (current.includes(nodeId)) return previous;
      return { ...previous, [groupId]: [...current, nodeId] };
    });
    addRecent(groupId, nodeId);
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

    if (!wasSelected) addRecent(groupId, nodeId);
  };

  const toggleQuickFilter = (id: ActiveQuickFilterId) => {
    setQuickFilters((previous) =>
      previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id],
    );
  };

  const clearFilters = () => {
    setSelected({});
    setQuickFilters([]);
    setCollectionId(null);
    setQuery('');
    setScope('all');
  };

  const removeChip = (groupId: string, nodeId: string) => {
    if (groupId === 'query') {
      setQuery('');
    } else if (groupId === COLLECTION_GROUP_ID) {
      setCollectionId(null);
    } else if (groupId === QUICK_GROUP_ID) {
      toggleQuickFilter(nodeId as ActiveQuickFilterId);
    } else {
      toggleFacet(groupId, nodeId);
    }
  };

  /** Absolute link for a single tag/category, used by the کپی لینک action. */
  const getTagHref = (groupId: string, nodeId: string): string => {
    const href = buildSidebarTagHref(groupId, nodeId, taxonomy.groups);
    return `${window.location.origin}${href}`;
  };

  const showCollection = (nextCollectionId: string) => {
    if (!collections.some((collection) => collection.id === nextCollectionId)) return;
    setCollectionId(nextCollectionId);
    setSelected({});
    setQuickFilters([]);
    setQuery('');
    setScope('all');
    setSort('updated');
    setDrawerOpen(false);
  };

  const revealProject = (slug: string) => {
    const element = document.querySelector(
      `[data-catalog-view="${view}"] [data-project="${slug}"]`,
    );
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
    openPalette: (_tab: PaletteTab = 'all') => {},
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
        shortcutHandlers.current.openPalette('all');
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
        shortcutHandlers.current.openPalette('all');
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
      {drawerMounted && (
        <div
          class="drawer-backdrop fixed inset-0 z-30 lg:hidden"
          aria-hidden="true"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      <Sidebar
        pinnedEntries={pinnedEntries}
        recentEntries={recentEntries}
        collections={collections}
        allCollections={allCollections}
        activePreset={activePreset}
        activeCollectionId={collectionId}
        onSelectCollection={showCollection}
        collapsed={collapsed}
        drawerVisible={drawerMounted}
        onOpenSearch={() => openPalette('all')}
        onSelectAll={() => {
          clearFilters();
          setDrawerOpen(false);
        }}
        onApplyTag={(groupId, nodeId) => {
          applyTag(groupId, nodeId);
          setDrawerOpen(false);
        }}
        onTogglePin={togglePin}
        onRemoveTag={removeTag}
        onTogglePinProject={togglePinProject}
        onRemoveProject={removeProject}
        onClearRecents={clearRecents}
        getTagHref={getTagHref}
        onClose={closeSidebar}
        homeHref={homeHref}
        submitHref={submitHref}
        repoHref={repoHref}
        contributingHref={contributingHref}
      />

      <main dir="rtl" class="min-h-screen min-w-0 flex-1 bg-canvas">
        <Topbar
          homeHref={homeHref}
          title={activeCollection?.title ?? 'همه پروژه‌ها'}
          resultCount={filtered.length}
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

        <div
          data-catalog-content
          class="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-3.5 px-4 pb-20 pt-4 md:px-5 md:pb-24 md:pt-5"
        >
          {filtered.length > 0 ? (
            <>
              {/* Both layouts share the same order; CSS picks one before hydration. */}
              <section
                class="project-grid min-w-0"
                data-catalog-view="grid"
                aria-label="فهرست پروژه‌ها"
              >
                {filtered.map((project) => (
                  <ProjectCard
                    key={project.slug}
                    project={project}
                    taxonomy={taxonomy}
                    topicLabels={labels.topics}
                    highlighted={project.slug === highlightedSlug}
                    slot={catalogSlots.get(project.slug)}
                  />
                ))}
              </section>
              <section
                class="flex min-w-0 flex-col gap-0.5"
                data-catalog-view="list"
                aria-label="فهرست پروژه‌ها"
              >
                {filtered.map((project) => (
                  <ProjectListRow
                    key={project.slug}
                    project={project}
                    taxonomy={taxonomy}
                    highlighted={project.slug === highlightedSlug}
                    slot={catalogSlots.get(project.slug)}
                  />
                ))}
              </section>
            </>
          ) : (
            <EmptyState onReset={clearFilters} />
          )}
        </div>

      </main>

      {paletteOpen && (
        <LazyCommandPalette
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

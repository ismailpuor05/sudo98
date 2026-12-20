import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import ScopeControl from './ScopeControl';
import ActiveFilters from './ActiveFilters';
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
  type SelectedFacets,
  type SortKey,
} from '../../lib/filters';
import { taxonomyGroupLabels } from '../../lib/facets';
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

// Keep in sync with the top bar and README notes.
const VIEW_STORAGE_KEY = 'sudo98-view';

function readStoredView(): ViewMode {
  try {
    const stored = localStorage.getItem(VIEW_STORAGE_KEY);
    if (stored === 'grid' || stored === 'list') return stored;
  } catch {
    /* storage may be unavailable */
  }
  return 'grid';
}

/**
 * The single hydrated island of the home page. All filtering, counting and
 * sorting comes from src/lib; this component only wires state to the UI.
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
  const [sort, setSort] = useState<SortKey>('updated');
  const [view, setView] = useState<ViewMode>('grid');
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [highlightedSlug, setHighlightedSlug] = useState<string | null>(null);

  const viewLoaded = useRef(false);
  const highlightTimer = useRef<number | null>(null);

  const labels = useMemo(
    () => ({
      topics: taxonomyGroupLabels(taxonomy, 'topics'),
      iranLink: taxonomyGroupLabels(taxonomy, 'iran-link'),
      persianSupport: taxonomyGroupLabels(taxonomy, 'persian-support'),
    }),
    [taxonomy],
  );

  const searchIndex = useMemo(() => createProjectSearch(projects), [projects]);

  // In tags scope the query filters sidebar labels only, so it must not shrink
  // the project set (or the facet counts).
  const searchIds = useMemo(
    () => (scope === 'tags' ? null : searchProjectSlugs(searchIndex, query)),
    [scope, query, searchIndex],
  );

  const labelQuery = scope === 'projects' ? '' : query;

  const filtered = useMemo(
    () => sortProjects(filterProjects(projects, taxonomy, selected, searchIds), sort),
    [projects, taxonomy, selected, searchIds, sort],
  );

  const counts = useMemo(
    () => computeFacetCounts(projects, taxonomy, selected, searchIds),
    [projects, taxonomy, selected, searchIds],
  );

  const facetGroups = useMemo(
    () => buildFacetView(taxonomy, counts, labelQuery),
    [taxonomy, counts, labelQuery],
  );

  const chips = useMemo(() => selectedFacetChips(taxonomy, selected), [taxonomy, selected]);

  useEffect(() => {
    setView(readStoredView());
    viewLoaded.current = true;
  }, []);

  useEffect(() => {
    if (!viewLoaded.current) return;
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, view);
    } catch {
      /* storage may be unavailable */
    }
  }, [view]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'KeyB' && event.ctrlKey && !event.altKey && !event.shiftKey) {
        event.preventDefault();
        toggleSidebar();
      } else if (event.code === 'Escape') {
        setDrawerOpen(false);
      }
    };

    const onResize = () => {
      if (window.matchMedia('(min-width: 768px)').matches) setDrawerOpen(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      if (highlightTimer.current !== null) window.clearTimeout(highlightTimer.current);
    };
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

  const toggleFacet = (groupId: string, nodeId: string) => {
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
  };

  const clearFilters = () => setSelected({});

  const resetAll = () => {
    setSelected({});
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
        labelQuery={labelQuery}
        totalProjects={totalProjects}
        collapsed={collapsed}
        drawerOpen={drawerOpen}
        onToggleFacet={toggleFacet}
        onClearFilters={clearFilters}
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
        />

        <div class="mx-auto flex w-full max-w-6xl flex-col gap-3.5 px-4 py-4 md:px-5 md:py-5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <ScopeControl scope={scope} onScopeChange={setScope} />
            <span class="font-mono text-xs text-fg-muted" dir="rtl">
              {formatNumber(filtered.length)} پروژه
            </span>
          </div>

          <ActiveFilters chips={chips} onRemove={toggleFacet} onClearAll={clearFilters} />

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

import { useCallback, useEffect, useMemo, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import Sidebar from '../explorer/Sidebar';
import SidebarToggle from '../explorer/SidebarToggle';
import LazyCommandPalette from '../explorer/LazyCommandPalette';
import { useSidebarVisibility } from './useSidebarVisibility';
import { useSidebarTags } from './useSidebarTags';
import { buildFacetView } from '../../lib/filters';
import {
  buildSidebarCollectionHref,
  buildSidebarPresetHref,
  buildSidebarTagHref,
} from '../../lib/catalog-links';
import { withBase } from '../../lib/url';
import type { PaletteTab } from '../../lib/palette';
import type { CollectionLink, Taxonomy } from '../../lib/types';

interface Props {
  /** Only slug/name are needed by pinned/recents; the full catalog loads lazily. */
  projects: readonly { slug: string; name: string }[];
  facetCounts: Record<string, Record<string, number>>;
  collections: readonly CollectionLink[];
  allCollections: readonly CollectionLink[];
  taxonomy: Taxonomy;
  homeHref: string;
  roadmapHref: string;
  sponsorsHref: string;
  submitHref: string;
  repoHref: string | null;
  contributingHref: string | null;
  /** Project pages show "sudo98 /" before the title in collapsed/drawer mode. */
  slashBrand?: boolean;
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

/**
 * Shared sidebar shell for every non-home page. It renders the exact same
 * Sidebar component as the home explorer, mounts the matching topbar toggle
 * through a portal into the layout's sticky topbar row, and wires sidebar rows
 * to filtered catalog URLs built with url-state.ts helpers.
 */
export default function WorkspaceSidebar({
  projects,
  facetCounts,
  collections,
  allCollections,
  taxonomy,
  homeHref,
  roadmapHref,
  sponsorsHref,
  submitHref,
  repoHref,
  contributingHref,
  slashBrand = false,
}: Props) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteTab, setPaletteTab] = useState<PaletteTab>('all');
  const [topbarSlot, setTopbarSlot] = useState<HTMLElement | null>(null);
  const { collapsed, drawerOpen, setDrawerOpen, toggleSidebar, closeSidebar } =
    useSidebarVisibility({ paletteOpen });

  const baselineGroups = useMemo(
    () => buildFacetView(taxonomy, facetCounts, ''),
    [taxonomy, facetCounts],
  );
  const {
    pinnedEntries,
    recentEntries,
    togglePin,
    removeTag,
    togglePinProject,
    removeProject,
  } = useSidebarTags(baselineGroups, projects);

  const presetHrefs = useMemo(
    () => ({
      all: buildSidebarPresetHref('all', taxonomy.groups),
      persian: buildSidebarPresetHref('persian', taxonomy.groups),
      hot: buildSidebarPresetHref('hot', taxonomy.groups),
      support: buildSidebarPresetHref('support', taxonomy.groups),
    }),
    [taxonomy],
  );

  const collectionHrefs = useMemo(() => {
    const hrefs: Record<string, string> = {};
    for (const collection of collections) {
      hrefs[collection.id] = buildSidebarCollectionHref(collection.id, taxonomy.groups);
    }
    return hrefs;
  }, [collections, taxonomy]);

  useEffect(() => {
    setTopbarSlot(document.getElementById('page-topbar-row'));
  }, []);

  const openPalette = useCallback((tab: PaletteTab = 'all') => {
    setPaletteTab(tab);
    setPaletteOpen(true);
  }, []);

  const closePalette = useCallback(() => setPaletteOpen(false), []);

  const navigate = useCallback(
    (href: string) => {
      setDrawerOpen(false);
      window.location.assign(href);
    },
    [setDrawerOpen],
  );

  const getTagHref = useCallback(
    (groupId: string, nodeId: string): string => {
      const href = buildSidebarTagHref(groupId, nodeId, taxonomy.groups);
      return `${window.location.origin}${href}`;
    },
    [taxonomy],
  );

  const getApplyHref = useCallback(
    (groupId: string, nodeId: string): string =>
      buildSidebarTagHref(groupId, nodeId, taxonomy.groups),
    [taxonomy],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (paletteOpen) return;

      const ctrl = event.ctrlKey && !event.altKey && !event.metaKey;
      const plain = !event.ctrlKey && !event.altKey && !event.metaKey;

      if (event.code === 'Escape') {
        if (drawerOpen) setDrawerOpen(false);
        return;
      }

      if (ctrl && !event.shiftKey && event.code === 'KeyB') {
        event.preventDefault();
        toggleSidebar();
        return;
      }

      if (ctrl && !event.shiftKey && event.code === 'KeyK') {
        event.preventDefault();
        openPalette('all');
        return;
      }

      if (isTypingTarget(event.target)) return;

      if (plain && event.code === 'Slash') {
        event.preventDefault();
        openPalette('all');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paletteOpen, drawerOpen, setDrawerOpen, toggleSidebar, openPalette]);

  return (
    <div class="contents">
      {drawerOpen && (
        <div
          class="fixed inset-0 z-30 bg-transparent lg:hidden"
          aria-hidden="true"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      <Sidebar
        pinnedEntries={pinnedEntries}
        recentEntries={recentEntries}
        collections={collections}
        allCollections={allCollections}
        activePreset={null}
        activeCollectionId={null}
        collectionHrefs={collectionHrefs}
        collapsed={collapsed}
        drawerOpen={drawerOpen}
        onOpenSearch={() => openPalette('all')}
        onSelectAll={() => navigate(presetHrefs.all)}
        onSelectPersian={() => navigate(presetHrefs.persian)}
        onSelectHot={() => navigate(presetHrefs.hot)}
        onSelectSupport={() => navigate(presetHrefs.support)}
        onApplyTag={(groupId, nodeId) => navigate(getApplyHref(groupId, nodeId))}
        onTogglePin={togglePin}
        onRemoveTag={removeTag}
        onTogglePinProject={togglePinProject}
        onRemoveProject={removeProject}
        getTagHref={getTagHref}
        getApplyHref={getApplyHref}
        presetHrefs={presetHrefs}
        onClose={closeSidebar}
        homeHref={homeHref}
        roadmapHref={roadmapHref}
        sponsorsHref={sponsorsHref}
        submitHref={submitHref}
        repoHref={repoHref}
        contributingHref={contributingHref}
      />

      {topbarSlot &&
        createPortal(
          <SidebarToggle
            homeHref={homeHref}
            sidebarCollapsed={collapsed}
            onToggleSidebar={toggleSidebar}
            slashBrand={slashBrand}
          />,
          topbarSlot,
        )}

      {paletteOpen && (
        <LazyCommandPalette
          initialTab={paletteTab}
          onSelectProject={(slug) => {
            setPaletteOpen(false);
            setDrawerOpen(false);
            window.location.assign(withBase(`p/${slug}`));
          }}
          onSelectTag={(groupId, nodeId) => {
            setPaletteOpen(false);
            setDrawerOpen(false);
            navigate(getApplyHref(groupId, nodeId));
          }}
          onClose={closePalette}
        />
      )}
    </div>
  );
}

import { useEffect, useRef, useState } from 'preact/hooks';
import SidebarHeader from './sidebar/SidebarHeader';
import SidebarItems, { type PrimaryNavId } from './sidebar/SidebarItems';
import SidebarPinned from './sidebar/SidebarPinned';
import SidebarRecents from './sidebar/SidebarRecents';
import SidebarFooter from './sidebar/SidebarFooter';
import type { SidebarCollectionEntry } from '../../lib/sidebar-collections';
import type { CollectionLink } from '../../lib/types';
import {
  loadHiddenSidebarItems,
  loadSidebarOrder,
  moveSidebarItem,
  normalizeSidebarOrder,
  resetHiddenSidebarItems,
  resetSidebarOrder,
  saveHiddenSidebarItems,
  saveSidebarOrder,
  setSidebarItemVisible,
} from '../../lib/sidebar-prefs';
import { buildSidebarItems } from '../../lib/sidebar-items';
import {
  SIDEBAR_WIDTH_DEFAULT,
  SIDEBAR_WIDTH_MAX,
  SIDEBAR_WIDTH_MIN,
  SIDEBAR_WIDTH_STEP,
  clampSidebarWidth,
  readStoredSectionOpen,
  readStoredSidebarWidth,
  saveStoredSectionOpen,
  saveStoredSidebarWidth,
  type SidebarSectionId,
} from '../../lib/prefs';

interface Props {
  pinnedEntries: SidebarCollectionEntry[];
  recentEntries: SidebarCollectionEntry[];
  collections: readonly CollectionLink[];
  allCollections: readonly CollectionLink[];
  activePreset: PrimaryNavId | null;
  activeCollectionId?: string | null;
  collectionHrefs?: Record<string, string>;
  onSelectCollection?: (collectionId: string) => void;
  collapsed: boolean;
  drawerOpen: boolean;
  onOpenSearch: () => void;
  onSelectAll: () => void;
  onSelectPersian: () => void;
  onSelectHot: () => void;
  onSelectSupport: () => void;
  onApplyTag: (groupId: string, nodeId: string) => void;
  onTogglePin: (groupId: string, nodeId: string) => void;
  onRemoveTag: (groupId: string, nodeId: string) => void;
  onTogglePinProject: (slug: string) => void;
  onRemoveProject: (slug: string) => void;
  getTagHref: (groupId: string, nodeId: string) => string;
  getApplyHref?: (groupId: string, nodeId: string) => string;
  presetHrefs?: Partial<Record<PrimaryNavId, string>>;
  onClose: () => void;
  homeHref: string;
  roadmapHref: string;
  sponsorsHref: string;
  submitHref: string;
  repoHref: string | null;
  contributingHref: string | null;
}

/**
 * Left-docked sidebar: flat primary navigation plus collapsible پین‌شده‌ها /
 * اخیرها sections, a quiet footer menu and a desktop resize handle on the
 * inner (main-content) edge. Width is exposed as the `--sidebar-width` custom
 * property so the left edge header/toggle never moves while resizing.
 */
export default function Sidebar({
  pinnedEntries,
  recentEntries,
  collections,
  allCollections,
  activePreset,
  activeCollectionId = null,
  collectionHrefs,
  onSelectCollection,
  collapsed,
  drawerOpen,
  onOpenSearch,
  onSelectAll,
  onSelectPersian,
  onSelectHot,
  onSelectSupport,
  onApplyTag,
  onTogglePin,
  onRemoveTag,
  onTogglePinProject,
  onRemoveProject,
  getTagHref,
  getApplyHref,
  presetHrefs,
  onClose,
  homeHref,
  roadmapHref,
  sponsorsHref,
  submitHref,
  repoHref,
  contributingHref,
}: Props) {
  const [width, setWidth] = useState(SIDEBAR_WIDTH_DEFAULT);
  const [dragging, setDragging] = useState(false);
  const [openSections, setOpenSections] = useState<Record<SidebarSectionId, boolean>>({
    pinned: true,
    recents: true,
  });
  const [hiddenOptionalItems, setHiddenOptionalItems] = useState<string[]>([]);
  const registry = buildSidebarItems(
    allCollections,
    collections.map((collection) => collection.id),
  );
  const registryIds = registry.map((item) => item.id);
  const registryKey = registryIds.join(',');
  const [storedOrder, setStoredOrder] = useState<string[]>(registryIds);
  const order = normalizeSidebarOrder(storedOrder, registryIds);
  const orderedRegistry = order
    .map((id) => registry.find((item) => item.id === id))
    .filter((item): item is (typeof registry)[number] => Boolean(item));
  const widthRef = useRef(SIDEBAR_WIDTH_DEFAULT);
  const stopDragRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const storedWidth = readStoredSidebarWidth();
    widthRef.current = storedWidth;
    setWidth(storedWidth);
    setOpenSections({
      pinned: readStoredSectionOpen('pinned') ?? true,
      recents: readStoredSectionOpen('recents') ?? true,
    });
    setHiddenOptionalItems(loadHiddenSidebarItems());

    return () => stopDragRef.current?.();
  }, []);

  // Re-normalize when the available items change (for example when a new
  // collection is authored) so stored order is preserved and new ids append.
  useEffect(() => {
    setStoredOrder((previous) => {
      const next = loadSidebarOrder(registryIds);
      return next.length > 0 ? next : normalizeSidebarOrder(previous, registryIds);
    });
  }, [registryKey]);

  const setOptionalVisible = (itemId: string, visible: boolean) => {
    setHiddenOptionalItems((previous) => {
      const next = setSidebarItemVisible(previous, itemId, visible);
      saveHiddenSidebarItems(next);
      return next;
    });
  };

  const moveOptionalItem = (itemId: string, toIndex: number) => {
    setStoredOrder((previous) => {
      const base = normalizeSidebarOrder(previous, registryIds);
      const next = moveSidebarItem(base, itemId, toIndex);
      saveSidebarOrder(next);
      return next;
    });
  };

  const resetOptionalItems = () => {
    resetHiddenSidebarItems();
    resetSidebarOrder();
    setHiddenOptionalItems([]);
    setStoredOrder(registryIds);
  };

  const visibleItems = orderedRegistry.filter(
    (item) => !item.empty && !hiddenOptionalItems.includes(item.id),
  );

  const applyWidth = (next: number) => {
    const clamped = clampSidebarWidth(next);
    widthRef.current = clamped;
    setWidth(clamped);
    saveStoredSidebarWidth(clamped);
  };

  const toggleSection = (section: SidebarSectionId) => {
    setOpenSections((previous) => {
      const open = !previous[section];
      saveStoredSectionOpen(section, open);
      return { ...previous, [section]: open };
    });
  };

  const startResize = (event: PointerEvent) => {
    if (event.button !== 0) return;
    event.preventDefault();
    stopDragRef.current?.();

    const startX = event.clientX;
    const startWidth = widthRef.current;
    setDragging(true);
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';

    const onMove = (moveEvent: PointerEvent) => {
      const next = clampSidebarWidth(startWidth + (moveEvent.clientX - startX));
      widthRef.current = next;
      setWidth(next);
    };

    const finish = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      saveStoredSidebarWidth(widthRef.current);
      setDragging(false);
      stopDragRef.current = null;
    };

    stopDragRef.current = finish;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  };

  const onHandleKeyDown = (event: KeyboardEvent) => {
    if (event.code === 'ArrowLeft') {
      event.preventDefault();
      applyWidth(widthRef.current - SIDEBAR_WIDTH_STEP);
    } else if (event.code === 'ArrowRight') {
      event.preventDefault();
      applyWidth(widthRef.current + SIDEBAR_WIDTH_STEP);
    }
  };

  // `relative` and `fixed` must be mutually exclusive: keeping both would let
  // CSS order decide the drawer's position instead of the drawer state.
  const asideClass = [
    'flex-col border-border bg-sidebar text-fg',
    'w-full max-w-none',
    drawerOpen
      ? 'fixed inset-y-0 start-0 z-40 flex border-e shadow-panel'
      : 'relative hidden',
    collapsed
      ? ''
      : 'lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[var(--sidebar-width)] lg:max-w-none lg:self-start lg:border-e',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <aside
      id="app-sidebar"
      dir="ltr"
      class={asideClass}
      style={`--sidebar-width:${width}px`}
      aria-label="دسترسی‌ها و اخیرها"
    >
      <SidebarHeader homeHref={homeHref} onClose={onClose} />

      <div dir="ltr" class="flex flex-1 flex-col gap-4 overflow-y-auto px-3 pb-4 pt-1">
        <SidebarItems
          items={visibleItems}
          activePreset={activePreset}
          submitHref={submitHref}
          activeCollectionId={activeCollectionId}
          collectionHrefs={collectionHrefs}
          onOpenSearch={onOpenSearch}
          onSelectAll={onSelectAll}
          onSelectPersian={onSelectPersian}
          onSelectHot={onSelectHot}
          onSelectSupport={onSelectSupport}
          onSelectCollection={onSelectCollection}
          presetHrefs={presetHrefs}
        />

        {pinnedEntries.length > 0 && (
          <div class="border-t border-border pt-3">
            <SidebarPinned
              open={openSections.pinned}
              onToggleOpen={() => toggleSection('pinned')}
              entries={pinnedEntries}
              onApplyTag={onApplyTag}
              onTogglePin={onTogglePin}
              onRemoveTag={onRemoveTag}
              onTogglePinProject={onTogglePinProject}
              onRemoveProject={onRemoveProject}
              getTagHref={getTagHref}
              getApplyHref={getApplyHref}
            />
          </div>
        )}

        <div class="border-t border-border pt-3">
          <SidebarRecents
            open={openSections.recents}
            onToggleOpen={() => toggleSection('recents')}
            entries={recentEntries}
            onApplyTag={onApplyTag}
            onTogglePin={onTogglePin}
            onRemoveTag={onRemoveTag}
            onTogglePinProject={onTogglePinProject}
            onRemoveProject={onRemoveProject}
            getTagHref={getTagHref}
            getApplyHref={getApplyHref}
          />
        </div>
      </div>

      <SidebarFooter
        roadmapHref={roadmapHref}
        sponsorsHref={sponsorsHref}
        repoHref={repoHref}
        contributingHref={contributingHref}
        items={orderedRegistry}
        hiddenOptionalItems={hiddenOptionalItems}
        onSetOptionalVisible={setOptionalVisible}
        onMoveOptionalItem={moveOptionalItem}
        onResetOptional={resetOptionalItems}
      />

      {!collapsed && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="تغییر اندازه سایدبار"
          aria-valuemin={SIDEBAR_WIDTH_MIN}
          aria-valuemax={SIDEBAR_WIDTH_MAX}
          aria-valuenow={Math.round(width)}
          tabIndex={0}
          title="تغییر اندازه سایدبار (دوبار کلیک: بازنشانی)"
          class={`absolute inset-y-0 end-0 z-10 hidden w-1.5 cursor-col-resize transition-colors hover:bg-border-strong focus-visible:bg-border-strong lg:block ${
            dragging ? 'bg-border-strong' : ''
          }`}
          onPointerDown={startResize}
          onKeyDown={onHandleKeyDown}
          onDblClick={() => applyWidth(SIDEBAR_WIDTH_DEFAULT)}
        />
      )}
    </aside>
  );
}

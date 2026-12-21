import SidebarHeader from './sidebar/SidebarHeader';
import SidebarSearchRow from './sidebar/SidebarSearchRow';
import SidebarTagSearch from './sidebar/SidebarTagSearch';
import SidebarQuickFilters from './sidebar/SidebarQuickFilters';
import SidebarRecents from './sidebar/SidebarRecents';
import SidebarAllTagsLink from './sidebar/SidebarAllTagsLink';
import SidebarFooter from './sidebar/SidebarFooter';
import type { FacetGroupView, FacetTagRef, SelectedFacets } from '../../lib/filters';
import type { ActiveQuickFilterId, QuickFilterId } from '../../lib/quick-filters';
import { GROUP_QUICK_FILTERS, GROUP_RECENTS, isGroupOpen } from '../../lib/prefs';

interface Props {
  groups: FacetGroupView[];
  selected: SelectedFacets;
  tagQuery: string;
  quickCounts: Record<QuickFilterId, number>;
  activeQuick: string[];
  allActive: boolean;
  totalProjects: number;
  recentItems: FacetTagRef[];
  topItems: FacetTagRef[];
  collapsed: boolean;
  drawerOpen: boolean;
  groupOpen: Record<string, boolean>;
  tagsHref: string;
  onOpenSearch: () => void;
  onApplyTag: (groupId: string, nodeId: string) => void;
  onRemoveRecent: (groupId: string, nodeId: string) => void;
  onToggleQuick: (id: ActiveQuickFilterId) => void;
  onToggleGroup: (groupId: string) => void;
  onSelectAll: () => void;
  onClose: () => void;
  homeHref: string;
  roadmapHref: string;
  sponsorsHref: string;
  submitHref: string;
  repoHref: string | null;
  contributingHref: string | null;
}

/**
 * Sidebar shell ("Sidebar lite"). Small section components are composed here
 * so Phase 2 Sidebar v2 items (collections, pins, update dots) can be added
 * without rewriting the shell; none of them are built yet.
 */
export default function Sidebar({
  groups,
  selected,
  tagQuery,
  quickCounts,
  activeQuick,
  allActive,
  totalProjects,
  recentItems,
  topItems,
  collapsed,
  drawerOpen,
  groupOpen,
  tagsHref,
  onOpenSearch,
  onApplyTag,
  onRemoveRecent,
  onToggleQuick,
  onToggleGroup,
  onSelectAll,
  onClose,
  homeHref,
  roadmapHref,
  sponsorsHref,
  submitHref,
  repoHref,
  contributingHref,
}: Props) {
  const asideClass = [
    'w-64 shrink-0 flex-col border-border bg-sidebar text-fg',
    drawerOpen ? 'fixed inset-y-0 end-0 z-40 flex border-s' : 'hidden',
    collapsed ? '' : 'md:sticky md:top-0 md:flex md:h-screen md:self-start md:border-s',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <aside id="app-sidebar" dir="rtl" class={asideClass} aria-label="فیلترها و دسترسی‌ها">
      <SidebarHeader homeHref={homeHref} onClose={onClose} />

      <div class="flex flex-1 flex-col gap-3.5 overflow-y-auto px-3 pb-4 pt-1">
        <SidebarSearchRow onOpenSearch={onOpenSearch} />
        <SidebarTagSearch
          groups={groups}
          selected={selected}
          externalQuery={tagQuery}
          onApplyTag={onApplyTag}
        />
        <SidebarQuickFilters
          counts={quickCounts}
          activeIds={activeQuick}
          allActive={allActive}
          totalProjects={totalProjects}
          open={isGroupOpen(groupOpen, GROUP_QUICK_FILTERS)}
          onToggleSection={() => onToggleGroup(GROUP_QUICK_FILTERS)}
          onSelectAll={onSelectAll}
          onToggle={onToggleQuick}
        />
        <SidebarRecents
          recentItems={recentItems}
          topItems={topItems}
          open={isGroupOpen(groupOpen, GROUP_RECENTS)}
          onToggleSection={() => onToggleGroup(GROUP_RECENTS)}
          onApplyTag={onApplyTag}
          onRemoveRecent={onRemoveRecent}
        />
        <SidebarAllTagsLink tagsHref={tagsHref} />
      </div>

      <SidebarFooter
        roadmapHref={roadmapHref}
        sponsorsHref={sponsorsHref}
        submitHref={submitHref}
        repoHref={repoHref}
        contributingHref={contributingHref}
      />
    </aside>
  );
}

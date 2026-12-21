import SidebarHeader from './sidebar/SidebarHeader';
import SidebarPrimaryNav, { type PrimaryNavId } from './sidebar/SidebarPrimaryNav';
import SidebarRecents from './sidebar/SidebarRecents';
import SidebarFooter from './sidebar/SidebarFooter';
import type { FacetTagRef } from '../../lib/filters';

interface Props {
  recentItems: FacetTagRef[];
  activePreset: PrimaryNavId | null;
  collapsed: boolean;
  drawerOpen: boolean;
  onOpenSearch: () => void;
  onOpenAllTags: () => void;
  onSelectAll: () => void;
  onSelectPersian: () => void;
  onSelectHot: () => void;
  onSelectSupport: () => void;
  onApplyTag: (groupId: string, nodeId: string) => void;
  onRemoveRecent: (groupId: string, nodeId: string) => void;
  onClose: () => void;
  homeHref: string;
  roadmapHref: string;
  sponsorsHref: string;
  submitHref: string;
  repoHref: string | null;
  contributingHref: string | null;
}

/**
 * Sidebar shell with exactly two flat sections: primary navigation and
 * visited/recents. No accordions and no auto-generated fallback rows.
 */
export default function Sidebar({
  recentItems,
  activePreset,
  collapsed,
  drawerOpen,
  onOpenSearch,
  onOpenAllTags,
  onSelectAll,
  onSelectPersian,
  onSelectHot,
  onSelectSupport,
  onApplyTag,
  onRemoveRecent,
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
    <aside id="app-sidebar" dir="rtl" class={asideClass} aria-label="دسترسی‌ها و اخیرها">
      <SidebarHeader homeHref={homeHref} onClose={onClose} />

      <div class="flex flex-1 flex-col gap-4 overflow-y-auto px-3 pb-4 pt-1">
        <SidebarPrimaryNav
          activePreset={activePreset}
          submitHref={submitHref}
          onOpenSearch={onOpenSearch}
          onSelectAll={onSelectAll}
          onSelectPersian={onSelectPersian}
          onSelectHot={onSelectHot}
          onSelectSupport={onSelectSupport}
        />
        <SidebarRecents
          recentItems={recentItems}
          onApplyTag={onApplyTag}
          onRemoveRecent={onRemoveRecent}
          onOpenAllTags={onOpenAllTags}
        />
      </div>

      <SidebarFooter
        roadmapHref={roadmapHref}
        sponsorsHref={sponsorsHref}
        repoHref={repoHref}
        contributingHref={contributingHref}
      />
    </aside>
  );
}

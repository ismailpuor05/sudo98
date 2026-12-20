import SidebarHeader from './sidebar/SidebarHeader';
import SidebarAllProjects from './sidebar/SidebarAllProjects';
import SidebarFacets from './sidebar/SidebarFacets';
import SidebarFooter from './sidebar/SidebarFooter';
import type { FacetGroupView, SelectedFacets } from '../../lib/filters';

interface Props {
  groups: FacetGroupView[];
  selected: SelectedFacets;
  labelQuery: string;
  totalProjects: number;
  collapsed: boolean;
  drawerOpen: boolean;
  onToggleFacet: (groupId: string, nodeId: string) => void;
  onClearFilters: () => void;
  onClose: () => void;
  homeHref: string;
  roadmapHref: string;
  sponsorsHref: string;
  submitHref: string;
  repoHref: string | null;
  contributingHref: string | null;
}

/**
 * Sidebar shell. Content is composed from small section components so Phase 2
 * Sidebar v2 sections can be inserted without rewriting the shell.
 */
export default function Sidebar({
  groups,
  selected,
  labelQuery,
  totalProjects,
  collapsed,
  drawerOpen,
  onToggleFacet,
  onClearFilters,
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
        <SidebarAllProjects
          count={totalProjects}
          active={Object.keys(selected).length === 0}
          onSelect={onClearFilters}
        />
        <SidebarFacets
          groups={groups}
          selected={selected}
          labelQuery={labelQuery}
          onToggle={onToggleFacet}
        />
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

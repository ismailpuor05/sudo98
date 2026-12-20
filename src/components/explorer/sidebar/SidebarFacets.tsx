import FacetGroup from './FacetGroup';
import type { FacetGroupView, SelectedFacets } from '../../../lib/filters';

interface Props {
  groups: FacetGroupView[];
  selected: SelectedFacets;
  labelQuery: string;
  onToggle: (groupId: string, nodeId: string) => void;
}

/**
 * Facet section. Kept separate from the sidebar shell so Phase 2 Sidebar v2
 * sections (collections, pinned tags, recents) can be added around it.
 */
export default function SidebarFacets({ groups, selected, labelQuery, onToggle }: Props) {
  if (groups.length === 0) {
    return <p class="px-2.5 text-xs text-fg-muted">تگی با این عبارت پیدا نشد.</p>;
  }

  return (
    <nav aria-label="فیلترها" class="flex flex-col gap-3.5">
      {groups.map((group) => (
        <FacetGroup
          key={group.group.id}
          group={group}
          selectedIds={selected[group.group.id] ?? []}
          labelQuery={labelQuery}
          onToggle={onToggle}
        />
      ))}
    </nav>
  );
}

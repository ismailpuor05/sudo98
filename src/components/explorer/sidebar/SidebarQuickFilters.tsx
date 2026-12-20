import {
  QUICK_FILTERS,
  type ActiveQuickFilterId,
  type QuickFilterId,
} from '../../../lib/quick-filters';
import { formatNumber } from '../../../lib/format';

interface Props {
  counts: Record<QuickFilterId, number>;
  activeIds: string[];
  allActive: boolean;
  totalProjects: number;
  onSelectAll: () => void;
  onToggle: (id: ActiveQuickFilterId) => void;
}

/**
 * "Main five" quick filters. Labels, order and matching rules come from
 * src/lib/quick-filters.ts so they can be swapped for collections later.
 */
export default function SidebarQuickFilters({
  counts,
  activeIds,
  allActive,
  totalProjects,
  onSelectAll,
  onToggle,
}: Props) {
  return (
    <section class="flex flex-col gap-1" aria-label="فیلترهای سریع">
      <h2 class="px-2.5 text-xs font-bold text-fg-muted">فیلترهای سریع</h2>

      <div class="flex flex-col gap-0.5">
        {QUICK_FILTERS.map((filter) => {
          const isAll = filter.id === 'all';
          const active = isAll ? allActive : activeIds.includes(filter.id);
          const count = isAll ? totalProjects : counts[filter.id];
          const disabled = !isAll && count === 0 && !active;

          return (
            <button
              key={filter.id}
              type="button"
              class={`flex items-center justify-between gap-2.5 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
                active
                  ? 'bg-accent-soft font-bold text-accent-text'
                  : 'text-fg-muted hover:bg-surface-hover hover:text-fg'
              } ${disabled ? 'cursor-not-allowed opacity-40' : ''}`}
              disabled={disabled}
              aria-pressed={active}
              onClick={() =>
                isAll ? onSelectAll() : onToggle(filter.id as ActiveQuickFilterId)
              }
            >
              <span class="min-w-0 truncate">{filter.label}</span>
              <span class="shrink-0 font-mono text-xs" dir="ltr">
                {formatNumber(count)}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

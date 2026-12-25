import { X } from 'lucide-preact';
import type { SelectedFacetChip } from '../../lib/filters';

interface Props {
  chips: SelectedFacetChip[];
  onRemove: (groupId: string, nodeId: string) => void;
  onClearAll: () => void;
}

/**
 * Chips for the selected facets in one slim, horizontally scrollable rail.
 * Clear-all stays pinned outside the rail so it is always reachable and the
 * topbar never grows into a wrapping second bar.
 */
export default function ActiveFilters({ chips, onRemove, onClearAll }: Props) {
  if (chips.length === 0) return null;

  return (
    <div
      class="flex min-w-0 items-center gap-2"
      role="group"
      aria-label="فیلترهای فعال"
    >
      <div class="filter-rail flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
        {chips.map((chip) => (
          <span
            key={`${chip.groupId}:${chip.nodeId}`}
            class="inline-flex h-6 shrink-0 items-center gap-1 rounded-full border border-border bg-surface-2 pe-1 ps-2 text-xs text-fg"
            title={`${chip.groupLabel}: ${chip.nodeLabel}`}
          >
            <span class="hidden shrink-0 text-fg-muted sm:inline">{chip.groupLabel}:</span>
            <span dir="auto" class="max-w-40 truncate">
              {chip.nodeLabel}
            </span>
            <button
              type="button"
              class="icon-btn h-5 w-5"
              title={`حذف فیلتر ${chip.nodeLabel}`}
              aria-label={`حذف فیلتر ${chip.nodeLabel}`}
              onClick={() => onRemove(chip.groupId, chip.nodeId)}
            >
              <X size={12} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </span>
        ))}
      </div>

      <button
        type="button"
        class="btn-outline h-6 shrink-0 whitespace-nowrap px-2"
        onClick={onClearAll}
      >
        پاک کردن همه
      </button>
    </div>
  );
}

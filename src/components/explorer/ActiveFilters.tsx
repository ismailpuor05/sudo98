import { X } from 'lucide-preact';
import type { SelectedFacetChip } from '../../lib/filters';

interface Props {
  chips: SelectedFacetChip[];
  onRemove: (groupId: string, nodeId: string) => void;
  onClearAll: () => void;
}

/** Chips for the selected facets, each removable, plus a clear-all action. */
export default function ActiveFilters({ chips, onRemove, onClearAll }: Props) {
  if (chips.length === 0) return null;

  return (
    <div class="flex flex-wrap items-center gap-1.5" aria-label="فیلترهای فعال">
      {chips.map((chip) => (
        <span
          key={`${chip.groupId}:${chip.nodeId}`}
          class="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 py-0.5 pe-1 ps-2.5 text-xs text-fg"
        >
          <span class="text-fg-muted">{chip.groupLabel}:</span>
          <span dir="auto">{chip.nodeLabel}</span>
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

      <button type="button" class="btn-outline h-7 px-2.5" onClick={onClearAll}>
        پاک کردن همه
      </button>
    </div>
  );
}

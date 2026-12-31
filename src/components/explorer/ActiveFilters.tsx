import { Clock, Flag, Heart, Languages, Layers, Search, Tag, X } from 'lucide-preact';
import { TagVisual } from '../TagVisual';
import type { SelectedFacetChip } from '../../lib/filters';

interface Props {
  chips: SelectedFacetChip[];
  onRemove: (groupId: string, nodeId: string) => void;
  onClearAll: () => void;
}

/** Special chip ids that are not taxonomy groups. */
const QUERY_GROUP_ID = 'query';
const COLLECTION_GROUP_ID = 'collection';
const QUICK_GROUP_ID = 'quick-filters';

function SpecialChipIcon({ groupId, nodeId }: { groupId: string; nodeId: string }) {
  let Icon: typeof Tag = Tag;
  if (groupId === QUERY_GROUP_ID) Icon = Search;
  else if (groupId === COLLECTION_GROUP_ID) Icon = Layers;
  else if (groupId === QUICK_GROUP_ID) {
    if (nodeId === 'recent') Icon = Clock;
    else if (nodeId === 'needs-support') Icon = Heart;
    else if (nodeId === 'iranian-made') Icon = Flag;
    else if (nodeId === 'full-persian') Icon = Languages;
  }

  return (
    <Icon size={12} strokeWidth={1.75} class="shrink-0 text-fg-muted" aria-hidden="true" />
  );
}

/**
 * Active-filter chips in the merged catalog toolbar. Chips wrap onto new lines
 * (no horizontal scrolling) and each chip carries the filter's own glyph plus
 * a remove button. «پاک کردن همه» appears only when two or more chips exist.
 */
export default function ActiveFilters({ chips, onRemove, onClearAll }: Props) {
  if (chips.length === 0) return null;

  const isSpecialChip = (chip: SelectedFacetChip) =>
    chip.groupId === QUERY_GROUP_ID ||
    chip.groupId === COLLECTION_GROUP_ID ||
    chip.groupId === QUICK_GROUP_ID;

  return (
    <div
      dir="rtl"
      class="flex min-w-0 flex-wrap items-center gap-1.5"
      role="group"
      aria-label="فیلترهای فعال"
    >
      {chips.map((chip) => (
        <span
          key={`${chip.groupId}:${chip.nodeId}`}
          class="inline-flex h-7 min-w-0 max-w-full shrink-0 items-center gap-1 rounded-full border border-border bg-surface-2 pe-1 ps-1.5 text-xs text-fg"
          title={`${chip.groupLabel}: ${chip.nodeLabel}`}
        >
          {isSpecialChip(chip) ? (
            <SpecialChipIcon groupId={chip.groupId} nodeId={chip.nodeId} />
          ) : (
            <TagVisual groupId={chip.groupId} nodeId={chip.nodeId} compact />
          )}
          <span class="hidden shrink-0 text-fg-muted sm:inline">{chip.groupLabel}:</span>
          <span dir="auto" class="min-w-0 max-w-40 truncate">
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

      {chips.length >= 2 && (
        <button
          type="button"
          class="btn-outline h-7 shrink-0 whitespace-nowrap px-2"
          onClick={onClearAll}
        >
          پاک کردن همه
        </button>
      )}
    </div>
  );
}

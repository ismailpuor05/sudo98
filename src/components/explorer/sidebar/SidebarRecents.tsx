import { X } from 'lucide-preact';
import type { FacetTagRef } from '../../../lib/filters';
import { formatNumber } from '../../../lib/format';

interface Props {
  recentItems: FacetTagRef[];
  topItems: FacetTagRef[];
  onApplyTag: (groupId: string, nodeId: string) => void;
  onRemoveRecent: (groupId: string, nodeId: string) => void;
}

/**
 * Recently applied tags (up to 5, removable). When there are none it falls
 * back to the most-populated tags by count — never random.
 */
export default function SidebarRecents({
  recentItems,
  topItems,
  onApplyTag,
  onRemoveRecent,
}: Props) {
  const showingRecents = recentItems.length > 0;
  const items = showingRecents ? recentItems : topItems;

  if (items.length === 0) return null;

  return (
    <section class="flex flex-col gap-1" aria-label={showingRecents ? 'اخیرها' : 'پرپروژه‌ترین‌ها'}>
      <h2 class="px-2.5 text-xs font-bold text-fg-muted">
        {showingRecents ? 'اخیرها' : 'پرپروژه‌ترین‌ها'}
      </h2>

      <div class="flex flex-col gap-0.5">
        {items.map((tag) => (
          <div key={`${tag.groupId}:${tag.nodeId}`} class="flex items-center gap-0.5">
            <button
              type="button"
              class="flex min-w-0 flex-1 items-center justify-between gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg"
              title={tag.label}
              onClick={() => onApplyTag(tag.groupId, tag.nodeId)}
            >
              <span class="min-w-0 truncate" dir="auto">
                {tag.label}
              </span>
              <span class="shrink-0 font-mono text-xs text-fg-muted" dir="ltr">
                {formatNumber(tag.count)}
              </span>
            </button>

            {showingRecents && (
              <button
                type="button"
                class="icon-btn h-6 w-6"
                title={`حذف ${tag.label} از اخیرها`}
                aria-label={`حذف ${tag.label} از اخیرها`}
                onClick={() => onRemoveRecent(tag.groupId, tag.nodeId)}
              >
                <X size={12} strokeWidth={1.75} aria-hidden="true" />
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

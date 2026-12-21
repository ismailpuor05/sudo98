import { Hash, X } from 'lucide-preact';
import type { FacetTagRef } from '../../../lib/filters';

interface Props {
  recentItems: FacetTagRef[];
  onApplyTag: (groupId: string, nodeId: string) => void;
  onRemoveRecent: (groupId: string, nodeId: string) => void;
  onOpenAllTags: () => void;
}

/**
 * Flat "اخیرها" section: only tags the user actually applied before, never an
 * auto-generated fallback. The bottom row opens the Command Palette on its
 * دسته‌ها tab, which doubles as the browse-all view.
 */
export default function SidebarRecents({
  recentItems,
  onApplyTag,
  onRemoveRecent,
  onOpenAllTags,
}: Props) {
  return (
    <section
      aria-label="اخیرها"
      class="flex flex-col gap-1 border-t border-border pt-3"
    >
      <h2 class="px-2.5 text-xs text-fg-muted">اخیرها</h2>

      {recentItems.length > 0 ? (
        <div class="flex flex-col gap-0.5">
          {recentItems.map((item) => (
            <div key={`${item.groupId}:${item.nodeId}`} class="group flex items-center gap-0.5">
              <button
                type="button"
                class="flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-md px-2.5 text-sm text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg"
                title={item.label}
                onClick={() => onApplyTag(item.groupId, item.nodeId)}
              >
                <Hash size={15} strokeWidth={1.75} class="shrink-0" aria-hidden="true" />
                <span class="truncate" dir="auto">
                  {item.label}
                </span>
              </button>
              <button
                type="button"
                class="icon-btn h-7 w-7 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100"
                title={`حذف ${item.label} از اخیرها`}
                aria-label={`حذف ${item.label} از اخیرها`}
                onClick={() => onRemoveRecent(item.groupId, item.nodeId)}
              >
                <X size={12} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p class="px-2.5 py-1.5 text-xs text-fg-muted">هنوز دسته‌ای بازدید نکرده‌ای</p>
      )}

      <button
        type="button"
        class="flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg"
        onClick={onOpenAllTags}
      >
        <Hash size={15} strokeWidth={1.75} class="shrink-0" aria-hidden="true" />
        <span>همه دسته‌ها</span>
      </button>
    </section>
  );
}

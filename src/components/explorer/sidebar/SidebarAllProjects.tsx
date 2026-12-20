import { LayoutGrid } from 'lucide-preact';
import { formatNumber } from '../../../lib/format';

interface Props {
  count: number;
  active: boolean;
  onSelect: () => void;
}

/**
 * Top summary row. Selecting it clears the facet filters so the whole catalog
 * is visible again (the search query is kept).
 */
export default function SidebarAllProjects({ count, active, onSelect }: Props) {
  return (
    <button
      type="button"
      class={`flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-sm font-bold transition-colors ${
        active
          ? 'bg-accent-soft text-fg'
          : 'text-fg-muted hover:bg-surface-hover hover:text-fg'
      }`}
      aria-pressed={active}
      onClick={onSelect}
    >
      <span class="flex items-center gap-2">
        <LayoutGrid size={15} strokeWidth={1.75} aria-hidden="true" />
        <span>همه پروژه‌ها</span>
      </span>
      <span class="font-mono text-xs text-fg-muted" dir="ltr">
        {formatNumber(count)}
      </span>
    </button>
  );
}

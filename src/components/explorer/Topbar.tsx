import { LayoutGrid, List, Shuffle } from 'lucide-preact';
import SidebarToggle from './SidebarToggle';
import ActiveFilters from './ActiveFilters';
import { formatNumber } from '../../lib/format';
import type { SelectedFacetChip, SortKey } from '../../lib/filters';

interface Props {
  homeHref: string;
  title: string;
  resultCount: number;
  sort: SortKey;
  onSortChange: (value: SortKey) => void;
  view: 'grid' | 'list';
  onViewChange: (value: 'grid' | 'list') => void;
  onRandom: () => void;
  canRandom: boolean;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  chips: SelectedFacetChip[];
  onRemoveChip: (groupId: string, nodeId: string) => void;
  onClearAllChips: () => void;
}

/**
 * Sticky merged catalog toolbar. Left: shared sidebar toggle, page title, result
 * count and active filter chips. Right: sort, view toggle and shuffle. Wraps on
 * narrow screens without horizontal scrolling; the first line keeps the shared
 * 48px header geometry so the sidebar toggle stays aligned with SidebarHeader.
 */
export default function Topbar({
  homeHref,
  title,
  resultCount,
  sort,
  onSortChange,
  view,
  onViewChange,
  onRandom,
  canRandom,
  sidebarCollapsed,
  onToggleSidebar,
  chips,
  onRemoveChip,
  onClearAllChips,
}: Props) {
  return (
    <header
      dir="ltr"
      class="sticky top-0 z-20 border-b border-border bg-canvas/90 backdrop-blur"
    >
      <div class="flex min-h-12 w-full min-w-0 flex-wrap items-start gap-x-2 gap-y-1.5 px-4 py-1.5">
        <div class="flex min-h-9 min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1.5">
          <SidebarToggle
            homeHref={homeHref}
            sidebarCollapsed={sidebarCollapsed}
            onToggleSidebar={onToggleSidebar}
          />

          <div class="flex min-w-0 items-center gap-2">
            <h1 dir="auto" class="truncate text-base font-bold text-fg">
              {title}
            </h1>
            <span
              role="status"
              aria-live="polite"
              aria-atomic="true"
              class="shrink-0 font-mono text-xs text-fg-muted"
              dir="auto"
            >
              {formatNumber(resultCount)} پروژه
            </span>
          </div>

          {chips.length > 0 && (
            <ActiveFilters
              chips={chips}
              onRemove={onRemoveChip}
              onClearAll={onClearAllChips}
            />
          )}
        </div>

        {/* RTL layout with flex-start packs the compact control group on the physical end. */}
        <div
          dir="rtl"
          class="me-auto flex min-h-9 min-w-0 max-w-full flex-wrap items-center justify-start gap-1.5"
        >
          <select
            id="sort-select"
            class="h-8 w-auto min-w-0 max-w-full rounded-md border border-border bg-surface px-2 text-xs text-fg"
            aria-label="مرتب‌سازی"
            value={sort}
            onChange={(event) =>
              onSortChange((event.target as HTMLSelectElement).value as SortKey)
            }
          >
            <option value="updated">تازه‌ترین آپدیت</option>
            <option value="added">تازه اضافه‌شده</option>
            <option value="stars">بیشترین استار</option>
            <option value="name">نام</option>
          </select>

          <div
            class="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-border bg-surface p-0.5"
            role="group"
            aria-label="حالت نمایش"
          >
            <button
              id="view-grid"
              type="button"
              class={`icon-btn h-7 w-7 ${view === 'grid' ? 'bg-surface-hover text-fg' : ''}`}
              title="گرید"
              aria-label="گرید"
              aria-pressed={view === 'grid'}
              onClick={() => onViewChange('grid')}
            >
              <LayoutGrid size={15} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              id="view-list"
              type="button"
              class={`icon-btn h-7 w-7 ${view === 'list' ? 'bg-surface-hover text-fg' : ''}`}
              title="لیست"
              aria-label="لیست"
              aria-pressed={view === 'list'}
              onClick={() => onViewChange('list')}
            >
              <List size={15} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>

          <button
            id="random-button"
            type="button"
            class="icon-btn h-8 w-8 disabled:cursor-not-allowed disabled:opacity-40"
            title="پروژه تصادفی"
            aria-label="پروژه تصادفی"
            disabled={!canRandom}
            onClick={onRandom}
          >
            <Shuffle size={16} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}

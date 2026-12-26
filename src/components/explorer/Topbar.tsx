import { LayoutGrid, List, Shuffle } from 'lucide-preact';
import SidebarToggle from './SidebarToggle';
import ActiveFilters from './ActiveFilters';
import { HEADER_OUTER, HEADER_ROW } from './layout';
import type { SelectedFacetChip, SortKey } from '../../lib/filters';

interface Props {
  homeHref: string;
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
 * Slim sticky toolbar. Search lives in the Command Palette, so the topbar
 * keeps one compact row by default (collapse toggle/brand at the same x/y as
 * SidebarHeader via shared HEADER_OUTER / HEADER_ROW + sort/view/random on the
 * end side). The single-line active chips rail only renders when at least one
 * query/filter chip exists, adding zero height otherwise.
 */
export default function Topbar({
  homeHref,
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
      class="sticky top-0 z-20 flex flex-col border-b border-border bg-canvas/90 backdrop-blur"
    >
      <div class={HEADER_OUTER}>
        <div class={HEADER_ROW}>
          <SidebarToggle
            homeHref={homeHref}
            sidebarCollapsed={sidebarCollapsed}
            onToggleSidebar={onToggleSidebar}
          />

          {/* RTL layout with flex-start packs the compact control group on the physical end. */}
          <div dir="rtl" class="flex min-w-0 flex-1 items-center justify-start gap-1.5">
            <select
              id="sort-select"
              class="h-8 min-w-0 rounded-md border border-border bg-surface px-2 text-xs text-fg"
              aria-label="مرتب‌سازی"
              value={sort}
              onChange={(event) =>
                onSortChange((event.target as HTMLSelectElement).value as SortKey)
              }
            >
              <option value="updated">تازه‌ترین آپدیت</option>
              <option value="stars">بیشترین استار</option>
              <option value="name">نام</option>
            </select>

            <div
              class="inline-flex items-center gap-0.5 rounded-md border border-border bg-surface p-0.5"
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
      </div>

      {/* Fixed-height rail: the header never grows or shifts cards when active
          filters appear or disappear. */}
      <div
        dir="rtl"
        class="flex h-8 min-w-0 shrink-0 items-center border-t border-border px-4"
      >
        {chips.length > 0 && (
          <ActiveFilters chips={chips} onRemove={onRemoveChip} onClearAll={onClearAllChips} />
        )}
      </div>
    </header>
  );
}

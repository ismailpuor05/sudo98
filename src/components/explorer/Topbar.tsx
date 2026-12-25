import { LayoutGrid, List, Menu, PanelLeftOpen, Shuffle } from 'lucide-preact';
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
          <button
            type="button"
            class={`icon-btn h-8 w-8 ${sidebarCollapsed ? 'inline-flex' : 'inline-flex lg:hidden'}`}
            onClick={onToggleSidebar}
            title="باز و بسته کردن سایدبار (Ctrl+B)"
            aria-label="باز و بسته کردن سایدبار (Ctrl+B)"
          >
            <Menu size={17} strokeWidth={1.75} class="lg:hidden" aria-hidden="true" />
            <PanelLeftOpen
              size={17}
              strokeWidth={1.75}
              class="hidden lg:block"
              aria-hidden="true"
            />
          </button>

          {/* When the sidebar is collapsed on desktop, surface the plain brand here. */}
          {sidebarCollapsed && (
            <a
              href={homeHref}
              dir="ltr"
              class="hidden font-mono text-base font-bold text-fg lg:inline-flex"
            >
              sudo98
            </a>
          )}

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

      {/* Only rendered when active; no empty row height when no chips exist. */}
      {chips.length > 0 && (
        <div dir="rtl" class="min-w-0 border-t border-border px-4 py-1">
          <ActiveFilters chips={chips} onRemove={onRemoveChip} onClearAll={onClearAllChips} />
        </div>
      )}
    </header>
  );
}

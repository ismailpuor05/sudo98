import { LayoutGrid, List, Menu, PanelLeftOpen, Shuffle } from 'lucide-preact';
import ThemeToggle from '../ThemeToggle';
import ActiveFilters from './ActiveFilters';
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
 * Quiet sticky toolbar. Search lives in the Command Palette, so the topbar
 * only keeps the collapse toggle/brand, end-aligned view controls and the
 * active query/filter chips (including a clear chip for an active search).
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
      class="sticky top-0 z-20 flex flex-col gap-2 border-b border-border bg-canvas/90 px-4 py-2.5 backdrop-blur"
    >
      <div class="flex items-center gap-2.5">
        <button
          type="button"
          class={`icon-btn ${sidebarCollapsed ? 'inline-flex' : 'inline-flex md:hidden'}`}
          onClick={onToggleSidebar}
          title="باز و بسته کردن سایدبار (Ctrl+B)"
          aria-label="باز و بسته کردن سایدبار (Ctrl+B)"
        >
          <Menu size={17} strokeWidth={1.75} class="md:hidden" aria-hidden="true" />
          <PanelLeftOpen size={17} strokeWidth={1.75} class="hidden md:block" aria-hidden="true" />
        </button>

        {/* When the sidebar is collapsed on desktop, surface the plain brand here. */}
        {sidebarCollapsed && (
          <a
            href={homeHref}
            dir="ltr"
            class="hidden font-mono text-base font-bold text-fg md:inline-flex"
          >
            sudo98
          </a>
        )}

        {/* RTL layout with flex-start packs the control group on the physical end. */}
        <div dir="rtl" class="flex min-w-0 flex-1 flex-wrap items-center justify-start gap-2">
          <select
            id="sort-select"
            class="h-9 rounded-md border border-border bg-surface px-2.5 text-sm text-fg"
            aria-label="مرتب‌سازی"
            value={sort}
            onChange={(event) => onSortChange((event.target as HTMLSelectElement).value as SortKey)}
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
              class={`icon-btn h-8 w-8 ${view === 'grid' ? 'bg-surface-hover text-fg' : ''}`}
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
              class={`icon-btn h-8 w-8 ${view === 'list' ? 'bg-surface-hover text-fg' : ''}`}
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
            class="icon-btn disabled:cursor-not-allowed disabled:opacity-40"
            title="پروژه تصادفی"
            aria-label="پروژه تصادفی"
            disabled={!canRandom}
            onClick={onRandom}
          >
            <Shuffle size={16} strokeWidth={1.75} aria-hidden="true" />
          </button>

          <ThemeToggle />
        </div>
      </div>

      {/* Active search query, facets and quick filters stay visible while scrolling. */}
      {chips.length > 0 && (
        <div dir="rtl" class="min-w-0">
          <ActiveFilters chips={chips} onRemove={onRemoveChip} onClearAll={onClearAllChips} />
        </div>
      )}
    </header>
  );
}

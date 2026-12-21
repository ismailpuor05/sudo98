import { LayoutGrid, List, Menu, PanelLeftOpen, Search, Shuffle } from 'lucide-preact';
import ThemeToggle from '../ThemeToggle';
import ActiveFilters from './ActiveFilters';
import type { SelectedFacetChip, SortKey } from '../../lib/filters';

interface Props {
  homeHref: string;
  query: string;
  onQueryChange: (value: string) => void;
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
 * Quiet sticky toolbar. Search, sort, view and random are wired in Step 2b;
 * URL sync and the Ctrl+K shortcut belong to Explorer. The shortcut hint lives
 * in the sidebar's "جستجو" row, so the search input only keeps logical padding
 * for its start icon and the native clear control.
 */
export default function Topbar({
  homeHref,
  query,
  onQueryChange,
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

      <div dir="rtl" class="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        <div class="relative flex min-w-0 flex-1 basis-56 items-center">
          <span class="pointer-events-none absolute start-3 flex items-center text-fg-muted">
            <Search size={15} strokeWidth={1.75} aria-hidden="true" />
          </span>
          <input
            id="search-input"
            type="search"
            class="input h-9 ps-9 pe-8"
            placeholder="جست‌وجو در نام، توضیح، جایگزین..."
            aria-label="جست‌وجو"
            aria-keyshortcuts="Control+K"
            value={query}
            onInput={(event) => onQueryChange((event.target as HTMLInputElement).value)}
          />
        </div>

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

      {/* Selected facets and quick filters stay visible in the sticky top bar. */}
      {chips.length > 0 && (
        <div dir="rtl" class="min-w-0">
          <ActiveFilters chips={chips} onRemove={onRemoveChip} onClearAll={onClearAllChips} />
        </div>
      )}
    </header>
  );
}

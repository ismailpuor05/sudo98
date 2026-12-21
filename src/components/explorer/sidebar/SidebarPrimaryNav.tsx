import { Flame, HeartHandshake, LayoutGrid, Plus, Search, Sparkles } from 'lucide-preact';

export type PrimaryNavId = 'all' | 'persian' | 'hot' | 'support';

interface Props {
  activePreset: PrimaryNavId | null;
  submitHref: string;
  onOpenSearch: () => void;
  onSelectAll: () => void;
  onSelectPersian: () => void;
  onSelectHot: () => void;
  onSelectSupport: () => void;
}

const rowBase = 'group flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors';
const idleRow = 'text-fg-muted hover:bg-surface-hover hover:text-fg';
const activeRow = 'bg-surface-hover text-fg';

/** Flat primary navigation rows; every row has one lucide icon and one job. */
export default function SidebarPrimaryNav({
  activePreset,
  submitHref,
  onOpenSearch,
  onSelectAll,
  onSelectPersian,
  onSelectHot,
  onSelectSupport,
}: Props) {
  return (
    <nav dir="ltr" aria-label="دسترسی سریع" class="flex flex-col gap-0.5">
      <button
        type="button"
        class={`${rowBase} ${idleRow}`}
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K"
        title="جستجو (Ctrl+K)"
        onClick={onOpenSearch}
      >
        <Search size={16} strokeWidth={1.75} class="shrink-0" aria-hidden="true" />
        <span dir="auto">جستجو</span>
        <kbd
          class="kbd-key ms-auto opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
          dir="ltr"
          aria-hidden="true"
        >
          Ctrl+K
        </kbd>
      </button>

      <a href={submitHref} class={`${rowBase} ${idleRow}`}>
        <Plus size={16} strokeWidth={1.75} class="shrink-0" aria-hidden="true" />
        <span dir="auto">ثبت پروژه</span>
      </a>

      <button
        type="button"
        class={`${rowBase} ${activePreset === 'all' ? activeRow : idleRow}`}
        aria-pressed={activePreset === 'all'}
        onClick={onSelectAll}
      >
        <LayoutGrid size={16} strokeWidth={1.75} class="shrink-0" aria-hidden="true" />
        <span dir="auto">همه پروژه‌ها</span>
      </button>

      <button
        type="button"
        class={`${rowBase} ${activePreset === 'persian' ? activeRow : idleRow}`}
        aria-pressed={activePreset === 'persian'}
        onClick={onSelectPersian}
      >
        <Sparkles size={16} strokeWidth={1.75} class="shrink-0" aria-hidden="true" />
        <span dir="auto">برترین‌های فارسی</span>
      </button>

      <button
        type="button"
        class={`${rowBase} ${activePreset === 'hot' ? activeRow : idleRow}`}
        aria-pressed={activePreset === 'hot'}
        onClick={onSelectHot}
      >
        <Flame size={16} strokeWidth={1.75} class="shrink-0" aria-hidden="true" />
        <span dir="auto">داغ‌های امروز</span>
      </button>

      <button
        type="button"
        class={`${rowBase} ${activePreset === 'support' ? activeRow : idleRow}`}
        aria-pressed={activePreset === 'support'}
        onClick={onSelectSupport}
      >
        <HeartHandshake size={16} strokeWidth={1.75} class="shrink-0" aria-hidden="true" />
        <span dir="auto">نیاز به حمایت</span>
      </button>
    </nav>
  );
}

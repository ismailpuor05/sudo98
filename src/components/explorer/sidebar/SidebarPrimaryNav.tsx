import { Flame, HeartHandshake, LayoutGrid, Plus, Search, Sparkles } from 'lucide-preact';

export type PrimaryNavId = 'all' | 'persian' | 'hot' | 'support';

interface Props {
  activePreset: PrimaryNavId | null;
  submitHref: string;
  showPersian: boolean;
  showHot: boolean;
  showSupport: boolean;
  onOpenSearch: () => void;
  onSelectAll: () => void;
  onSelectPersian: () => void;
  onSelectHot: () => void;
  onSelectSupport: () => void;
  /**
   * When provided, preset rows become real catalog anchors. Home leaves this
   * unset so rows filter in place instead of reloading the page.
   */
  presetHrefs?: Partial<Record<PrimaryNavId, string>>;
}

const rowBase = 'group flex h-10 w-full items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors';
const idleRow = 'text-sidebar-fg hover:bg-surface-hover';
const activeRow = 'bg-sidebar-active text-sidebar-fg';

const presetIcons = {
  all: LayoutGrid,
  persian: Sparkles,
  hot: Flame,
  support: HeartHandshake,
} as const;

interface PresetRowProps {
  id: PrimaryNavId;
  label: string;
  active: boolean;
  href?: string;
  onClick: () => void;
}

function PresetRow({ id, label, active, href, onClick }: PresetRowProps) {
  const className = `${rowBase} ${active ? activeRow : idleRow}`;
  const Icon = presetIcons[id];
  const content = (
    <>
      <Icon
        size={20}
        strokeWidth={1.75}
        class={`shrink-0 ${active ? 'text-sidebar-active-icon' : ''}`}
        aria-hidden="true"
      />
      <span dir="auto">{label}</span>
    </>
  );

  if (href) {
    return (
      <a
        href={href}
        class={className}
        aria-current={active ? 'page' : undefined}
        data-preset={id}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      type="button"
      class={className}
      aria-pressed={active}
      data-preset={id}
      onClick={onClick}
    >
      {content}
    </button>
  );
}

/** Flat primary navigation rows; every row has one lucide icon and one job. */
export default function SidebarPrimaryNav({
  activePreset,
  submitHref,
  showPersian,
  showHot,
  showSupport,
  onOpenSearch,
  onSelectAll,
  onSelectPersian,
  onSelectHot,
  onSelectSupport,
  presetHrefs,
}: Props) {
  const iconClass = 'shrink-0';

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
        <Search size={20} strokeWidth={1.75} class={iconClass} aria-hidden="true" />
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
        <Plus size={20} strokeWidth={1.75} class={iconClass} aria-hidden="true" />
        <span dir="auto">ثبت پروژه</span>
      </a>

      <PresetRow
        id="all"
        label="همه پروژه‌ها"
        active={activePreset === 'all'}
        href={presetHrefs?.all}
        onClick={onSelectAll}
      />

      {showPersian && (
        <PresetRow
          id="persian"
          label="برترین‌های فارسی"
          active={activePreset === 'persian'}
          href={presetHrefs?.persian}
          onClick={onSelectPersian}
        />
      )}

      {showHot && (
        <PresetRow
          id="hot"
          label="داغ‌های امروز"
          active={activePreset === 'hot'}
          href={presetHrefs?.hot}
          onClick={onSelectHot}
        />
      )}

      {showSupport && (
        <PresetRow
          id="support"
          label="نیاز به حمایت"
          active={activePreset === 'support'}
          href={presetHrefs?.support}
          onClick={onSelectSupport}
        />
      )}
    </nav>
  );
}

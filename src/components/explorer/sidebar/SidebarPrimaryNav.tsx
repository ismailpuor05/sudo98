import { Flame, HeartHandshake, LayoutGrid, Plus, Search, Sparkles } from 'lucide-preact';
import type { ComponentChildren } from 'preact';

export type PrimaryNavId = 'all' | 'persian' | 'hot' | 'support';

interface Props {
  activePreset: PrimaryNavId | null;
  submitHref: string;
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

const rowBase = 'group flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors';
const idleRow = 'text-fg-muted hover:bg-surface-hover hover:text-fg';
const activeRow = 'bg-surface-hover text-fg';

interface PresetRowProps {
  id: PrimaryNavId;
  label: string;
  icon: ComponentChildren;
  active: boolean;
  href?: string;
  onClick: () => void;
}

function PresetRow({ id, label, icon, active, href, onClick }: PresetRowProps) {
  const className = `${rowBase} ${active ? activeRow : idleRow}`;
  const content = (
    <>
      {icon}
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
        <Search size={16} strokeWidth={1.75} class={iconClass} aria-hidden="true" />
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
        <Plus size={16} strokeWidth={1.75} class={iconClass} aria-hidden="true" />
        <span dir="auto">ثبت پروژه</span>
      </a>

      <PresetRow
        id="all"
        label="همه پروژه‌ها"
        icon={<LayoutGrid size={16} strokeWidth={1.75} class={iconClass} aria-hidden="true" />}
        active={activePreset === 'all'}
        href={presetHrefs?.all}
        onClick={onSelectAll}
      />

      <PresetRow
        id="persian"
        label="برترین‌های فارسی"
        icon={<Sparkles size={16} strokeWidth={1.75} class={iconClass} aria-hidden="true" />}
        active={activePreset === 'persian'}
        href={presetHrefs?.persian}
        onClick={onSelectPersian}
      />

      <PresetRow
        id="hot"
        label="داغ‌های امروز"
        icon={<Flame size={16} strokeWidth={1.75} class={iconClass} aria-hidden="true" />}
        active={activePreset === 'hot'}
        href={presetHrefs?.hot}
        onClick={onSelectHot}
      />

      <PresetRow
        id="support"
        label="نیاز به حمایت"
        icon={
          <HeartHandshake size={16} strokeWidth={1.75} class={iconClass} aria-hidden="true" />
        }
        active={activePreset === 'support'}
        href={presetHrefs?.support}
        onClick={onSelectSupport}
      />
    </nav>
  );
}

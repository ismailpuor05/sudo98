import { Search } from 'lucide-preact';

interface Props {
  onOpenSearch: () => void;
}

/**
 * Claude-style "Search" row at the top of the sidebar. RTL so the icon and
 * label align on the right like the other sidebar rows; the Ctrl+K hint sits
 * at the far end (`ms-auto`). The hint is always in the layout (opacity only),
 * so revealing it on hover/focus never shifts anything.
 */
export default function SidebarSearchRow({ onOpenSearch }: Props) {
  return (
    <button
      type="button"
      dir="rtl"
      class="group flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg"
      aria-keyshortcuts="Control+K"
      title="جستجو (Ctrl+K)"
      onClick={onOpenSearch}
    >
      <Search size={15} strokeWidth={1.75} aria-hidden="true" />
      <span>جستجو</span>
      <kbd
        class="kbd-key ms-auto opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
        aria-hidden="true"
      >
        Ctrl+K
      </kbd>
    </button>
  );
}

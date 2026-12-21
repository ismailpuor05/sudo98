import { Search } from 'lucide-preact';

interface Props {
  onOpenSearch: () => void;
}

/**
 * Claude-style "Search" row at the top of the sidebar. Kept LTR so the icon
 * sits on the left, the label next to it and the Ctrl+K hint at the far right
 * edge. The hint is always in the layout (opacity only), so revealing it on
 * hover/focus never shifts anything.
 */
export default function SidebarSearchRow({ onOpenSearch }: Props) {
  return (
    <button
      type="button"
      dir="ltr"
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

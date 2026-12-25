import { Menu, PanelLeftOpen } from 'lucide-preact';

interface Props {
  homeHref: string;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
}

/**
 * Shared sidebar reopen control. On mobile it opens the drawer; on desktop it
 * is hidden while the sidebar is open and appears beside the compact brand
 * when collapsed, at the same coordinates as the sidebar's close button.
 */
export default function SidebarToggle({
  homeHref,
  sidebarCollapsed,
  onToggleSidebar,
}: Props) {
  return (
    <>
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

      {sidebarCollapsed && (
        <a
          href={homeHref}
          dir="ltr"
          class="hidden font-mono text-base font-bold text-fg lg:inline-flex"
        >
          sudo98
        </a>
      )}
    </>
  );
}

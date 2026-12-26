import { Menu, PanelLeftOpen } from 'lucide-preact';

interface Props {
  homeHref: string;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  /** Project header variant: "sudo98 /" link in collapsed/drawer mode. */
  slashBrand?: boolean;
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
  slashBrand = false,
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

      {slashBrand ? (
        <a
          href={homeHref}
          dir="ltr"
          title="بازگشت به صفحهٔ اصلی"
          class={`${
            sidebarCollapsed ? 'inline-flex' : 'inline-flex lg:hidden'
          } -ms-1 shrink-0 items-center gap-1 font-mono text-sm font-bold text-fg transition-colors hover:underline`}
        >
          <span>sudo98</span>
          <span class="font-normal text-fg-muted" aria-hidden="true">
            /
          </span>
        </a>
      ) : (
        sidebarCollapsed && (
          <a
            href={homeHref}
            dir="ltr"
            class="-ms-1 hidden font-mono text-base font-bold text-fg lg:inline-flex"
          >
            sudo98
          </a>
        )
      )}
    </>
  );
}

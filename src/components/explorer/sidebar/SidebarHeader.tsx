import { PanelLeftClose, X } from 'lucide-preact';
import { HEADER_OUTER, HEADER_ROW } from '../layout';

interface Props {
  homeHref: string;
  onClose: () => void;
}

/**
 * Brand and toggle. Toggle sits first and shares HEADER_OUTER / HEADER_ROW
 * with the reopen control in Topbar, so Ctrl+B / click never shifts pixels.
 * The brand stays LTR so `sudo98` is never mirrored; a negative start margin
 * tucks the text closer to the toggle without moving the toggle itself.
 */
export default function SidebarHeader({ homeHref, onClose }: Props) {
  return (
    <div dir="ltr" class={`${HEADER_OUTER} shrink-0`}>
      <div class={HEADER_ROW}>
        <button
          type="button"
          class="icon-btn h-8 w-8"
          onClick={onClose}
          title="بستن سایدبار (Ctrl+B)"
          aria-label="بستن سایدبار (Ctrl+B)"
        >
          <PanelLeftClose size={17} strokeWidth={1.75} class="hidden lg:block" aria-hidden="true" />
          <X size={17} strokeWidth={1.75} class="lg:hidden" aria-hidden="true" />
        </button>
        <a
          href={homeHref}
          dir="ltr"
          class="-ms-1 inline-flex items-center font-mono text-base font-bold text-sidebar-fg"
        >
          sudo98
        </a>
      </div>
    </div>
  );
}

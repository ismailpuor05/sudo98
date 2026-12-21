import { PanelLeftClose, X } from 'lucide-preact';

interface Props {
  homeHref: string;
  onClose: () => void;
}

/**
 * Brand and toggle. Toggle sits first (same px-4 py-1.5 outer padding, h-9
 * row and h-8 w-8 button box as the reopen control in Topbar) so Ctrl+B /
 * click never shifts pixels. The brand stays LTR so `sudo98` is never mirrored.
 */
export default function SidebarHeader({ homeHref, onClose }: Props) {
  return (
    <div dir="ltr" class="px-4 py-1.5">
      <div class="flex h-9 items-center gap-2.5">
        <button
          type="button"
          class="icon-btn h-8 w-8"
          onClick={onClose}
          title="بستن سایدبار (Ctrl+B)"
          aria-label="بستن سایدبار (Ctrl+B)"
        >
          <PanelLeftClose size={17} strokeWidth={1.75} class="hidden md:block" aria-hidden="true" />
          <X size={17} strokeWidth={1.75} class="md:hidden" aria-hidden="true" />
        </button>
        <a
          href={homeHref}
          dir="ltr"
          class="font-mono text-base font-bold text-fg"
        >
          sudo98
        </a>
      </div>
    </div>
  );
}

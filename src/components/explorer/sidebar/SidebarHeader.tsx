import { PanelLeftClose, X } from 'lucide-preact';

interface Props {
  homeHref: string;
  onClose: () => void;
}

/** Brand and close control. The brand stays LTR so `sudo98` is never mirrored. */
export default function SidebarHeader({ homeHref, onClose }: Props) {
  return (
    <div dir="ltr" class="flex items-center justify-between gap-2 px-3 pb-2 pt-3">
      <a
        href={homeHref}
        dir="ltr"
        class="inline-flex items-center gap-2 font-mono text-base font-bold text-fg"
      >
        <span class="inline-flex items-center justify-center rounded-md bg-accent px-1.5 py-0.5 font-mono text-xs font-bold text-on-accent">
          $_
        </span>
        <span>sudo98</span>
      </a>
      <button
        type="button"
        class="icon-btn"
        onClick={onClose}
        title="بستن سایدبار (Ctrl+B)"
        aria-label="بستن سایدبار (Ctrl+B)"
      >
        <PanelLeftClose size={17} strokeWidth={1.75} class="hidden md:block" aria-hidden="true" />
        <X size={17} strokeWidth={1.75} class="md:hidden" aria-hidden="true" />
      </button>
    </div>
  );
}

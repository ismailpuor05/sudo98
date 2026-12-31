import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import type { ProjectBadgeItem } from './ProjectBadges';

interface Props {
  badge: ProjectBadgeItem;
  anchor: HTMLElement;
  description: string;
  panelRef: { current: HTMLDivElement | null };
  onClose: () => void;
  onPointerEnter: () => void;
  onPointerLeave: () => void;
}

interface PopoverPosition {
  left: number;
  top: number;
  width: number;
  maxHeight: number;
}

const VIEWPORT_MARGIN = 8;
const POPOVER_GAP = 6;
const POPOVER_WIDTH = 240;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, max));
}

/**
 * Shared badge popover, portaled to body with fixed viewport coordinates so
 * cards/rows cannot clip it. Placement flips above or below the icon and is
 * clamped inside the viewport; Escape, outside taps and focus loss close it.
 */
export default function ProjectBadgePopover({
  badge,
  anchor,
  description,
  panelRef,
  onClose,
  onPointerEnter,
  onPointerLeave,
}: Props) {
  const [position, setPosition] = useState<PopoverPosition | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useLayoutEffect(() => {
    const updatePosition = () => {
      const panel = panelRef.current;
      if (!panel) return;

      const width = Math.min(
        POPOVER_WIDTH,
        Math.max(0, window.innerWidth - VIEWPORT_MARGIN * 2),
      );
      const maxHeight = Math.max(
        0,
        window.innerHeight - VIEWPORT_MARGIN * 2,
      );
      panel.style.width = `${width}px`;
      panel.style.maxHeight = `${maxHeight}px`;

      const rect = anchor.getBoundingClientRect();
      const height = panel.offsetHeight;
      const left = clamp(
        rect.left + rect.width / 2 - width / 2,
        VIEWPORT_MARGIN,
        Math.max(VIEWPORT_MARGIN, window.innerWidth - width - VIEWPORT_MARGIN),
      );
      let top = rect.bottom + POPOVER_GAP;
      if (top + height > window.innerHeight - VIEWPORT_MARGIN) {
        top = rect.top - height - POPOVER_GAP;
      }
      top = clamp(
        top,
        VIEWPORT_MARGIN,
        Math.max(VIEWPORT_MARGIN, window.innerHeight - height - VIEWPORT_MARGIN),
      );

      setPosition({ left, top, width, maxHeight });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [anchor, panelRef]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (anchor.contains(event.target)) return;
      if (panelRef.current?.contains(event.target)) return;
      closeRef.current();
    };

    const onFocusIn = (event: FocusEvent) => {
      if (!(event.target instanceof Node)) return;
      if (anchor.contains(event.target)) return;
      if (panelRef.current?.contains(event.target)) return;
      closeRef.current();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Escape') return;
      event.stopPropagation();
      closeRef.current();
    };

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('focusin', onFocusIn, true);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('focusin', onFocusIn, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [anchor, panelRef]);

  if (typeof document === 'undefined') return null;

  const panel = (
    <div
      ref={panelRef}
      role="dialog"
      aria-label={badge.label}
      dir="rtl"
      data-badge-popover={badge.id}
      class="fixed z-[60] flex flex-col gap-1.5 overflow-y-auto rounded-md border border-border-strong bg-surface p-2.5 text-start text-xs shadow-panel"
      style={{
        left: position ? `${position.left}px` : '0px',
        top: position ? `${position.top}px` : '0px',
        width: position ? `${position.width}px` : `${POPOVER_WIDTH}px`,
        maxHeight: position ? `${position.maxHeight}px` : undefined,
        visibility: position ? 'visible' : 'hidden',
      }}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      <span dir="ltr" class="shrink-0 font-bold text-fg">
        {badge.label}
      </span>
      <p dir="auto" class="text-xs leading-relaxed text-fg-muted">
        {description}
      </p>
      {badge.href && (
        <a
          href={badge.href}
          class="w-fit text-xs text-accent-text transition-colors hover:text-link-hover hover:underline"
          onClick={() => closeRef.current()}
        >
          دیدن همه
        </a>
      )}
    </div>
  );

  return createPortal(panel, document.body);
}

import { useEffect, useRef, useState } from 'preact/hooks';
import { ArrowLeft, GripVertical, RotateCcw } from 'lucide-preact';
import type { SidebarItemDefinition } from '../../../lib/sidebar-items';
import { isSidebarItemVisible } from '../../../lib/sidebar-prefs';

interface Props {
  items: readonly SidebarItemDefinition[];
  hiddenItems: readonly string[];
  onSetVisible: (itemId: string, visible: boolean) => void;
  onMoveItem: (itemId: string, toIndex: number) => void;
  onReset: () => void;
  /** Present for the mobile overlay; rendered as the top «بازگشت» row. */
  onBack?: () => void;
}

interface DragSnapshot {
  id: string;
  pointerId: number;
  handle: HTMLElement;
  rows: { id: string; top: number; height: number }[];
}

/**
 * Sidebar customization list: every sidebar item (primary rows, optional
 * presets and all collections including empty ones) with native checkboxes
 * and one shared pointer/keyboard drag handle per row. Every row can be
 * hidden or reordered; no drag-and-drop library is used.
 */
export default function SidebarCustomizePanel({
  items,
  hiddenItems,
  onSetVisible,
  onMoveItem,
  onReset,
  onBack,
}: Props) {
  const listRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragSnapshot | null>(null);
  const finishDragRef = useRef<(() => void) | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const firstItemId = items[0]?.id;

  useEffect(() => () => finishDragRef.current?.(), []);

  const endDrag = () => {
    const drag = dragRef.current;
    if (drag) {
      try {
        if (drag.handle.hasPointerCapture(drag.pointerId)) {
          drag.handle.releasePointerCapture(drag.pointerId);
        }
      } catch {
        /* pointer capture may already be released */
      }
    }
    dragRef.current = null;
    finishDragRef.current = null;
    setDraggingId(null);
  };

  const startDrag = (event: PointerEvent, itemId: string) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    finishDragRef.current?.();

    const handle = event.currentTarget as HTMLElement;
    const rows = Array.from(
      listRef.current?.querySelectorAll<HTMLElement>('[data-sidebar-customize-id]') ?? [],
    ).map((row) => {
      const rect = row.getBoundingClientRect();
      return {
        id: row.dataset.sidebarCustomizeId ?? '',
        top: rect.top,
        height: rect.height,
      };
    });

    const snapshot: DragSnapshot = {
      id: itemId,
      pointerId: event.pointerId,
      handle,
      rows,
    };
    dragRef.current = snapshot;
    setDraggingId(itemId);

    try {
      handle.setPointerCapture(event.pointerId);
    } catch {
      /* pointer capture is an optional enhancement */
    }

    const onMove = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== snapshot.pointerId) return;
      let target = 0;
      for (const row of snapshot.rows) {
        if (row.id === snapshot.id) continue;
        if (moveEvent.clientY > row.top + row.height / 2) target += 1;
      }
      onMoveItem(snapshot.id, target);
    };

    const finish = (finishEvent?: PointerEvent) => {
      if (finishEvent && finishEvent.pointerId !== snapshot.pointerId) return;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      if (dragRef.current === snapshot) endDrag();
    };

    finishDragRef.current = () => finish();
    // Window listeners keep the drag alive even if reordering moves the handle
    // node in the DOM and releases pointer capture.
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  };

  const onHandleKeyDown = (event: KeyboardEvent, itemId: string) => {
    if (event.code !== 'ArrowUp' && event.code !== 'ArrowDown') return;
    event.preventDefault();
    const from = items.findIndex((item) => item.id === itemId);
    const to = from + (event.code === 'ArrowUp' ? -1 : 1);
    if (from === -1 || to < 0 || to >= items.length) return;
    onMoveItem(itemId, to);
    requestAnimationFrame(() => {
      const handle = listRef.current?.querySelector<HTMLElement>(
        `[data-sidebar-drag-handle="${itemId}"]`,
      );
      handle?.focus();
    });
  };

  return (
    <div
      id="sidebar-customize-panel"
      dir="ltr"
      role="group"
      aria-label="سایدبار"
      class="flex min-w-0 flex-col gap-0.5"
    >
      {onBack && (
        <div class="flex items-center px-1 py-1">
          <button
            type="button"
            class="icon-btn h-7 w-7 text-sidebar-fg"
            title="بازگشت"
            aria-label="بازگشت"
            onClick={onBack}
          >
            <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      )}

      <div ref={listRef} class="flex flex-col gap-0.5">
        {items.map((item) => {
          const visible = isSidebarItemVisible(hiddenItems, item.id);
          const dragging = draggingId === item.id;
          return (
            <div
              key={item.id}
              data-sidebar-customize-id={item.id}
              class={`flex items-center gap-1 rounded-md pe-1 transition-colors ${
                dragging ? 'bg-surface-hover' : 'hover:bg-surface-hover'
              }`}
            >
              <label class="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 py-1.5 ps-2.5 text-sm">
                <input
                  type="checkbox"
                  data-customize-first={item.id === firstItemId ? 'true' : undefined}
                  class="h-4 w-4 shrink-0 accent-accent"
                  checked={visible}
                  onChange={(event) => onSetVisible(item.id, event.currentTarget.checked)}
                />
                <span
                  dir="auto"
                  class={`min-w-0 flex-1 truncate ${
                    item.empty ? 'text-fg-muted' : 'text-sidebar-fg'
                  }`}
                >
                  {item.label}
                </span>
              </label>
              <button
                type="button"
                data-sidebar-drag-handle={item.id}
                class="inline-flex h-7 w-7 shrink-0 cursor-grab touch-none items-center justify-center rounded-sm text-sidebar-fg transition-colors hover:bg-surface-hover hover:text-fg-bright active:cursor-grabbing"
                title="جابجایی با کشیدن یا کلیدهای بالا و پایین"
                aria-label={`جابجایی ${item.label}`}
                onPointerDown={(event) => startDrag(event, item.id)}
                onKeyDown={(event) => onHandleKeyDown(event, item.id)}
              >
                <GripVertical size={16} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>

      <div class="mt-0.5 flex justify-end border-t border-border pt-1.5">
        <button
          type="button"
          class="icon-btn h-7 w-7 text-sidebar-fg"
          title="بازنشانی"
          aria-label="بازنشانی"
          onClick={onReset}
        >
          <RotateCcw size={16} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

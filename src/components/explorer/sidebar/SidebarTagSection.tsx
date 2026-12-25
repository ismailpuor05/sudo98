import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { createPortal } from 'preact/compat';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Hash,
  Link,
  MoreHorizontal,
  Pin,
  PinOff,
  Trash2,
} from 'lucide-preact';
import type { FacetTagRef } from '../../../lib/filters';

interface Props {
  id: string;
  title: string;
  open: boolean;
  onToggleOpen: () => void;
  items: FacetTagRef[];
  /** True for the pinned section: the menu offers unpin instead of pin. */
  pinned: boolean;
  emptyText?: string;
  footer?: ComponentChildren;
  onApplyTag: (groupId: string, nodeId: string) => void;
  onTogglePin: (groupId: string, nodeId: string) => void;
  onRemoveTag: (groupId: string, nodeId: string) => void;
  getTagHref: (groupId: string, nodeId: string) => string;
  /** When set, tag rows become real catalog anchors instead of apply buttons. */
  getApplyHref?: (groupId: string, nodeId: string) => string;
}

const menuItemClass =
  'flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-start text-sm text-fg transition-colors hover:bg-surface-hover';

/** Clipboard write with a quiet fallback for older/insecure contexts. */
async function copyText(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    /* fall through to execCommand */
  }

  const area = document.createElement('textarea');
  area.value = value;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    const exec = (document as unknown as Record<string, unknown>)['execCommand'];
    if (typeof exec === 'function') {
      ok = Boolean(exec.call(document, 'copy'));
    }
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
}

interface ItemProps {
  item: FacetTagRef;
  pinned: boolean;
  onApplyTag: Props['onApplyTag'];
  onTogglePin: Props['onTogglePin'];
  onRemoveTag: Props['onRemoveTag'];
  getTagHref: Props['getTagHref'];
  getApplyHref?: Props['getApplyHref'];
}

/**
 * One tag row with a hover/focus `...` menu. The popover renders through a
 * portal with fixed viewport coordinates from the trigger rect, so the
 * sidebar's `overflow-y-auto` container can never clip it.
 */
function SidebarTagItem({
  item,
  pinned,
  onApplyTag,
  onTogglePin,
  onRemoveTag,
  getTagHref,
  getApplyHref,
}: ItemProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);
  const [copied, setCopied] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const copyTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!menuOpen) return;

    const close = () => setMenuOpen(false);

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (menuRef.current?.contains(target)) return;
      if (triggerRef.current?.contains(target)) return;
      close();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      close();
      triggerRef.current?.focus();
    };

    const onScroll = () => close();
    const onResize = () => close();

    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);

    const firstItem = menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]');
    firstItem?.focus();

    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
    };
  }, [menuOpen]);

  const openMenu = (event: MouseEvent) => {
    if (menuOpen) {
      setMenuOpen(false);
      return;
    }

    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const menuWidth = 176;
    const menuHeight = 132;
    const gap = 4;
    const margin = 8;

    const left = Math.min(
      Math.max(margin, window.innerWidth - menuWidth - margin),
      Math.max(margin, rect.right - menuWidth),
    );
    const below = rect.bottom + gap;
    const top =
      below + menuHeight <= window.innerHeight - margin
        ? below
        : Math.max(margin, rect.top - menuHeight - gap);

    setMenuPos({ top, left });
    setMenuOpen(true);
  };

  const handleCopy = async () => {
    const href = getTagHref(item.groupId, item.nodeId);
    setMenuOpen(false);
    const ok = await copyText(href);
    if (!ok) return;

    setCopied(true);
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 1500);
  };

  const menu = menuOpen && menuPos && (
    <div
      ref={menuRef}
      role="menu"
      aria-label={`گزینه‌های ${item.label}`}
      class="fixed z-50 flex w-44 flex-col gap-0.5 rounded-md border border-border-strong bg-surface p-1 shadow-panel"
      style={{ top: `${menuPos.top}px`, left: `${menuPos.left}px` }}
    >
      <button
        type="button"
        role="menuitem"
        class={menuItemClass}
        onClick={() => {
          setMenuOpen(false);
          onTogglePin(item.groupId, item.nodeId);
        }}
      >
        {pinned ? (
          <PinOff size={14} strokeWidth={1.75} class="shrink-0 text-fg-muted" aria-hidden="true" />
        ) : (
          <Pin size={14} strokeWidth={1.75} class="shrink-0 text-fg-muted" aria-hidden="true" />
        )}
        <span dir="auto">{pinned ? 'برداشتن پین' : 'پین کردن'}</span>
      </button>

      <button type="button" role="menuitem" class={menuItemClass} onClick={handleCopy}>
        <Link size={14} strokeWidth={1.75} class="shrink-0 text-fg-muted" aria-hidden="true" />
        <span>کپی لینک</span>
      </button>

      <div role="separator" class="my-0.5 border-t border-border" />

      <button
        type="button"
        role="menuitem"
        class={`${menuItemClass} text-danger`}
        onClick={() => {
          setMenuOpen(false);
          onRemoveTag(item.groupId, item.nodeId);
        }}
      >
        <Trash2 size={14} strokeWidth={1.75} class="shrink-0" aria-hidden="true" />
        <span>حذف</span>
      </button>
    </div>
  );

  const applyHref = getApplyHref?.(item.groupId, item.nodeId);
  const applyRowClass =
    'flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-md px-2.5 text-start text-sm text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg';
  const applyContent = (
    <>
      <Hash size={15} strokeWidth={1.75} class="shrink-0" aria-hidden="true" />
      <span class="truncate" dir="auto">
        {item.label}
      </span>
    </>
  );

  return (
    <div dir="ltr" class="group flex items-center gap-0.5">
      {applyHref ? (
        <a
          href={applyHref}
          dir="ltr"
          class={applyRowClass}
          title={item.label}
        >
          {applyContent}
        </a>
      ) : (
        <button
          type="button"
          dir="ltr"
          class={applyRowClass}
          title={item.label}
          onClick={() => onApplyTag(item.groupId, item.nodeId)}
        >
          {applyContent}
        </button>
      )}

      <span class="relative ms-auto h-7 w-7 shrink-0">
        <button
          ref={triggerRef}
          type="button"
          class={`icon-btn h-7 w-7 ${
            menuOpen
              ? 'opacity-100'
              : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100'
          } ${copied ? 'invisible' : ''}`}
          title={`گزینه‌های ${item.label}`}
          aria-label={`گزینه‌های ${item.label}`}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={openMenu}
        >
          <MoreHorizontal size={15} strokeWidth={1.75} aria-hidden="true" />
        </button>

        {copied && (
          <span
            role="status"
            class="pointer-events-none absolute inset-0 inline-flex items-center justify-center text-fg-muted"
          >
            <Check size={14} strokeWidth={1.75} aria-hidden="true" />
            <span class="sr-only">لینک کپی شد</span>
          </span>
        )}
      </span>

      {menu && typeof document !== 'undefined' ? createPortal(menu, document.body) : null}
    </div>
  );
}

/**
 * Collapsible sidebar tag section («پین‌شده‌ها» / «اخیرها»): quiet heading
 * with a chevron directly beside it, flat item rows and optional footer.
 */
export default function SidebarTagSection({
  id,
  title,
  open,
  onToggleOpen,
  items,
  pinned,
  emptyText,
  footer,
  onApplyTag,
  onTogglePin,
  onRemoveTag,
  getTagHref,
  getApplyHref,
}: Props) {
  const listId = `sidebar-section-${id}`;

  return (
    <section dir="ltr" aria-label={title} class="flex flex-col gap-1">
      <button
        type="button"
        dir="ltr"
        class="flex w-full items-center gap-1.5 rounded-md px-2.5 py-1 text-start text-xs text-fg-muted transition-colors hover:text-fg"
        aria-expanded={open}
        aria-controls={listId}
        onClick={onToggleOpen}
      >
        <span>{title}</span>
        {open ? (
          <ChevronDown size={13} strokeWidth={1.75} class="shrink-0" aria-hidden="true" />
        ) : (
          <ChevronRight size={13} strokeWidth={1.75} class="shrink-0" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div id={listId} class="flex flex-col gap-0.5">
          {items.length > 0 ? (
            items.map((item) => (
              <SidebarTagItem
                key={`${item.groupId}:${item.nodeId}`}
                item={item}
                pinned={pinned}
                onApplyTag={onApplyTag}
                onTogglePin={onTogglePin}
                onRemoveTag={onRemoveTag}
                getTagHref={getTagHref}
                getApplyHref={getApplyHref}
              />
            ))
          ) : emptyText ? (
            <p class="px-2.5 py-1.5 text-start text-xs text-fg-muted" dir="ltr">
              {emptyText}
            </p>
          ) : null}

          {footer}
        </div>
      )}
    </section>
  );
}

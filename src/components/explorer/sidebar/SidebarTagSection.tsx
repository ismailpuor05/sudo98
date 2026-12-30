import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { createPortal } from 'preact/compat';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Link,
  MoreHorizontal,
  Package,
  Pin,
  PinOff,
  Trash2,
} from 'lucide-preact';
import { copyText } from '../../../lib/clipboard';
import { tagDisplayLabel } from '../../../lib/tag-presentation';
import { withBase } from '../../../lib/url';
import { TagVisual } from '../../TagVisual';
import type {
  SidebarCollectionEntry,
} from '../../../lib/sidebar-collections';

interface Props {
  id: string;
  title: string;
  open: boolean;
  onToggleOpen: () => void;
  entries: SidebarCollectionEntry[];
  /** True for the pinned section: the menu offers unpin instead of pin. */
  pinned: boolean;
  emptyText?: string;
  footer?: ComponentChildren;
  headerAction?: ComponentChildren;
  onApplyTag: (groupId: string, nodeId: string) => void;
  onTogglePin: (groupId: string, nodeId: string) => void;
  onRemoveTag: (groupId: string, nodeId: string) => void;
  onTogglePinProject: (slug: string) => void;
  onRemoveProject: (slug: string) => void;
  getTagHref: (groupId: string, nodeId: string) => string;
  /** When set, tag rows become real catalog anchors instead of apply buttons. */
  getApplyHref?: (groupId: string, nodeId: string) => string;
}

const menuItemClass =
  'flex w-full items-center gap-2 rounded-sm px-2 py-2 text-start text-sm text-fg transition-colors hover:bg-surface-hover';

interface ItemProps {
  entry: SidebarCollectionEntry;
  pinned: boolean;
  onApplyTag: Props['onApplyTag'];
  onTogglePin: Props['onTogglePin'];
  onRemoveTag: Props['onRemoveTag'];
  onTogglePinProject: Props['onTogglePinProject'];
  onRemoveProject: Props['onRemoveProject'];
  getTagHref: Props['getTagHref'];
  getApplyHref?: Props['getApplyHref'];
}

/**
 * One tag or project row with a hover/focus `...` menu. The popover renders
 * through a portal with fixed viewport coordinates from the trigger rect, so
 * the sidebar's `overflow-y-auto` container can never clip it.
 */
function SidebarCollectionItem({
  entry,
  pinned,
  onApplyTag,
  onTogglePin,
  onRemoveTag,
  onTogglePinProject,
  onRemoveProject,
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

  const label =
    entry.kind === 'project'
      ? entry.project.name
      : tagDisplayLabel(entry.tag.groupId, entry.tag.nodeId, entry.tag.label);
  const applyHref =
    entry.kind === 'project'
      ? withBase(`p/${entry.project.slug}`)
      : getApplyHref?.(entry.tag.groupId, entry.tag.nodeId);

  const handleCopy = async () => {
    const href =
      entry.kind === 'project'
        ? `${window.location.origin}${withBase(`p/${entry.project.slug}`)}`
        : getTagHref(entry.tag.groupId, entry.tag.nodeId);
    setMenuOpen(false);
    const ok = await copyText(href);
    if (!ok) return;

    setCopied(true);
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 1500);
  };

  const handleTogglePin = () => {
    setMenuOpen(false);
    if (entry.kind === 'project') onTogglePinProject(entry.project.slug);
    else onTogglePin(entry.tag.groupId, entry.tag.nodeId);
  };

  const handleRemove = () => {
    setMenuOpen(false);
    if (entry.kind === 'project') onRemoveProject(entry.project.slug);
    else onRemoveTag(entry.tag.groupId, entry.tag.nodeId);
  };

  const menu = menuOpen && menuPos && (
    <div
      ref={menuRef}
      role="menu"
      aria-label={`گزینه‌های ${label}`}
      class="fixed z-50 flex w-44 flex-col gap-0.5 rounded-md border border-border-strong bg-surface p-1 shadow-panel"
      style={{ top: `${menuPos.top}px`, left: `${menuPos.left}px` }}
    >
      <button type="button" role="menuitem" class={menuItemClass} onClick={handleTogglePin}>
        {pinned ? (
          <PinOff size={20} strokeWidth={1.75} class="shrink-0 text-fg-muted" aria-hidden="true" />
        ) : (
          <Pin size={20} strokeWidth={1.75} class="shrink-0 text-fg-muted" aria-hidden="true" />
        )}
        <span dir="auto">{pinned ? 'برداشتن پین' : 'پین کردن'}</span>
      </button>

      <button type="button" role="menuitem" class={menuItemClass} onClick={handleCopy}>
        <Link size={20} strokeWidth={1.75} class="shrink-0 text-fg-muted" aria-hidden="true" />
        <span>کپی لینک</span>
      </button>

      <div role="separator" class="my-0.5 border-t border-border" />

      <button
        type="button"
        role="menuitem"
        class={`${menuItemClass} text-danger`}
        onClick={handleRemove}
      >
        <Trash2 size={20} strokeWidth={1.75} class="shrink-0" aria-hidden="true" />
        <span>حذف</span>
      </button>
    </div>
  );

  const applyRowClass =
    'flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-md px-2.5 text-start text-sm text-sidebar-fg transition-colors hover:bg-surface-hover';
  const applyContent = (
    <>
      {entry.kind === 'project' ? (
        <Package size={20} strokeWidth={1.75} class="shrink-0" aria-hidden="true" />
      ) : (
        <TagVisual groupId={entry.tag.groupId} nodeId={entry.tag.nodeId} />
      )}
      <span class="truncate" dir="auto">
        {label}
      </span>
    </>
  );

  return (
    <div dir="ltr" class="group flex items-center gap-0.5">
      {applyHref ? (
        <a href={applyHref} dir="ltr" class={applyRowClass} title={label}>
          {applyContent}
        </a>
      ) : (
        <button
          type="button"
          dir="ltr"
          class={applyRowClass}
          title={label}
          onClick={() => {
            if (entry.kind === 'tag') onApplyTag(entry.tag.groupId, entry.tag.nodeId);
          }}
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
              : 'hover-reveal opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100'
          } ${copied ? 'invisible' : ''}`}
          title={`گزینه‌های ${label}`}
          aria-label={`گزینه‌های ${label}`}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={openMenu}
        >
          <MoreHorizontal size={20} strokeWidth={1.75} aria-hidden="true" />
        </button>

        {copied && (
          <span
            role="status"
            class="pointer-events-none absolute inset-0 inline-flex items-center justify-center text-fg-muted"
          >
            <Check size={18} strokeWidth={1.75} aria-hidden="true" />
            <span class="sr-only">لینک کپی شد</span>
          </span>
        )}
      </span>

      {menu && typeof document !== 'undefined' ? createPortal(menu, document.body) : null}
    </div>
  );
}

/**
 * Collapsible sidebar collection («پین‌شده‌ها» / «اخیرها»): quiet heading
 * with a chevron directly beside it, flat mixed project/tag rows and an
 * optional footer.
 */
export default function SidebarTagSection({
  id,
  title,
  open,
  onToggleOpen,
  entries,
  pinned,
  emptyText,
  footer,
  headerAction,
  onApplyTag,
  onTogglePin,
  onRemoveTag,
  onTogglePinProject,
  onRemoveProject,
  getTagHref,
  getApplyHref,
}: Props) {
  const listId = `sidebar-section-${id}`;

  return (
    <section dir="ltr" aria-label={title} class="flex flex-col gap-1" data-sidebar-section={id}>
      <div class="group flex w-full items-center gap-1">
        <button
          type="button"
          dir="ltr"
          class="flex min-w-0 flex-1 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-start text-xs text-fg-muted transition-colors hover:text-fg-bright"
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
        {headerAction}
      </div>

      {open && (
        <div id={listId} class="flex flex-col gap-0.5" data-sidebar-section-body>
          {entries.length > 0 ? (
            entries.map((entry) => {
              const key =
                entry.kind === 'project'
                  ? `project:${entry.project.slug}`
                  : `tag:${entry.tag.groupId}:${entry.tag.nodeId}`;
              return (
                <SidebarCollectionItem
                  key={key}
                  entry={entry}
                  pinned={pinned}
                  onApplyTag={onApplyTag}
                  onTogglePin={onTogglePin}
                  onRemoveTag={onRemoveTag}
                  onTogglePinProject={onTogglePinProject}
                  onRemoveProject={onRemoveProject}
                  getTagHref={getTagHref}
                  getApplyHref={getApplyHref}
                />
              );
            })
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

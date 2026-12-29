import { useEffect, useRef, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Ellipsis,
  HeartHandshake,
  Milestone,
  SlidersHorizontal,
} from 'lucide-preact';
import GithubMark from '../../icons/GithubMark';
import ThemeToggle from '../../ThemeToggle';
import SidebarCustomizePanel from './SidebarCustomizePanel';
import type { SidebarItemDefinition } from '../../../lib/sidebar-items';

interface Props {
  roadmapHref: string;
  sponsorsHref: string;
  repoHref: string | null;
  contributingHref: string | null;
  items: readonly SidebarItemDefinition[];
  hiddenOptionalItems: readonly string[];
  onSetOptionalVisible: (itemId: string, visible: boolean) => void;
  onMoveOptionalItem: (itemId: string, toIndex: number) => void;
  onResetOptional: () => void;
}

const menuRowClass =
  'flex w-full items-center justify-between gap-2.5 rounded-md px-2.5 py-2 text-sm text-sidebar-fg transition-colors hover:bg-surface-hover';
const menuIconClass = 'shrink-0 text-sidebar-fg';

interface FloatingPosition {
  left: number;
  bottom: number;
  width: number;
  maxHeight: number;
}

/**
 * Sidebar footer popover with the main navigation links plus a side-opening
 * sidebar customization submenu. Menus portal to document.body so they sit
 * above every page stacking context (including project cards). Settings and
 * keyboard shortcuts menus are intentionally absent.
 */
export default function SidebarFooter({
  roadmapHref,
  sponsorsHref,
  repoHref,
  contributingHref,
  items,
  hiddenOptionalItems,
  onSetOptionalVisible,
  onMoveOptionalItem,
  onResetOptional,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [submenuOpen, setSubmenuOpen] = useState(false);
  const [isNarrow, setIsNarrow] = useState(false);
  const [menuPosition, setMenuPosition] = useState<FloatingPosition | null>(null);
  const [sidePosition, setSidePosition] = useState<FloatingPosition | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuPanelRef = useRef<HTMLDivElement>(null);
  const submenuRef = useRef<HTMLDivElement>(null);
  const customizeTriggerRef = useRef<HTMLButtonElement>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const focusSubmenuRef = useRef(false);

  const clearTimers = () => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const closeMenu = () => {
    clearTimers();
    setMenuOpen(false);
    setSubmenuOpen(false);
  };

  const closeSubmenu = (restoreFocus = false) => {
    clearTimers();
    setSubmenuOpen(false);
    if (restoreFocus) {
      requestAnimationFrame(() => customizeTriggerRef.current?.focus());
    }
  };

  const openSubmenu = (focus = false) => {
    clearTimers();
    focusSubmenuRef.current = focus;
    setSubmenuOpen(true);
  };

  const scheduleOpen = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (submenuOpen || openTimerRef.current !== null) return;
    openTimerRef.current = window.setTimeout(() => {
      openTimerRef.current = null;
      setSubmenuOpen(true);
    }, 120);
  };

  const scheduleClose = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) return;
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      if (submenuRef.current?.contains(document.activeElement)) return;
      setSubmenuOpen(false);
    }, 220);
  };

  useEffect(() => {
    const query = window.matchMedia('(max-width: 1023px)');
    const update = () => setIsNarrow(query.matches);
    update();
    query.addEventListener('change', update);
    return () => {
      query.removeEventListener('change', update);
      clearTimers();
    };
  }, []);

  // Anchor the portaled main menu just above the footer trigger, clamped to
  // the viewport so it can never render off-screen.
  useEffect(() => {
    if (!menuOpen) return;

    const updateMenuPosition = () => {
      const anchor = menuRef.current;
      if (!anchor) return;
      const rect = anchor.getBoundingClientRect();
      const left = Math.max(8, rect.left + 12);
      const width = Math.max(
        180,
        Math.min(rect.width - 24, window.innerWidth - left - 8),
      );
      const bottom = Math.max(8, window.innerHeight - rect.top + 8);
      const maxHeight = Math.max(
        120,
        Math.min(384, window.innerHeight - bottom - 8),
      );
      setMenuPosition({ left, bottom, width, maxHeight });
    };

    updateMenuPosition();
    window.addEventListener('resize', updateMenuPosition);
    window.addEventListener('scroll', updateMenuPosition, true);
    return () => {
      window.removeEventListener('resize', updateMenuPosition);
      window.removeEventListener('scroll', updateMenuPosition, true);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      const inFooter = menuRef.current?.contains(event.target) ?? false;
      const inMenu = menuPanelRef.current?.contains(event.target) ?? false;
      const inSubmenu = submenuRef.current?.contains(event.target) ?? false;
      if (!inFooter && !inMenu && !inSubmenu) closeMenu();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Escape') return;
      if (submenuOpen) closeSubmenu(true);
      else closeMenu();
    };

    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen, submenuOpen]);

  useEffect(() => {
    if (!menuOpen || !submenuOpen || isNarrow) return;

    const updatePosition = () => {
      const panel = menuPanelRef.current;
      if (!panel) return;
      const rect = panel.getBoundingClientRect();
      const gap = 8;
      const width = Math.min(304, window.innerWidth - 16);
      let left = rect.right + gap;
      if (left + width > window.innerWidth - 8) {
        left = rect.left - width - gap;
      }
      left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
      const bottom = Math.max(8, window.innerHeight - rect.bottom);
      const maxHeight = Math.max(
        180,
        Math.min(window.innerHeight - 16, rect.bottom - 8),
      );
      setSidePosition({ left, bottom, width, maxHeight });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [menuOpen, submenuOpen, isNarrow, menuPosition]);

  useEffect(() => {
    if (!menuOpen || !submenuOpen || !focusSubmenuRef.current) return;
    focusSubmenuRef.current = false;
    requestAnimationFrame(() => {
      const root = isNarrow ? menuPanelRef.current : submenuRef.current;
      const target =
        root?.querySelector<HTMLElement>('[data-customize-first="true"]') ??
        root?.querySelector<HTMLElement>('input:not([disabled]), button');
      target?.focus();
    });
  }, [menuOpen, submenuOpen, isNarrow]);

  const closeSubmenuFromKeyboard = (event: KeyboardEvent) => {
    if (event.code === 'ArrowLeft') {
      event.preventDefault();
      closeSubmenu(true);
    }
  };

  const menuPanel = (
    <div
      ref={menuPanelRef}
      dir="ltr"
      role={submenuOpen && isNarrow ? 'dialog' : 'menu'}
      aria-label={submenuOpen && isNarrow ? 'سایدبار' : 'راهنما و لینک‌ها'}
      style={
        menuPosition
          ? `left:${menuPosition.left}px;bottom:${menuPosition.bottom}px;width:${menuPosition.width}px;max-height:${menuPosition.maxHeight}px`
          : undefined
      }
      class={`fixed z-[60] flex-col gap-0.5 overflow-y-auto rounded-lg border border-border-strong bg-surface p-1.5 shadow-panel ${
        menuPosition ? 'flex' : 'hidden'
      }`}
    >
      {submenuOpen && isNarrow ? (
        <SidebarCustomizePanel
          items={items}
          hiddenItems={hiddenOptionalItems}
          onSetVisible={onSetOptionalVisible}
          onMoveItem={onMoveOptionalItem}
          onReset={onResetOptional}
          onBack={() => closeSubmenu(true)}
        />
      ) : (
        <>
          <a role="menuitem" href={roadmapHref} class={menuRowClass}>
            <span class="flex items-center gap-2">
              <Milestone size={20} strokeWidth={1.75} class={menuIconClass} aria-hidden="true" />
              <span dir="auto">نقشه راه</span>
            </span>
          </a>
          <a role="menuitem" href={sponsorsHref} class={menuRowClass}>
            <span class="flex items-center gap-2">
              <HeartHandshake
                size={20}
                strokeWidth={1.75}
                class={menuIconClass}
                aria-hidden="true"
              />
              <span dir="auto">حامیان</span>
            </span>
          </a>
          {repoHref && (
            <a
              role="menuitem"
              href={repoHref}
              target="_blank"
              rel="noopener noreferrer"
              class={menuRowClass}
            >
              <span class="flex items-center gap-2">
                <GithubMark size={20} class={menuIconClass} />
                <span dir="auto">مخزن GitHub</span>
              </span>
              <span class="font-mono text-xs text-sidebar-fg" dir="ltr">
                ↗
              </span>
            </a>
          )}
          {contributingHref && (
            <a
              role="menuitem"
              href={contributingHref}
              target="_blank"
              rel="noopener noreferrer"
              class={menuRowClass}
            >
              <span class="flex items-center gap-2">
                <BookOpen size={20} strokeWidth={1.75} class={menuIconClass} aria-hidden="true" />
                <span dir="auto">راهنمای مشارکت</span>
              </span>
              <span class="font-mono text-xs text-sidebar-fg" dir="ltr">
                ↗
              </span>
            </a>
          )}

          <div role="separator" class="my-0.5 border-t border-border" />

          <ThemeToggle variant="menu" onAction={closeMenu} />

          <div role="separator" class="my-0.5 border-t border-border" />

          <button
            ref={customizeTriggerRef}
            type="button"
            role="menuitem"
            aria-haspopup="menu"
            aria-expanded={submenuOpen}
            aria-controls={submenuOpen ? 'sidebar-customize-panel' : undefined}
            class={`${menuRowClass} ${submenuOpen ? 'bg-surface-hover' : ''}`}
            onPointerEnter={scheduleOpen}
            onPointerLeave={scheduleClose}
            onClick={() => openSubmenu(true)}
            onKeyDown={(event) => {
              if (event.code === 'ArrowRight') {
                event.preventDefault();
                openSubmenu(true);
              }
            }}
          >
            <span class="flex items-center gap-2">
              <SlidersHorizontal
                size={20}
                strokeWidth={1.75}
                class={menuIconClass}
                aria-hidden="true"
              />
              <span dir="auto">سایدبار</span>
            </span>
            <ChevronRight size={16} strokeWidth={1.75} class={menuIconClass} aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );

  const sideSubmenu =
    menuOpen && submenuOpen && !isNarrow ? (
      <div
        ref={submenuRef}
        dir="ltr"
        role="dialog"
        aria-label="سایدبار"
        style={
          sidePosition
            ? `left:${sidePosition.left}px;bottom:${sidePosition.bottom}px;width:${sidePosition.width}px;max-height:${sidePosition.maxHeight}px`
            : undefined
        }
        class={`fixed z-[60] flex-col gap-0.5 overflow-y-auto rounded-lg border border-border-strong bg-surface p-1.5 shadow-panel ${
          sidePosition ? 'flex' : 'hidden'
        }`}
        onPointerEnter={(event) => {
          if (event.pointerType !== 'mouse') return;
          if (closeTimerRef.current !== null) {
            window.clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
          }
        }}
        onPointerLeave={scheduleClose}
        onKeyDown={closeSubmenuFromKeyboard}
      >
        <SidebarCustomizePanel
          items={items}
          hiddenItems={hiddenOptionalItems}
          onSetVisible={onSetOptionalVisible}
          onMoveItem={onMoveOptionalItem}
          onReset={onResetOptional}
        />
      </div>
    ) : null;

  return (
    <div
      ref={menuRef}
      dir="ltr"
      class="sidebar-footer-safe relative shrink-0 border-t border-border px-3 pt-1.5"
    >
      {menuOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <>
            {menuPanel}
            {sideSubmenu}
          </>,
          document.body,
        )}

      <button
        type="button"
        dir="ltr"
        class="flex h-8 w-full items-center justify-between gap-2 rounded-md px-2.5 text-sidebar-fg transition-colors hover:bg-surface-hover hover:text-fg-bright"
        aria-label="راهنما"
        title="راهنما"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onClick={() => {
          if (menuOpen) closeMenu();
          else {
            clearTimers();
            setSubmenuOpen(false);
            setMenuOpen(true);
          }
        }}
      >
        <Ellipsis size={20} strokeWidth={1.75} aria-hidden="true" />
        <ChevronDown
          size={16}
          strokeWidth={1.75}
          class={`transition-transform ${menuOpen ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
    </div>
  );
}

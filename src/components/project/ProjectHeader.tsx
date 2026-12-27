import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import {
  Check,
  Ellipsis,
  ExternalLink,
  Link2,
  PanelRightClose,
  PanelRightOpen,
  Pin,
  PinOff,
  Send,
  Share2,
} from 'lucide-preact';
import GithubMark from '../icons/GithubMark';
import { copyText } from '../../lib/clipboard';
import { buildTelegramShareUrl } from '../../lib/project-detail';
import {
  loadPinnedProjects,
  savePinnedProjects,
  togglePinnedProject,
} from '../../lib/pinned-projects';
import {
  notifySidebarCollectionsChanged,
  SIDEBAR_COLLECTIONS_EVENT,
} from '../../lib/sidebar-collections';
import { useProjectAbout } from './useProjectAbout';

interface Props {
  slug: string;
  name: string;
  summary: string;
  repoUrl: string;
  reportUrl: string | null;
}

type MenuKind = 'more' | 'share';

const MENU_WIDTH = 240;
const MENU_MARGIN = 8;
const MENU_GAP = 4;

const menuItemClass =
  'flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-start text-sm text-fg transition-colors hover:bg-surface-hover';

function placeMenu(trigger: HTMLElement, kind: MenuKind, reportUrl: string | null) {
  const estimatedHeight = kind === 'share' ? 96 : reportUrl ? 184 : 136;
  const rect = trigger.getBoundingClientRect();
  const left = Math.min(
    Math.max(MENU_MARGIN, rect.left),
    Math.max(MENU_MARGIN, window.innerWidth - MENU_WIDTH - MENU_MARGIN),
  );
  const below = rect.bottom + MENU_GAP;
  const top =
    below + estimatedHeight <= window.innerHeight - MENU_MARGIN
      ? below
      : Math.max(MENU_MARGIN, rect.top - estimatedHeight - MENU_GAP);
  return { top, left };
}

function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  );
}

function focusMenuItem(direction: 1 | -1, menu: HTMLElement | null): void {
  if (!menu) return;
  const items = Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"]'));
  if (items.length === 0) return;
  const current = items.indexOf(document.activeElement as HTMLElement);
  const next = current < 0 ? 0 : (current + direction + items.length) % items.length;
  items[next]?.focus();
}

/**
 * Project page header actions (LTR): overflow menu, native Share with a
 * copy-link + Telegram fallback, and the About-panel toggle. Menus portal to
 * the body for viewport clamping and close on Esc, outside pointerdown,
 * scroll, resize or action selection.
 */
export default function ProjectHeader({ slug, name, summary, repoUrl, reportUrl }: Props) {
  const {
    open: aboutOpen,
    setOpen: setAboutOpen,
    sheetOpen,
    setSheetOpen,
  } = useProjectAbout();
  const [isDesktop, setIsDesktop] = useState(true);
  const [pinned, setPinned] = useState(false);
  const [menu, setMenu] = useState<MenuKind | null>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);
  const [shareLink, setShareLink] = useState('');
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState('');

  const moreTriggerRef = useRef<HTMLButtonElement>(null);
  const shareTriggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const copyTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    },
    [],
  );

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    const updateDesktop = () => setIsDesktop(media.matches);
    updateDesktop();
    media.addEventListener('change', updateDesktop);
    return () => media.removeEventListener('change', updateDesktop);
  }, []);

  useEffect(() => {
    const syncPinned = () => setPinned(loadPinnedProjects().includes(slug));
    syncPinned();
    window.addEventListener(SIDEBAR_COLLECTIONS_EVENT, syncPinned);
    window.addEventListener('storage', syncPinned);
    return () => {
      window.removeEventListener(SIDEBAR_COLLECTIONS_EVENT, syncPinned);
      window.removeEventListener('storage', syncPinned);
    };
  }, [slug]);

  const closeMenu = useCallback((focusTrigger: boolean) => {
    const current = menu;
    setMenu(null);
    setMenuPos(null);
    if (!focusTrigger) return;
    const trigger = current === 'more' ? moreTriggerRef.current : shareTriggerRef.current;
    trigger?.focus();
  }, [menu]);

  const showMenu = useCallback(
    (kind: MenuKind, trigger: HTMLButtonElement) => {
      setMenu(kind);
      setMenuPos(placeMenu(trigger, kind, reportUrl));
    },
    [reportUrl],
  );

  useEffect(() => {
    if (!menu) return;

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (menuRef.current?.contains(target)) return;
      if (moreTriggerRef.current?.contains(target)) return;
      if (shareTriggerRef.current?.contains(target)) return;
      setMenu(null);
      setMenuPos(null);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      setMenu(null);
      setMenuPos(null);
      const trigger = menu === 'more' ? moreTriggerRef.current : shareTriggerRef.current;
      trigger?.focus();
    };

    const close = () => {
      setMenu(null);
      setMenuPos(null);
    };

    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);

    menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();

    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [menu]);

  const handleCopy = async () => {
    const link = window.location.href;
    closeMenu(true);
    const ok = await copyText(link);
    if (!ok) {
      setStatus('کپی لینک ممکن نشد');
      return;
    }

    setCopied(true);
    setStatus('لینک کپی شد');
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 1600);
  };

  const handleTogglePin = () => {
    const current = loadPinnedProjects();
    const nextPinned = !current.includes(slug);
    savePinnedProjects(togglePinnedProject(current, slug));
    setPinned(nextPinned);
    setStatus(nextPinned ? 'پروژه پین شد' : 'پین پروژه برداشته شد');
    notifySidebarCollectionsChanged();
    closeMenu(true);
  };

  const handleShare = async (trigger: HTMLButtonElement) => {
    if (menu === 'share') {
      closeMenu(true);
      return;
    }

    // Sharing from the open overflow menu should never leave that menu behind.
    if (menu) {
      setMenu(null);
      setMenuPos(null);
    }

    const pageUrl = window.location.href;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: `${name} — sudo98`, text: summary, url: pageUrl });
        return;
      } catch (error) {
        if (isAbortError(error)) return;
      }
    }

    setShareLink(pageUrl);
    showMenu('share', trigger);
  };

  const onTriggerKeyDown = (kind: MenuKind, event: KeyboardEvent) => {
    if (event.code !== 'ArrowDown' && event.code !== 'ArrowUp') return;
    event.preventDefault();
    if (menu === kind) return;
    showMenu(kind, event.currentTarget as HTMLButtonElement);
  };

  const onMenuKeyDown = (event: KeyboardEvent) => {
    if (event.code === 'ArrowDown') {
      event.preventDefault();
      focusMenuItem(1, menuRef.current);
    } else if (event.code === 'ArrowUp') {
      event.preventDefault();
      focusMenuItem(-1, menuRef.current);
    } else if (event.code === 'Home' || event.code === 'End') {
      event.preventDefault();
      const items = menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]');
      items?.[event.code === 'Home' ? 0 : items.length - 1]?.focus();
    } else if (event.code === 'Tab') {
      closeMenu(false);
    }
  };

  const menuContent = menu && menuPos && (
    <div
      ref={menuRef}
      id={menu === 'more' ? 'project-more-menu' : 'project-share-menu'}
      dir="ltr"
      role="menu"
      aria-label={menu === 'more' ? 'گزینه‌های بیشتر' : 'اشتراک‌گذاری'}
      class="fixed z-50 flex w-60 flex-col gap-0.5 rounded-md border border-border-strong bg-surface p-1 shadow-panel"
      style={{ top: `${menuPos.top}px`, left: `${menuPos.left}px` }}
      onKeyDown={onMenuKeyDown}
    >
      {menu === 'more' ? (
        <>
          <button type="button" role="menuitem" class={menuItemClass} onClick={handleCopy}>
            <Link2 size={14} strokeWidth={1.75} class="shrink-0 text-fg-muted" aria-hidden="true" />
            <span dir="auto">کپی لینک</span>
          </button>
          <button type="button" role="menuitem" class={menuItemClass} onClick={handleTogglePin}>
            {pinned ? (
              <PinOff size={14} strokeWidth={1.75} class="shrink-0 text-fg-muted" aria-hidden="true" />
            ) : (
              <Pin size={14} strokeWidth={1.75} class="shrink-0 text-fg-muted" aria-hidden="true" />
            )}
            <span dir="auto">{pinned ? 'برداشتن پین' : 'پین کردن'}</span>
          </button>
          <a
            role="menuitem"
            href={repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            class={menuItemClass}
            onClick={() => closeMenu(false)}
          >
            <GithubMark size={14} class="shrink-0 text-fg-muted" />
            <span dir="auto">باز کردن در گیت‌هاب</span>
          </a>
          {reportUrl && (
            <>
              <div role="separator" class="my-0.5 border-t border-border" />
              <a
                role="menuitem"
                href={reportUrl}
                target="_blank"
                rel="noopener noreferrer"
                class={menuItemClass}
                onClick={() => closeMenu(false)}
              >
                <ExternalLink
                  size={14}
                  strokeWidth={1.75}
                  class="shrink-0 text-fg-muted"
                  aria-hidden="true"
                />
                <span dir="auto">گزارش اطلاعات قدیمی یا نادرست</span>
              </a>
            </>
          )}
        </>
      ) : (
        <>
          <button type="button" role="menuitem" class={menuItemClass} onClick={handleCopy}>
            <Link2 size={14} strokeWidth={1.75} class="shrink-0 text-fg-muted" aria-hidden="true" />
            <span dir="auto">کپی لینک</span>
          </button>
          <a
            role="menuitem"
            href={buildTelegramShareUrl(shareLink, `${name} — sudo98`)}
            target="_blank"
            rel="noopener noreferrer"
            class={menuItemClass}
            onClick={() => closeMenu(false)}
          >
            <Send size={14} strokeWidth={1.75} class="shrink-0 text-fg-muted" aria-hidden="true" />
            <span dir="auto">اشتراک در تلگرام</span>
          </a>
        </>
      )}
    </div>
  );

  return (
    <>
      <div class="flex min-w-0 flex-1 items-center gap-2 lg:px-1">
        <div class="flex min-w-0 flex-1 items-center gap-1.5">
          <span dir="auto" title={name} class="min-w-0 truncate text-sm font-bold text-fg">
            {name}
          </span>
          <button
            ref={moreTriggerRef}
            type="button"
            class="icon-btn h-8 w-8 shrink-0"
            title="گزینه‌های بیشتر"
            aria-label={`گزینه‌های بیشتر برای ${name}`}
            aria-haspopup="menu"
            aria-expanded={menu === 'more'}
            aria-controls="project-more-menu"
            onClick={(event) => {
              const trigger = event.currentTarget;
              if (menu === 'more') {
                closeMenu(true);
              } else {
                showMenu('more', trigger);
              }
            }}
            onKeyDown={(event) => onTriggerKeyDown('more', event)}
          >
            <Ellipsis size={17} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div class="flex shrink-0 items-center gap-1.5">
          {copied && (
            <span class="inline-flex items-center text-success" aria-hidden="true">
              <Check size={15} strokeWidth={1.75} />
            </span>
          )}
          <button
            ref={shareTriggerRef}
            type="button"
            class="btn-outline h-8 px-2.5"
            title="اشتراک‌گذاری"
            aria-label="اشتراک‌گذاری"
            aria-haspopup="menu"
            aria-expanded={menu === 'share'}
            aria-controls="project-share-menu"
            onClick={(event) => handleShare(event.currentTarget)}
            onKeyDown={(event) => onTriggerKeyDown('share', event)}
          >
            <Share2 size={15} strokeWidth={1.75} aria-hidden="true" />
            <span class="hidden sm:inline" dir="auto">
              اشتراک‌گذاری
            </span>
          </button>
          <button
            type="button"
            class="icon-btn h-8 w-8"
            title={
              (isDesktop ? aboutOpen : sheetOpen) ? 'بستن پنل جزئیات' : 'نمایش پنل جزئیات'
            }
            aria-label={
              (isDesktop ? aboutOpen : sheetOpen) ? 'بستن پنل جزئیات' : 'نمایش پنل جزئیات'
            }
            aria-expanded={isDesktop ? aboutOpen : sheetOpen}
            aria-controls={isDesktop ? 'project-about' : 'project-about-sheet'}
            onClick={() => {
              if (window.matchMedia('(min-width: 1024px)').matches) {
                setAboutOpen(!aboutOpen);
              } else {
                setSheetOpen(!sheetOpen);
              }
            }}
          >
            {(isDesktop ? aboutOpen : sheetOpen) ? (
              <PanelRightClose size={16} strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <PanelRightOpen size={16} strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <span role="status" aria-live="polite" class="sr-only">
        {status}
      </span>

      {menu && menuPos && typeof document !== 'undefined'
        ? createPortal(menuContent, document.body)
        : null}
    </>
  );
}

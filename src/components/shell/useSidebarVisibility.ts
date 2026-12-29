import { useCallback, useEffect, useLayoutEffect, useState } from 'preact/hooks';
import { DESKTOP_MEDIA_QUERY } from '../explorer/layout';
import {
  readStoredSidebarCollapsed,
  saveStoredSidebarCollapsed,
} from '../../lib/prefs';
import { classifySidebarSwipe } from '../../lib/sidebar-swipe';

export interface SidebarVisibility {
  collapsed: boolean;
  drawerOpen: boolean;
  ready: boolean;
  setDrawerOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  closeSidebar: () => void;
}

export interface SidebarVisibilityOptions {
  /** Swipes are ignored while the search dialog is open. */
  paletteOpen?: boolean;
}

/** Editable controls and horizontal scrollers own their touch gestures. */
function ignoresSwipeStart(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;

  let element: Element | null = target;
  while (element && element !== document.body && element !== document.documentElement) {
    if (element instanceof HTMLElement && element.isContentEditable) return true;

    const tag = element.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;

    const style = getComputedStyle(element);
    const scrollsHorizontally =
      (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
      element.scrollWidth > element.clientWidth + 1;
    if (scrollsHorizontally) return true;

    element = element.parentElement;
  }

  return false;
}

/**
 * Shared sidebar open/closed state for the home explorer and every secondary
 * page. The saved desktop collapsed preference (`sudo98-sidebar-collapsed`) is
 * restored on mount and written back on every desktop toggle; below the lg
 * breakpoint the same components render a temporary mobile drawer.
 *
 * On mobile, a clearly horizontal touch swipe opens the drawer (from left to
 * right) or closes it (from right to left). The gesture is measured passively so native
 * vertical scrolling is never blocked.
 */
export function useSidebarVisibility({
  paletteOpen = false,
}: SidebarVisibilityOptions = {}): SidebarVisibility {
  const [collapsed, setCollapsed] = useState(
    () => typeof document !== 'undefined' && document.documentElement.dataset.sidebarCollapsed === '1',
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = readStoredSidebarCollapsed();
    if (stored !== null) setCollapsed(stored);
    setReady(true);

    const onResize = () => {
      if (window.matchMedia(DESKTOP_MEDIA_QUERY).matches) setDrawerOpen(false);
    };

    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (ready) saveStoredSidebarCollapsed(collapsed);
  }, [ready, collapsed]);

  useLayoutEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.sidebarCollapsed = collapsed ? '1' : '0';
    }
  }, [collapsed]);

  useEffect(() => {
    if (paletteOpen) return;

    let start: { x: number; y: number } | null = null;

    const onTouchStart = (event: TouchEvent) => {
      start = null;
      if (event.touches.length !== 1) return;
      if (window.matchMedia(DESKTOP_MEDIA_QUERY).matches) return;
      if (ignoresSwipeStart(event.target)) return;

      const touch = event.touches[0];
      start = { x: touch.clientX, y: touch.clientY };
    };

    const onTouchEnd = (event: TouchEvent) => {
      if (!start || event.changedTouches.length !== 1) {
        start = null;
        return;
      }

      const touch = event.changedTouches[0];
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      start = null;

      const action = classifySidebarSwipe(dx, dy);
      if (action === 'open' && !drawerOpen) setDrawerOpen(true);
      else if (action === 'close' && drawerOpen) setDrawerOpen(false);
    };

    const onTouchCancel = () => {
      start = null;
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchCancel, { passive: true });
    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchCancel);
    };
  }, [drawerOpen, paletteOpen]);

  const toggleSidebar = useCallback(() => {
    if (window.matchMedia(DESKTOP_MEDIA_QUERY).matches) {
      setCollapsed((value) => !value);
    } else {
      setDrawerOpen((value) => !value);
    }
  }, []);

  const closeSidebar = useCallback(() => {
    if (window.matchMedia(DESKTOP_MEDIA_QUERY).matches) {
      setCollapsed(true);
    } else {
      setDrawerOpen(false);
    }
  }, []);

  return {
    collapsed,
    drawerOpen,
    ready,
    setDrawerOpen,
    toggleSidebar,
    closeSidebar,
  };
}

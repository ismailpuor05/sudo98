import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { DESKTOP_MEDIA_QUERY } from '../explorer/layout';
import {
  readStoredSidebarCollapsed,
  saveStoredSidebarCollapsed,
} from '../../lib/prefs';
import {
  classifySidebarSwipe,
  isSidebarSwipeStart,
  shouldCommitSidebarSwipe,
  sidebarSwipeProgress,
} from '../../lib/sidebar-swipe';

const DRAWER_TRANSITION_MS = 180;
const SWIPE_START_VERTICAL_ABORT = 12;
const VELOCITY_WINDOW_MS = 120;

export interface SidebarVisibility {
  collapsed: boolean;
  drawerOpen: boolean;
  /** True while the drawer is open, dragging, or animating closed. */
  drawerMounted: boolean;
  ready: boolean;
  setDrawerOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  closeSidebar: () => void;
}

export interface SidebarVisibilityOptions {
  /** Swipes are ignored while the search dialog is open. */
  paletteOpen?: boolean;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement.classList.contains('reduced-motion')
  );
}

/** Editable controls, carousels, and horizontal scrollers own their gestures. */
function ignoresSwipeStart(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest('[data-carousel]')) return true;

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

interface TouchSample {
  x: number;
  t: number;
}

interface SwipeGesture {
  startX: number;
  startY: number;
  startOpen: boolean;
  active: boolean;
  aborted: boolean;
  lastX: number;
  samples: TouchSample[];
}

/**
 * Shared sidebar open/closed state for the home explorer and every secondary
 * page. The saved desktop collapsed preference (`sudo98-sidebar-collapsed`) is
 * restored on mount and written back on every desktop toggle; below the lg
 * breakpoint the same components render a temporary mobile drawer.
 *
 * On mobile the drawer tracks the finger during a clearly horizontal swipe
 * (after ~20px) while a backdrop fades with it. Release commits past ~35% of
 * the width or on a quick flick; otherwise it slides back. Gestures starting
 * in inputs, carousels or horizontal scrollers are ignored.
 */
export function useSidebarVisibility({
  paletteOpen = false,
}: SidebarVisibilityOptions = {}): SidebarVisibility {
  const [collapsed, setCollapsed] = useState(
    () => typeof document !== 'undefined' && document.documentElement.dataset.sidebarCollapsed === '1',
  );
  const [drawerOpen, setDrawerOpenState] = useState(false);
  const [drawerMounted, setDrawerMounted] = useState(false);
  const [ready, setReady] = useState(false);

  const drawerOpenRef = useRef(false);
  const drawerMountedRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const applyDrawerProgress = useCallback((progress: number) => {
    if (typeof document === 'undefined') return;
    const clamped = Math.min(1, Math.max(0, progress));
    document.documentElement.style.setProperty('--drawer-progress', String(clamped));
  }, []);

  const finishOpen = useCallback(() => {
    clearCloseTimer();
    applyDrawerProgress(1);
    drawerMountedRef.current = true;
    setDrawerMounted(true);
    drawerOpenRef.current = true;
    setDrawerOpenState(true);
  }, [applyDrawerProgress, clearCloseTimer]);

  const finishClosed = useCallback(() => {
    clearCloseTimer();
    applyDrawerProgress(0);
    drawerOpenRef.current = false;
    setDrawerOpenState(false);
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.drawerDragging = 'false';
    }
    if (!drawerMountedRef.current) return;

    if (prefersReducedMotion()) {
      drawerMountedRef.current = false;
      setDrawerMounted(false);
      return;
    }

    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      if (drawerOpenRef.current) return;
      drawerMountedRef.current = false;
      setDrawerMounted(false);
    }, DRAWER_TRANSITION_MS);
  }, [applyDrawerProgress, clearCloseTimer]);

  const setDrawerOpen = useCallback(
    (open: boolean) => {
      if (open) finishOpen();
      else finishClosed();
    },
    [finishClosed, finishOpen],
  );

  useEffect(() => {
    const stored = readStoredSidebarCollapsed();
    if (stored !== null) setCollapsed(stored);
    setReady(true);

    const onResize = () => {
      if (!window.matchMedia(DESKTOP_MEDIA_QUERY).matches) return;
      clearCloseTimer();
      applyDrawerProgress(0);
      document.documentElement.dataset.drawerDragging = 'false';
      drawerOpenRef.current = false;
      setDrawerOpenState(false);
      drawerMountedRef.current = false;
      setDrawerMounted(false);
    };

    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      clearCloseTimer();
      if (typeof document !== 'undefined') {
        document.documentElement.dataset.drawerDragging = 'false';
      }
    };
  }, [applyDrawerProgress, clearCloseTimer]);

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

    let gesture: SwipeGesture | null = null;
    let suppressClickUntil = 0;
    const now = () =>
      typeof performance !== 'undefined' ? performance.now() : Date.now();

    const stopDraggingVisual = () => {
      document.documentElement.dataset.drawerDragging = 'false';
    };

    const snapBack = (activeGesture: SwipeGesture) => {
      stopDraggingVisual();
      if (activeGesture.startOpen) finishOpen();
      else finishClosed();
    };

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) {
        if (gesture?.active) {
          const activeGesture = gesture;
          gesture = null;
          snapBack(activeGesture);
        } else {
          gesture = null;
        }
        return;
      }

      gesture = null;
      if (window.matchMedia(DESKTOP_MEDIA_QUERY).matches) return;
      if (ignoresSwipeStart(event.target)) return;

      const touch = event.touches[0];
      const time = now();
      gesture = {
        startX: touch.clientX,
        startY: touch.clientY,
        startOpen: drawerOpenRef.current,
        active: false,
        aborted: false,
        lastX: touch.clientX,
        samples: [{ x: touch.clientX, t: time }],
      };
    };

    const onTouchMove = (event: TouchEvent) => {
      const current = gesture;
      if (!current || current.aborted) return;

      if (event.touches.length !== 1) {
        gesture = null;
        if (current.active) snapBack(current);
        return;
      }

      const touch = event.touches[0];
      const dx = touch.clientX - current.startX;
      const dy = touch.clientY - current.startY;
      const time = now();
      current.samples.push({ x: touch.clientX, t: time });
      if (current.samples.length > 12) current.samples.shift();

      if (!current.active) {
        // Let native vertical scrolling win as soon as it clearly starts.
        if (Math.abs(dy) >= SWIPE_START_VERTICAL_ABORT && Math.abs(dy) > Math.abs(dx)) {
          current.aborted = true;
          return;
        }
        if (!isSidebarSwipeStart(dx, dy)) return;

        const direction = classifySidebarSwipe(dx, dy);
        const expected = current.startOpen ? 'close' : 'open';
        if (direction !== expected) {
          current.aborted = true;
          return;
        }

        current.active = true;
        document.documentElement.dataset.drawerDragging = 'true';
        if (!current.startOpen && !drawerMountedRef.current) {
          drawerMountedRef.current = true;
          setDrawerMounted(true);
        }
      }

      event.preventDefault();
      current.lastX = touch.clientX;
      const width = window.innerWidth || 1;
      applyDrawerProgress(sidebarSwipeProgress(dx, width, current.startOpen));
    };

    const onTouchEnd = (event: TouchEvent) => {
      const current = gesture;
      gesture = null;
      if (!current || !current.active) return;

      const touch = event.changedTouches[0];
      const endX = touch ? touch.clientX : current.lastX;
      const endTime = now();
      const width = window.innerWidth || 1;
      const progress = sidebarSwipeProgress(endX - current.startX, width, current.startOpen);
      applyDrawerProgress(progress);

      const recent = current.samples.filter((sample) => endTime - sample.t <= VELOCITY_WINDOW_MS);
      const first = recent[0];
      const elapsed = first ? endTime - first.t : 0;
      const velocity = first && elapsed > 0 ? (endX - first.x) / elapsed : 0;
      const opening = !current.startOpen;
      const commit = shouldCommitSidebarSwipe(progress, velocity, opening);

      stopDraggingVisual();
      suppressClickUntil = now() + 250;
      if (opening) {
        if (commit) finishOpen();
        else finishClosed();
      } else if (commit) {
        finishClosed();
      } else {
        finishOpen();
      }
    };

    const onTouchCancel = () => {
      const current = gesture;
      gesture = null;
      if (!current || !current.active) return;
      snapBack(current);
    };

    const onClickCapture = (event: MouseEvent) => {
      if (!suppressClickUntil) return;
      if (now() > suppressClickUntil) {
        suppressClickUntil = 0;
        return;
      }
      suppressClickUntil = 0;
      event.preventDefault();
      event.stopPropagation();
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchCancel, { passive: true });
    window.addEventListener('click', onClickCapture, true);
    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchCancel);
      window.removeEventListener('click', onClickCapture, true);
    };
  }, [applyDrawerProgress, finishClosed, finishOpen, paletteOpen]);

  const toggleSidebar = useCallback(() => {
    if (window.matchMedia(DESKTOP_MEDIA_QUERY).matches) {
      setCollapsed((value) => !value);
    } else {
      setDrawerOpen(!drawerOpenRef.current);
    }
  }, [setDrawerOpen]);

  const closeSidebar = useCallback(() => {
    if (window.matchMedia(DESKTOP_MEDIA_QUERY).matches) {
      setCollapsed(true);
    } else {
      setDrawerOpen(false);
    }
  }, [setDrawerOpen]);

  return {
    collapsed,
    drawerOpen,
    drawerMounted,
    ready,
    setDrawerOpen,
    toggleSidebar,
    closeSidebar,
  };
}

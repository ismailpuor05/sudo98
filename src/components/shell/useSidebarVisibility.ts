import { useCallback, useEffect, useState } from 'preact/hooks';
import { DESKTOP_MEDIA_QUERY } from '../explorer/layout';
import {
  readStoredSidebarCollapsed,
  saveStoredSidebarCollapsed,
} from '../../lib/prefs';

export interface SidebarVisibility {
  collapsed: boolean;
  drawerOpen: boolean;
  ready: boolean;
  setDrawerOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  closeSidebar: () => void;
}

/**
 * Shared sidebar open/closed state for the home explorer and every secondary
 * page. The saved desktop collapsed preference (`sudo98-sidebar-collapsed`) is
 * restored on mount and written back on every desktop toggle; below the lg
 * breakpoint the same components render a temporary mobile drawer.
 */
export function useSidebarVisibility(): SidebarVisibility {
  const [collapsed, setCollapsed] = useState(false);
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

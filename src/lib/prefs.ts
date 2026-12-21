// Small localStorage preferences with safe fallbacks. Every access is wrapped
// in try/catch so private mode or blocked storage never breaks the UI.
// URL params always win over these saved values (see Explorer.tsx).

import type { CatalogView } from './url-state';

export const VIEW_STORAGE_KEY = 'sudo98-view';
export const SIDEBAR_STORAGE_KEY = 'sudo98-sidebar-collapsed';

function readItem(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeItem(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage may be unavailable */
  }
}

export function readStoredView(): CatalogView | null {
  const value = readItem(VIEW_STORAGE_KEY);
  return value === 'grid' || value === 'list' ? value : null;
}

export function saveStoredView(view: CatalogView): void {
  writeItem(VIEW_STORAGE_KEY, view);
}

export function readStoredSidebarCollapsed(): boolean | null {
  const value = readItem(SIDEBAR_STORAGE_KEY);
  if (value === '1') return true;
  if (value === '0') return false;
  return null;
}

export function saveStoredSidebarCollapsed(collapsed: boolean): void {
  writeItem(SIDEBAR_STORAGE_KEY, collapsed ? '1' : '0');
}

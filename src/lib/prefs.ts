// Small localStorage preferences with safe fallbacks. Every access is wrapped
// in try/catch so private mode or blocked storage never breaks the UI.
// URL params always win over these saved values (see Explorer.tsx).

import type { CatalogView } from './url-state';

export const VIEW_STORAGE_KEY = 'sudo98-view';
export const SIDEBAR_STORAGE_KEY = 'sudo98-sidebar-collapsed';
export const GROUPS_STORAGE_KEY = 'sudo98-sidebar-groups';

// Sidebar section ids whose open/closed state is persisted.
export const GROUP_QUICK_FILTERS = 'quick-filters';
export const GROUP_RECENTS = 'recents';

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

/** Group open/closed map; malformed or non-boolean entries are dropped. */
export function readStoredGroupState(): Record<string, boolean> {
  const raw = readItem(GROUPS_STORAGE_KEY);
  if (!raw) return {};

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};

    const state: Record<string, boolean> = {};
    for (const [id, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === 'boolean') state[id] = value;
    }
    return state;
  } catch {
    return {};
  }
}

/** Sections are open by default until the user collapses them. */
export function isGroupOpen(state: Record<string, boolean>, id: string): boolean {
  return state[id] ?? true;
}

export function saveStoredGroupOpen(id: string, open: boolean): void {
  const state = readStoredGroupState();
  state[id] = open;
  writeItem(GROUPS_STORAGE_KEY, JSON.stringify(state));
}

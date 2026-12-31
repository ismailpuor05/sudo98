// Small localStorage preferences with safe fallbacks. Every access is wrapped
// in try/catch so private mode or blocked storage never breaks the UI.
// URL params always win over these saved values (see Explorer.tsx).

import type { CatalogSort, CatalogView } from './url-state';

export const VIEW_STORAGE_KEY = 'sudo98-view';
export const SORT_STORAGE_KEY = 'sudo98-sort';
export const SIDEBAR_STORAGE_KEY = 'sudo98-sidebar-collapsed';
export const SIDEBAR_WIDTH_STORAGE_KEY = 'sudo98-sidebar-width';
export const PROJECT_ABOUT_STORAGE_KEY = 'sudo98-project-about-open';

export const SIDEBAR_WIDTH_MIN = 234;
export const SIDEBAR_WIDTH_MAX = 500;
export const SIDEBAR_WIDTH_DEFAULT = 256;
export const SIDEBAR_WIDTH_STEP = 16;

export type SidebarSectionId = 'pinned' | 'recents';

// Sidebar section open/closed state keys.
export const SIDEBAR_SECTION_KEYS: Record<SidebarSectionId, string> = {
  pinned: 'sudo98-sidebar-pinned-open',
  recents: 'sudo98-sidebar-recents-open',
};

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

export function readStoredSort(): CatalogSort | null {
  const value = readItem(SORT_STORAGE_KEY);
  return value === 'updated' ||
    value === 'added' ||
    value === 'stars' ||
    value === 'name'
    ? value
    : null;
}

export function saveStoredSort(sort: CatalogSort): void {
  writeItem(SORT_STORAGE_KEY, sort);
}

/** Saved About-panel open state on project pages; null means first visit. */
export function readStoredAboutOpen(): boolean | null {
  const value = readItem(PROJECT_ABOUT_STORAGE_KEY);
  if (value === '1') return true;
  if (value === '0') return false;
  return null;
}

export function saveStoredAboutOpen(open: boolean): void {
  writeItem(PROJECT_ABOUT_STORAGE_KEY, open ? '1' : '0');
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

/** Clamp a sidebar width into the supported range; invalid values fall back. */
export function clampSidebarWidth(value: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return SIDEBAR_WIDTH_DEFAULT;
  }
  return Math.min(SIDEBAR_WIDTH_MAX, Math.max(SIDEBAR_WIDTH_MIN, value));
}

/** Parse a stored width string; empty/malformed values use the default. */
export function parseSidebarWidth(raw: string | null): number {
  if (raw === null || raw.trim() === '') return SIDEBAR_WIDTH_DEFAULT;
  const value = Number(raw);
  if (!Number.isFinite(value)) return SIDEBAR_WIDTH_DEFAULT;
  return clampSidebarWidth(value);
}

export function readStoredSidebarWidth(): number {
  return parseSidebarWidth(readItem(SIDEBAR_WIDTH_STORAGE_KEY));
}

export function saveStoredSidebarWidth(width: number): void {
  writeItem(SIDEBAR_WIDTH_STORAGE_KEY, String(clampSidebarWidth(width)));
}

/** Null means the section has no stored preference yet. */
export function readStoredSectionOpen(section: SidebarSectionId): boolean | null {
  const value = readItem(SIDEBAR_SECTION_KEYS[section]);
  if (value === '1') return true;
  if (value === '0') return false;
  return null;
}

export function saveStoredSectionOpen(section: SidebarSectionId, open: boolean): void {
  writeItem(SIDEBAR_SECTION_KEYS[section], open ? '1' : '0');
}

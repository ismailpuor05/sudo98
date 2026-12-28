// Optional sidebar item visibility. We persist the hidden item ids so any new
// optional sidebar item (including a newly curated collection) is visible by
// default. Every localStorage access is wrapped in try/catch.

export const SIDEBAR_HIDDEN_STORAGE_KEY = 'sudo98-sidebar-hidden';

export interface SidebarOptionalItem {
  id: string;
  label: string;
}

/** Built-in optional rows; search, submit and all projects are never optional. */
export const SIDEBAR_OPTIONAL_ITEMS: readonly SidebarOptionalItem[] = [
  { id: 'persian', label: 'برترین‌های فارسی' },
  { id: 'hot', label: 'داغ‌های امروز' },
  { id: 'support', label: 'نیاز به حمایت' },
];

/** Namespace collection ids so they cannot collide with built-in row ids. */
export function collectionSidebarItemId(collectionId: string): string {
  return `collection:${collectionId}`;
}

/** Validate raw JSON from storage; malformed entries and duplicates are dropped. */
export function parseHiddenSidebarItems(raw: string | null): string[] {
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const hidden: string[] = [];
    for (const item of parsed) {
      if (typeof item !== 'string') continue;
      const id = item.trim();
      if (!id || hidden.includes(id)) continue;
      hidden.push(id);
    }
    return hidden;
  } catch {
    return [];
  }
}

export function isSidebarItemVisible(hidden: readonly string[], itemId: string): boolean {
  return !hidden.includes(itemId);
}

/** Add/remove one item from the hidden list while preserving all others. */
export function setSidebarItemVisible(
  hidden: readonly string[],
  itemId: string,
  visible: boolean,
): string[] {
  const without = hidden.filter((id) => id !== itemId);
  return visible ? without : [...without, itemId];
}

export function loadHiddenSidebarItems(): string[] {
  try {
    return parseHiddenSidebarItems(localStorage.getItem(SIDEBAR_HIDDEN_STORAGE_KEY));
  } catch {
    return [];
  }
}

export function saveHiddenSidebarItems(ids: readonly string[]): void {
  try {
    if (ids.length === 0) localStorage.removeItem(SIDEBAR_HIDDEN_STORAGE_KEY);
    else localStorage.setItem(SIDEBAR_HIDDEN_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    /* storage may be unavailable */
  }
}

/** «بازنشانی»: clear all hidden ids so every optional item is visible again. */
export function resetHiddenSidebarItems(): void {
  saveHiddenSidebarItems([]);
}

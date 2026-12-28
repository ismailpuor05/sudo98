// Optional sidebar item visibility and ordering. We persist the hidden item
// ids so any new optional item (including a newly curated collection) is
// visible by default, and persist the item order separately. Every
// localStorage access is wrapped in try/catch.

import {
  SIDEBAR_OPTIONAL_ITEMS,
  SIDEBAR_REQUIRED_ITEMS,
  collectionSidebarItemId,
  type SidebarOptionalItem,
} from './sidebar-items.ts';

export { SIDEBAR_OPTIONAL_ITEMS, SIDEBAR_REQUIRED_ITEMS, collectionSidebarItemId };
export type { SidebarOptionalItem };

export const SIDEBAR_HIDDEN_STORAGE_KEY = 'sudo98-sidebar-hidden';
export const SIDEBAR_ORDER_STORAGE_KEY = 'sudo98-sidebar-order';

/** Validate raw JSON from storage; malformed entries and duplicates are dropped. */
export function parseSidebarStringList(raw: string | null): string[] {
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const items: string[] = [];
    for (const item of parsed) {
      if (typeof item !== 'string') continue;
      const id = item.trim();
      if (!id || items.includes(id)) continue;
      items.push(id);
    }
    return items;
  } catch {
    return [];
  }
}

/** Backwards-compatible alias for the hidden-items parser. */
export function parseHiddenSidebarItems(raw: string | null): string[] {
  return parseSidebarStringList(raw);
}

/** Backwards-compatible alias for the order parser. */
export function parseSidebarOrder(raw: string | null): string[] {
  return parseSidebarStringList(raw);
}

/**
 * Normalize a stored order against the current item ids: keep known unique
 * ids in their stored order, then append newly introduced items in their
 * default order. Every row (including search/submit/all projects) is movable.
 */
export function normalizeSidebarOrder(
  stored: readonly string[],
  expectedIds: readonly string[],
): string[] {
  const expected = new Set(expectedIds);
  const seen = new Set<string>();
  const result: string[] = [];

  for (const id of stored) {
    if (!expected.has(id) || seen.has(id)) continue;
    seen.add(id);
    result.push(id);
  }

  for (const id of expectedIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    result.push(id);
  }

  return result;
}

/** Move one item to an index (clamped); returns a new array. */
export function moveSidebarItem(
  order: readonly string[],
  itemId: string,
  toIndex: number,
): string[] {
  const from = order.indexOf(itemId);
  if (from === -1) return [...order];

  const target = Math.max(0, Math.min(order.length - 1, Math.trunc(toIndex)));
  if (target === from) return [...order];

  const next = [...order];
  next.splice(from, 1);
  next.splice(target, 0, itemId);
  return next;
}

export function moveSidebarItemByOffset(
  order: readonly string[],
  itemId: string,
  offset: -1 | 1,
): string[] {
  const from = order.indexOf(itemId);
  if (from === -1) return [...order];
  return moveSidebarItem(order, itemId, from + offset);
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

export function loadSidebarOrder(expectedIds: readonly string[]): string[] {
  try {
    return normalizeSidebarOrder(
      parseSidebarOrder(localStorage.getItem(SIDEBAR_ORDER_STORAGE_KEY)),
      expectedIds,
    );
  } catch {
    return normalizeSidebarOrder([], expectedIds);
  }
}

export function saveSidebarOrder(ids: readonly string[]): void {
  try {
    localStorage.setItem(SIDEBAR_ORDER_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    /* storage may be unavailable */
  }
}

/** «بازنشانی»: clear hidden ids so every sidebar item is visible again. */
export function resetHiddenSidebarItems(): void {
  saveHiddenSidebarItems([]);
}

/** «بازنشانی»: remove the stored order so the default order returns. */
export function resetSidebarOrder(): void {
  try {
    localStorage.removeItem(SIDEBAR_ORDER_STORAGE_KEY);
  } catch {
    /* storage may be unavailable */
  }
}

// Unified sidebar item registry shared by the sidebar renderer and the
// customization submenu. Kept dependency-free so Node tests can import it.

import type { CollectionLink } from './types.ts';

export type SidebarItemKind = 'required' | 'optional' | 'collection';

export interface SidebarItemDefinition {
  id: string;
  label: string;
  kind: SidebarItemKind;
  /** Named lucide icon key, resolved inside the sidebar components. */
  icon: string;
  /** Set for curated collections; matches the collection id. */
  collectionId?: string;
  /** True when a defined collection currently has no matching projects. */
  empty?: boolean;
}

export interface SidebarRequiredItem extends SidebarItemDefinition {
  kind: 'required';
}

export interface SidebarOptionalItem extends SidebarItemDefinition {
  kind: 'optional';
}

/** Built-in primary rows; first in the default order, but can be hidden or reordered. */
export const SIDEBAR_REQUIRED_ITEMS: readonly SidebarRequiredItem[] = [
  { id: 'search', label: 'جستجو', kind: 'required', icon: 'Search' },
  { id: 'submit', label: 'ثبت پروژه', kind: 'required', icon: 'Plus' },
  { id: 'all', label: 'همه پروژه‌ها', kind: 'required', icon: 'LayoutGrid' },
];

/** Optional built-in rows; hidden/shown from the customization submenu. */
export const SIDEBAR_OPTIONAL_ITEMS: readonly SidebarOptionalItem[] = [
  { id: 'persian', label: 'برترین‌های فارسی', kind: 'optional', icon: 'Sparkles' },
  { id: 'hot', label: 'داغ‌های امروز', kind: 'optional', icon: 'Flame' },
  { id: 'support', label: 'نیاز به حمایت', kind: 'optional', icon: 'HeartHandshake' },
];

const REQUIRED_IDS = new Set(SIDEBAR_REQUIRED_ITEMS.map((item) => item.id));

export function isRequiredSidebarItem(itemId: string): boolean {
  return REQUIRED_IDS.has(itemId);
}

/** Namespace collection ids so they cannot collide with built-in row ids. */
export function collectionSidebarItemId(collectionId: string): string {
  return `collection:${collectionId}`;
}

/**
 * Build the full ordered item registry: required, optional, then every
 * authored collection. Empty collections are included for the customizer but
 * marked empty so the sidebar renderer skips them.
 */
export function buildSidebarItems(
  allCollections: readonly CollectionLink[],
  nonEmptyCollectionIds: readonly string[],
): SidebarItemDefinition[] {
  const nonEmpty = new Set(nonEmptyCollectionIds);

  return [
    ...SIDEBAR_REQUIRED_ITEMS.map((item) => ({ ...item })),
    ...SIDEBAR_OPTIONAL_ITEMS.map((item) => ({ ...item })),
    ...allCollections.map((collection) => ({
      id: collectionSidebarItemId(collection.id),
      label: collection.title,
      kind: 'collection' as const,
      icon: collection.icon,
      collectionId: collection.id,
      empty: !nonEmpty.has(collection.id),
    })),
  ];
}

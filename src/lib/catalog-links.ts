// Catalog URLs for sidebar actions on non-home pages. Every link goes through
// the shared url-state helpers so parsing it restores exactly the same filter
// state as the in-place home explorer controls.

import {
  buildCatalogHref,
  type CatalogUrlState,
  type ParamGroupLike,
} from './url-state.ts';

export type SidebarPreset = 'all';

const DEFAULT_CATALOG_STATE: CatalogUrlState = {
  q: '',
  scope: 'all',
  sort: 'updated',
  view: 'grid',
  collection: null,
  facets: {},
  quickFilters: [],
};

/** Link to the unfiltered catalog from non-home pages. */
export function buildSidebarPresetHref(
  _preset: SidebarPreset,
  groups: ParamGroupLike[],
  base?: string,
): string {
  return buildCatalogHref(DEFAULT_CATALOG_STATE, groups, base);
}

/** Link to the catalog filtered by one taxonomy group/node tag. */
export function buildSidebarTagHref(
  groupId: string,
  nodeId: string,
  groups: ParamGroupLike[],
  base?: string,
): string {
  return buildCatalogHref(
    {
      ...DEFAULT_CATALOG_STATE,
      facets: { [groupId]: [nodeId] },
    },
    groups,
    base,
  );
}

/** Link to the home catalog filtered by one curated collection. */
export function buildSidebarCollectionHref(
  collectionId: string,
  groups: ParamGroupLike[],
  base?: string,
): string {
  return buildCatalogHref(
    {
      ...DEFAULT_CATALOG_STATE,
      collection: collectionId,
    },
    groups,
    base,
    [collectionId],
  );
}

// On-demand palette data loader for pages that do not already embed the full
// catalog. Search/MiniSearch, facet counts and the palette chunk stay out of
// the initial workspace bundle until the user opens the dialog.

import { withBase } from './url';
import type { FacetGroupView } from './filters';
import type { createProjectSearch } from './search';
import type { Catalog, Project } from './types';

export type ProjectSearchIndex = ReturnType<typeof createProjectSearch>;

export interface PaletteData {
  projects: Project[];
  categories: FacetGroupView[];
  searchIndex: ProjectSearchIndex;
}

export async function loadPaletteData(signal?: AbortSignal): Promise<PaletteData> {
  const [response, search, filters, facets] = await Promise.all([
    fetch(withBase('data/catalog.json'), { signal }),
    import('./search'),
    import('./filters'),
    import('./facets'),
  ]);

  if (!response.ok) {
    throw new Error(`Could not load catalog.json (${response.status})`);
  }

  const catalog = (await response.json()) as Catalog;
  const topicLabels = facets.taxonomyGroupLabels(catalog.taxonomy, 'topics');
  const counts = filters.computeFacetCounts(catalog.projects, catalog.taxonomy, {});

  return {
    projects: catalog.projects,
    categories: filters.buildFacetView(catalog.taxonomy, counts, ''),
    searchIndex: search.createProjectSearch(catalog.projects, topicLabels),
  };
}

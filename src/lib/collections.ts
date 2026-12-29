// Pure helpers for curated sidebar collections. Membership is explicit: a
// project matches when it has one of the collection's topics OR its slug is
// listed. Platform data is never inspected, so Linux projects are not added
// automatically. Dependency-free so Node's test runner can load it directly.

import type { Collection, CollectionDefinition } from './types.ts';

export interface CollectionProjectLike {
  slug: string;
  category?: string;
  tags: readonly string[];
}

/** Union of explicit topic ids and project slugs (no platform matching). */
export function collectionMatchesProject(
  collection: Pick<CollectionDefinition, 'categories' | 'tags' | 'projects'>,
  project: CollectionProjectLike,
): boolean {
  const categoryMatch = collection.categories.some(
    (category) => project.category === category,
  );
  const tagMatch = collection.tags.some((tag) => project.tags.includes(tag));
  const slugMatch = collection.projects.includes(project.slug);
  return categoryMatch || tagMatch || slugMatch;
}

/**
 * Resolve curated definitions against the current catalog. Unknown topics or
 * slugs simply match nothing, and collections with zero projects are omitted.
 */
export function resolveCollections(
  definitions: readonly CollectionDefinition[],
  projects: readonly CollectionProjectLike[],
): Collection[] {
  const resolved: Collection[] = [];

  for (const definition of definitions) {
    const projectSlugs = projects
      .filter((project) => collectionMatchesProject(definition, project))
      .map((project) => project.slug);

    if (projectSlugs.length === 0) continue;

    resolved.push({
      id: definition.id,
      title: definition.title,
      icon: definition.icon,
      categories: [...definition.categories],
      tags: [...definition.tags],
      projects: [...definition.projects],
      projectSlugs,
    });
  }

  return resolved;
}

/** Keep only projects belonging to the selected resolved collection. */
export function filterProjectsByCollection<T extends { slug: string }>(
  projects: readonly T[],
  collection: Pick<Collection, 'projectSlugs'> | null,
): T[] {
  if (!collection) return [...projects];
  const slugs = new Set(collection.projectSlugs);
  return projects.filter((project) => slugs.has(project.slug));
}

import { getCollection } from 'astro:content';
import { load } from 'js-yaml';
import collectionsRaw from '../data/collections.yml?raw';
import statsRaw from '../data/stats.json';
import taxonomyRaw from '../data/taxonomy.yml?raw';
import {
  collectionsFileSchema,
  statsFileSchema,
  taxonomyFileSchema,
} from './schemas';
import { resolveCollections } from './collections';
import { renderProjectDescription } from './markdown';
import { getRepoOwner } from './project-detail';
import { readGitAddedDates } from './added-dates';
import { parseVideoUrl } from './videos';
import type {
  Catalog,
  FacetMatch,
  Install,
  Project,
  ProjectData,
  Taxonomy,
  TaxonomyGroup,
  TaxonomyNode,
  TaxonomySource,
} from './types';

/** Optional long descriptions live next to the YAML, keyed by file name. */
const projectDescriptions = import.meta.glob('../content/projects/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

function parseYaml(raw: string, fileName: string): unknown {
  try {
    return load(raw);
  } catch (error) {
    throw new Error(`Could not parse ${fileName}: ${(error as Error).message}`);
  }
}

let gitAddedDates: Map<string, string> | null = null;

function addedDates(): Map<string, string> {
  if (!gitAddedDates) gitAddedDates = readGitAddedDates();
  return gitAddedDates;
}

function buildProject(
  slug: string,
  data: ProjectData,
  stats: Catalog['projects'][number]['stats'],
  descriptionSource: string | undefined,
): Project {
  const installs: Install[] = data.installs;
  const primaryInstall = installs.find((install) => install.primary) ?? installs[0] ?? null;
  const owner = getRepoOwner(data.repo);
  const authoredAdded = data.added_at?.trim();
  const addedAt = authoredAdded || addedDates().get(slug) || null;

  const videos = (data.videos ?? []).map((value) => {
    const video = parseVideoUrl(value);
    if (!video) {
      throw new Error(
        `Project "${slug}" has an unsupported video URL "${value}". ` +
          'Use a canonical Aparat or YouTube watch URL.',
      );
    }
    return video;
  });

  return {
    ...data,
    slug,
    links: data.links ?? [],
    videos,
    long_description: renderProjectDescription(descriptionSource),
    package_managers: [...new Set(installs.map((install) => install.manager))],
    primary_install: primaryInstall,
    stats,
    developer: owner?.name ?? null,
    github_username: owner?.url ? owner.name : null,
    added_at: addedAt,
  };
}

function dynamicNodes(
  source: TaxonomySource,
  labels: Record<string, string>,
  projects: Project[],
): TaxonomyNode[] {
  const values = new Set<string>();

  for (const project of projects) {
    const valuesForSource: readonly (string | null)[] =
      source === 'license'
        ? [project.license]
        : source === 'language'
          ? [project.stats?.language ?? null]
          : source === 'developer'
            ? [project.developer]
            : project[source];
    for (const value of valuesForSource) {
      if (value?.trim()) values.add(value);
    }
  }

  return [...values]
    .sort((a, b) => a.localeCompare(b, 'fa'))
    .map((value) => {
      const match: FacetMatch =
        source === 'tags'
          ? { tags: [value] }
          : source === 'license'
            ? { license: [value] }
            : source === 'language'
              ? { language: [value] }
              : source === 'developer'
                ? { developer: [value] }
                : { alternative_to: [value] };

      return {
        id: value,
        label: labels[value] ?? value,
        match,
      };
    });
}

function buildTaxonomy(groups: TaxonomyGroup[], projects: Project[]): Taxonomy {
  return {
    groups: groups.map((group) => {
      if (group.kind === 'tree') {
        return { ...group, nodes: group.nodes };
      }

      return {
        ...group,
        nodes: dynamicNodes(group.source as TaxonomySource, group.labels ?? {}, projects),
      };
    }),
  };
}

function validateReferences(projects: Project[], taxonomy: Taxonomy): void {
  const packageGroup = taxonomy.groups.find((group) => group.id === 'package-managers');
  const managerIds = new Set((packageGroup?.nodes ?? []).map((node) => node.id));

  for (const project of projects) {
    for (const install of project.installs) {
      if (!managerIds.has(install.manager)) {
        throw new Error(
          `Project "${project.slug}" uses unknown install manager "${install.manager}". ` +
            'Add it to src/data/taxonomy.yml first.',
        );
      }
    }
  }
}

function descriptionSlug(path: string): string {
  return (path.split('/').pop() ?? '').replace(/\.md$/, '');
}

/**
 * The only module that reads project YAML, sidecar Markdown, taxonomy
 * and stats. Returns typed JSON that can later be served by a Rust
 * API unchanged.
 */
export async function getCatalog(): Promise<Catalog> {
  const entries = await getCollection('projects');

  const taxonomyFile = taxonomyFileSchema.parse(parseYaml(taxonomyRaw, 'src/data/taxonomy.yml'));
  const collectionsFile = collectionsFileSchema.parse(
    parseYaml(collectionsRaw, 'src/data/collections.yml'),
  );
  const stats = statsFileSchema.parse(statsRaw);

  const projectSlugs = new Set(entries.map((entry) => entry.id));
  const descriptions = new Map<string, string>();
  for (const [path, source] of Object.entries(projectDescriptions)) {
    const slug = descriptionSlug(path);
    if (!projectSlugs.has(slug)) {
      throw new Error(
        `Description file "${path}" has no matching project YAML. ` +
          'Add src/content/projects/<slug>.yml or remove the Markdown file.',
      );
    }
    descriptions.set(slug, source);
  }

  const projects = entries
    .map((entry) => {
      const data = entry.data as ProjectData;
      const descriptionSource = descriptions.get(entry.id);
      if (descriptionSource && /^\uFEFF?---[ \t]*(\r?\n|$)/.test(descriptionSource)) {
        throw new Error(
          `Description file for "${entry.id}" must be plain Markdown without frontmatter.`,
        );
      }
      return buildProject(entry.id, data, stats.projects[entry.id] ?? null, descriptionSource);
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'fa'));

  const taxonomy = buildTaxonomy(taxonomyFile.groups, projects);
  validateReferences(projects, taxonomy);
  const collections = resolveCollections(collectionsFile.collections, projects);

  return {
    generated_at: new Date().toISOString(),
    stats_generated_at: stats.generated_at,
    projects,
    taxonomy,
    collections,
    collectionDefinitions: collectionsFile.collections,
  };
}

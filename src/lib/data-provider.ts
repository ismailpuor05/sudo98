import { getCollection } from 'astro:content';
import { load } from 'js-yaml';
import roadmapRaw from '../data/roadmap.yml?raw';
import statsRaw from '../data/stats.json';
import sponsorsRaw from '../data/sponsors.yml?raw';
import taxonomyRaw from '../data/taxonomy.yml?raw';
import {
  roadmapFileSchema,
  sponsorFileSchema,
  statsFileSchema,
  taxonomyFileSchema,
} from './schemas';
import type {
  Catalog,
  FacetMatch,
  Install,
  Project,
  ProjectData,
  RoadmapItem,
  Sponsor,
  Taxonomy,
  TaxonomyGroup,
  TaxonomyNode,
  TaxonomySource,
} from './types';

function parseYaml(raw: string, fileName: string): unknown {
  try {
    return load(raw);
  } catch (error) {
    throw new Error(`Could not parse ${fileName}: ${(error as Error).message}`);
  }
}

function buildProject(
  slug: string,
  data: ProjectData,
  stats: Catalog['projects'][number]['stats'],
): Project {
  const installs: Install[] = data.installs;
  const primaryInstall = installs.find((install) => install.primary) ?? installs[0] ?? null;

  return {
    ...data,
    slug,
    package_managers: [...new Set(installs.map((install) => install.manager))],
    primary_install: primaryInstall,
    stats,
  };
}

function dynamicNodes(
  source: TaxonomySource,
  labels: Record<string, string>,
  projects: Project[],
): TaxonomyNode[] {
  const values = new Set<string>();

  for (const project of projects) {
    for (const value of project[source]) values.add(value);
  }

  return [...values]
    .sort((a, b) => a.localeCompare(b, 'fa'))
    .map((value) => {
      const match: FacetMatch =
        source === 'topics' ? { topics: [value] } : { alternative_to: [value] };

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

/**
 * The only module that reads project YAML, taxonomy, sponsors and stats.
 * Returns typed JSON that can later be served by a Rust API unchanged.
 */
export async function getCatalog(): Promise<Catalog> {
  const entries = await getCollection('projects');

  const taxonomyFile = taxonomyFileSchema.parse(parseYaml(taxonomyRaw, 'src/data/taxonomy.yml'));
  const sponsorsFile = sponsorFileSchema.parse(parseYaml(sponsorsRaw, 'src/data/sponsors.yml'));
  const stats = statsFileSchema.parse(statsRaw);

  const projects = entries
    .map((entry) => {
      const data = entry.data as ProjectData;
      return buildProject(entry.id, data, stats.projects[entry.id] ?? null);
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'fa'));

  const taxonomy = buildTaxonomy(taxonomyFile.groups, projects);
  validateReferences(projects, taxonomy);

  return {
    generated_at: new Date().toISOString(),
    stats_generated_at: stats.generated_at,
    projects,
    taxonomy,
    sponsors: sponsorsFile.sponsors,
  };
}

/** Roadmap items for /roadmap, read from src/data/roadmap.yml. */
export function getRoadmap(): RoadmapItem[] {
  const file = roadmapFileSchema.parse(parseYaml(roadmapRaw, 'src/data/roadmap.yml'));
  return file.items;
}

/** Sponsors for /sponsors, read from src/data/sponsors.yml. */
export function getSponsors(): Sponsor[] {
  const file = sponsorFileSchema.parse(parseYaml(sponsorsRaw, 'src/data/sponsors.yml'));
  return file.sponsors;
}

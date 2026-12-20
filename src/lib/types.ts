// Shared data shapes for the static catalog. These are plain JSON-friendly
// types so a future API can return the same objects without UI changes.

export const persianSupportValues = ['full', 'partial', 'none', 'unknown'] as const;
export const worksInIranValues = ['yes', 'no', 'unknown'] as const;
export const iranLinkValues = [
  'iranian_made',
  'iranian_contributors',
  'serves_iranians',
  'general',
  'unknown',
] as const;
export const platformValues = ['linux', 'windows', 'macos', 'android', 'ios', 'web'] as const;
export const interfaceValues = ['cli', 'tui', 'gui', 'web', 'library'] as const;

export type PersianSupport = (typeof persianSupportValues)[number];
export type WorksInIran = (typeof worksInIranValues)[number];
export type IranLink = (typeof iranLinkValues)[number];
export type Platform = (typeof platformValues)[number];
export type Interface = (typeof interfaceValues)[number];

export interface Install {
  manager: string;
  command: string;
  primary: boolean;
}

/** Fields authored in src/content/projects/<slug>.yml. */
export interface ProjectData {
  name: string;
  summary: string;
  description?: string;
  repo: string;
  homepage?: string;
  license: string;
  platforms: Platform[];
  interfaces: Interface[];
  installs: Install[];
  topics: string[];
  alternative_to: string[];
  persian_support: PersianSupport;
  works_in_iran: WorksInIran;
  iran_link: IranLink;
  needs_support: boolean;
  support_note?: string;
  support_url?: string;
}

/** GitHub metadata kept separately in src/data/stats.json. */
export interface ProjectStats {
  repo: string;
  stars: number | null;
  latest_version: string | null;
  released_at: string | null;
  pushed_at: string | null;
  archived: boolean | null;
  fetched_at: string;
}

export interface StatsFile {
  generated_at: string | null;
  projects: Record<string, ProjectStats>;
}

/** A project merged with derived fields and optional stats. */
export interface Project extends ProjectData {
  slug: string;
  package_managers: string[];
  primary_install: Install | null;
  stats: ProjectStats | null;
}

export interface FacetMatch {
  platforms?: Platform[];
  interfaces?: Interface[];
  package_managers?: string[];
  topics?: string[];
  alternative_to?: string[];
  persian_support?: PersianSupport[];
  works_in_iran?: WorksInIran[];
  iran_link?: IranLink[];
}

export interface TaxonomyNode {
  id: string;
  label: string;
  match: FacetMatch;
  children?: TaxonomyNode[];
}

export type TaxonomySource = 'topics' | 'alternative_to';

export interface TaxonomyGroup {
  id: string;
  label: string;
  param: string;
  kind: 'tree' | 'dynamic';
  source?: TaxonomySource;
  labels?: Record<string, string>;
  nodes: TaxonomyNode[];
}

export interface Taxonomy {
  groups: TaxonomyGroup[];
}

export interface Sponsor {
  name: string;
  url: string;
  note?: string;
}

export const roadmapStatusValues = ['done', 'doing', 'next'] as const;
export type RoadmapStatus = (typeof roadmapStatusValues)[number];

export interface RoadmapItem {
  title: string;
  status: RoadmapStatus;
  description?: string;
  help_wanted: boolean;
  /** Optional full URL to a GitHub issue for this item. */
  issue?: string;
}

export interface Catalog {
  generated_at: string;
  stats_generated_at: string | null;
  projects: Project[];
  taxonomy: Taxonomy;
  sponsors: Sponsor[];
}

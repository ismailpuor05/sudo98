import { categoryTagEquivalents } from './project-badges.ts';
import {
  APP_TAG_IDS,
  GUI_CARD_ID,
  GUI_CARD_LABEL,
  tagDisplayLabel,
} from './tag-presentation.ts';
import { TOPIC_GROUPS, topicGroupFor, type TopicGroupId } from './topic-groups.ts';
import { normalizeSearchText } from './url-state.ts';
import type { Taxonomy, TaxonomyGroup, TaxonomyNode } from './types.ts';

// Presentation order for the compact /tags directory. Empty nodes are hidden
// everywhere, but the order stays stable while a search filters entries.
export const CATEGORY_ORDER = [
  'dev-tools',
  'terminal',
  'libraries',
  'farsi',
  'network-security',
  'apps',
  'games',
  'learning-data',
] as const;

export const PLATFORM_ORDER = ['linux', 'windows', 'macos', 'android', 'ios', 'web'] as const;

export { APP_TAG_IDS, GUI_CARD_ID, GUI_CARD_LABEL };

export const DIRECTORY_SECTION_IDS = [
  'usage',
  'system',
  'languages',
  'developers',
  'apps-extensions',
  'topics',
  'package-managers',
  'licenses',
] as const;

export type DirectorySectionId = (typeof DIRECTORY_SECTION_IDS)[number];

export type TagsDirectoryScope = DirectorySectionId | 'all';

export const SECTION_LABELS: Record<DirectorySectionId, string> = {
  usage: 'کاربرد',
  system: 'سیستم',
  languages: 'زبان‌ها',
  developers: 'توسعه‌دهنده‌ها',
  'apps-extensions': 'برنامه‌ها و افزونه‌ها',
  topics: 'تگ‌ها',
  'package-managers': 'پکیج‌منیجرها',
  licenses: 'مجوزها',
};

export interface DirectoryEntry {
  id: string;
  groupId: string;
  label: string;
  count: number;
  param: string;
}

export interface DirectoryGroup {
  id: TopicGroupId;
  label: string;
  entries: DirectoryEntry[];
}

export interface DirectoryListSection {
  id: Exclude<DirectorySectionId, 'topics'>;
  label: string;
  entries: DirectoryEntry[];
}

export interface DirectoryTopicsSection {
  id: 'topics';
  label: string;
  groups: DirectoryGroup[];
}

export type DirectorySection = DirectoryListSection | DirectoryTopicsSection;

export interface TagsDirectory {
  sections: DirectorySection[];
}

/** Total visible entries in a section (including every topic subgroup). */
export function directorySectionEntryCount(section: DirectorySection): number {
  if (section.id === 'topics') {
    return section.groups.reduce((total, group) => total + group.entries.length, 0);
  }
  return section.entries.length;
}

function findGroup(taxonomy: Taxonomy, groupId: string): TaxonomyGroup | undefined {
  return taxonomy.groups.find((group) => group.id === groupId);
}

function findNode(group: TaxonomyGroup | undefined, nodeId: string): TaxonomyNode | undefined {
  return group?.nodes.find((node) => node.id === nodeId);
}

function countFor(
  counts: Record<string, Record<string, number>>,
  groupId: string,
  nodeId: string,
): number {
  return counts[groupId]?.[nodeId] ?? 0;
}

function entryFor(
  group: TaxonomyGroup,
  node: TaxonomyNode,
  count: number,
  label = tagDisplayLabel(group.id, node.id, node.label),
): DirectoryEntry {
  return { id: node.id, groupId: group.id, label, count, param: group.param };
}

function searchableTerms(sectionId: DirectorySectionId, entry: DirectoryEntry): string[] {
  const terms = [entry.label, entry.id];
  if (sectionId === 'usage' && entry.id !== GUI_CARD_ID) {
    terms.push(...categoryTagEquivalents(entry.id));
  }
  return terms;
}

function matchesQuery(sectionId: DirectorySectionId, entry: DirectoryEntry, needle: string): boolean {
  if (!needle) return true;
  return searchableTerms(sectionId, entry).some((term) =>
    normalizeSearchText(term).includes(needle),
  );
}

/**
 * Build the compact /tags directory. Sections render in a fixed order, empty
 * entries/sections disappear, and earlier sections win when two entries point
 * at the same facet target. Topic entries are sorted by project count inside
 * their presentation group; empty groups are hidden.
 */
export function buildTagsDirectory(
  taxonomy: Taxonomy,
  counts: Record<string, Record<string, number>>,
  query = '',
  scope: TagsDirectoryScope = 'all',
): TagsDirectory {
  const categoryGroup = findGroup(taxonomy, 'category');
  const platformGroup = findGroup(taxonomy, 'platform');
  const languageGroup = findGroup(taxonomy, 'language');
  const developerGroup = findGroup(taxonomy, 'developer');
  const tagGroup = findGroup(taxonomy, 'tags');
  const packageGroup = findGroup(taxonomy, 'package-managers');
  const licenseGroup = findGroup(taxonomy, 'license');

  const usageEntries: DirectoryEntry[] = [];
  const guiCount = tagGroup ? countFor(counts, tagGroup.id, GUI_CARD_ID) : 0;
  if (tagGroup && guiCount > 0) {
    usageEntries.push({
      id: GUI_CARD_ID,
      groupId: tagGroup.id,
      label: GUI_CARD_LABEL,
      count: guiCount,
      param: tagGroup.param,
    });
  }

  const visibleCategoryIds: string[] = [];
  if (categoryGroup) {
    for (const id of CATEGORY_ORDER) {
      const node = findNode(categoryGroup, id);
      if (!node) continue;
      const count = countFor(counts, categoryGroup.id, node.id);
      if (count <= 0) continue;
      usageEntries.push(entryFor(categoryGroup, node, count));
      visibleCategoryIds.push(node.id);
    }
  }

  const systemEntries: DirectoryEntry[] = [];
  if (platformGroup) {
    for (const id of PLATFORM_ORDER) {
      const node = findNode(platformGroup, id);
      if (!node) continue;
      const count = countFor(counts, platformGroup.id, node.id);
      if (count > 0) systemEntries.push(entryFor(platformGroup, node, count));
    }
  }

  const languageEntries: DirectoryEntry[] = [];
  if (languageGroup) {
    for (const node of languageGroup.nodes) {
      const count = countFor(counts, languageGroup.id, node.id);
      if (count > 0) languageEntries.push(entryFor(languageGroup, node, count));
    }
  }

  const developerEntries: DirectoryEntry[] = [];
  if (developerGroup) {
    developerGroup.nodes
      .map((node, index) => ({
        node,
        index,
        count: countFor(counts, developerGroup.id, node.id),
      }))
      .filter(({ count }) => count > 0)
      .sort((a, b) => b.count - a.count || a.index - b.index)
      .forEach(({ node, count }) => {
        developerEntries.push(entryFor(developerGroup, node, count));
      });
  }

  const appEntries: DirectoryEntry[] = [];
  if (tagGroup) {
    for (const id of APP_TAG_IDS) {
      const node = findNode(tagGroup, id);
      if (!node) continue;
      const count = countFor(counts, tagGroup.id, node.id);
      if (count > 0) {
        appEntries.push(entryFor(tagGroup, node, count));
      }
    }
  }

  // Tags that merely restate a category already shown in Usage are hidden
  // from Topics using the same equivalence map as project badges.
  const categoryEquivalentTags = new Set(
    visibleCategoryIds.flatMap((categoryId) => categoryTagEquivalents(categoryId)),
  );
  const movedTopicIds = new Set<string>([GUI_CARD_ID, ...APP_TAG_IDS]);
  const topicGroups: DirectoryGroup[] = TOPIC_GROUPS.map(({ id, label }) => ({
    id,
    label,
    entries: [],
  }));
  const topicGroupsById = new Map(topicGroups.map((group) => [group.id, group]));
  if (tagGroup) {
    const candidates = tagGroup.nodes
      .map((node, index) => ({
        node,
        index,
        count: countFor(counts, tagGroup.id, node.id),
      }))
      .filter(
        ({ node, count }) =>
          count > 0 &&
          !movedTopicIds.has(node.id) &&
          !categoryEquivalentTags.has(node.id),
      )
      .sort((a, b) => b.count - a.count || a.index - b.index);

    for (const { node, count } of candidates) {
      topicGroupsById.get(topicGroupFor(node.id))?.entries.push(entryFor(tagGroup, node, count));
    }
  }

  const packageEntries: DirectoryEntry[] = [];
  if (packageGroup) {
    for (const node of packageGroup.nodes) {
      const count = countFor(counts, packageGroup.id, node.id);
      if (count > 0) packageEntries.push(entryFor(packageGroup, node, count));
    }
  }

  const licenseEntries: DirectoryEntry[] = [];
  if (licenseGroup) {
    for (const node of licenseGroup.nodes) {
      const count = countFor(counts, licenseGroup.id, node.id);
      if (count > 0) licenseEntries.push(entryFor(licenseGroup, node, count));
    }
  }

  const rawSections: DirectorySection[] = [
    { id: 'usage', label: SECTION_LABELS.usage, entries: usageEntries },
    { id: 'system', label: SECTION_LABELS.system, entries: systemEntries },
    { id: 'languages', label: SECTION_LABELS.languages, entries: languageEntries },
    { id: 'developers', label: SECTION_LABELS.developers, entries: developerEntries },
    { id: 'apps-extensions', label: SECTION_LABELS['apps-extensions'], entries: appEntries },
    { id: 'topics', label: SECTION_LABELS.topics, groups: topicGroups },
    {
      id: 'package-managers',
      label: SECTION_LABELS['package-managers'],
      entries: packageEntries,
    },
    { id: 'licenses', label: SECTION_LABELS.licenses, entries: licenseEntries },
  ];

  // No facet target may appear in two sections; the first section wins.
  const seenTargets = new Set<string>();
  const takeEntries = (entries: DirectoryEntry[]): DirectoryEntry[] =>
    entries.filter((entry) => {
      const target = `${entry.param}:${entry.id}`;
      if (seenTargets.has(target)) return false;
      seenTargets.add(target);
      return true;
    });

  const dedupedSections = rawSections.flatMap((section): DirectorySection[] => {
    if (section.id === 'topics') {
      const groups = section.groups
        .map((group) => ({ ...group, entries: takeEntries(group.entries) }))
        .filter((group) => group.entries.length > 0);
      return groups.length > 0 ? [{ ...section, groups }] : [];
    }
    const entries = takeEntries(section.entries);
    return entries.length > 0 ? [{ ...section, entries }] : [];
  });

  const scopedSections =
    scope === 'all'
      ? dedupedSections
      : dedupedSections.filter((section) => section.id === scope);

  const needle = normalizeSearchText(query);
  const sections = needle
    ? scopedSections.flatMap((section): DirectorySection[] => {
        if (section.id === 'topics') {
          const groups = section.groups
            .map((group) => ({
              ...group,
              entries: group.entries.filter((entry) => matchesQuery(section.id, entry, needle)),
            }))
            .filter((group) => group.entries.length > 0);
          return groups.length > 0 ? [{ ...section, groups }] : [];
        }
        const entries = section.entries.filter((entry) =>
          matchesQuery(section.id, entry, needle),
        );
        return entries.length > 0 ? [{ ...section, entries }] : [];
      })
    : scopedSections;

  return { sections };
}

// Derived project badges. This is the single source of truth for which
// existing data produces a badge, their display order and the tags they make
// redundant. Nothing here is stored in project YAML or the schema.

export type ProjectBadgeId =
  | 'linux'
  | 'windows'
  | 'macos'
  | 'android'
  | 'web'
  | 'terminal'
  | 'obsidian'
  | 'vscode'
  | 'browser-extension'
  | 'library'
  | 'game';

export type ProjectBadgeKind = 'os' | 'other';

export interface ProjectBadgeDefinition {
  id: ProjectBadgeId;
  label: string;
  /** One-line Persian explanation shown in the shared badge popover. */
  description: string;
  kind: ProjectBadgeKind;
  /** Taxonomy group/node used by the badge's filter link. */
  groupId: 'platform' | 'tags' | 'category';
  nodeId: string;
}

export const PROJECT_BADGES: readonly ProjectBadgeDefinition[] = [
  {
    id: 'linux',
    label: 'Linux',
    description: 'سازگار با سیستم‌عامل لینوکس.',
    kind: 'os',
    groupId: 'platform',
    nodeId: 'linux',
  },
  {
    id: 'windows',
    label: 'Windows',
    description: 'سازگار با سیستم‌عامل ویندوز.',
    kind: 'os',
    groupId: 'platform',
    nodeId: 'windows',
  },
  {
    id: 'macos',
    label: 'macOS',
    description: 'سازگار با سیستم‌عامل مک.',
    kind: 'os',
    groupId: 'platform',
    nodeId: 'macos',
  },
  {
    id: 'android',
    label: 'Android',
    description: 'برنامه یا ابزار اندروید.',
    kind: 'os',
    groupId: 'platform',
    nodeId: 'android',
  },
  {
    id: 'web',
    label: 'Web',
    description: 'قابل استفاده در مرورگر وب.',
    kind: 'os',
    groupId: 'platform',
    nodeId: 'web',
  },
  {
    id: 'terminal',
    label: 'Terminal',
    description: 'ابزار خط فرمان یا ترمینال.',
    kind: 'other',
    groupId: 'tags',
    nodeId: 'cli',
  },
  {
    id: 'obsidian',
    label: 'Obsidian',
    description: 'افزونه یا ابزار اکوسیستم Obsidian.',
    kind: 'other',
    groupId: 'tags',
    nodeId: 'obsidian',
  },
  {
    id: 'vscode',
    label: 'VS Code',
    description: 'افزونه یا ابزار Visual Studio Code.',
    kind: 'other',
    groupId: 'tags',
    nodeId: 'vscode',
  },
  {
    id: 'browser-extension',
    label: 'Browser extension',
    description: 'افزونهٔ مرورگر برای نصب روی مرورگرهای رایج.',
    kind: 'other',
    groupId: 'tags',
    nodeId: 'browser-extension',
  },
  {
    id: 'library',
    label: 'Library',
    description: 'کتابخانه یا کامپوننت قابل استفاده در پروژه‌های دیگر.',
    kind: 'other',
    groupId: 'category',
    nodeId: 'libraries',
  },
  {
    id: 'game',
    label: 'Game',
    description: 'بازی یا سرگرمی تعاملی.',
    kind: 'other',
    groupId: 'category',
    nodeId: 'games',
  },
];

type BadgeProject = {
  platforms: readonly string[];
  interfaces: readonly string[];
  category: string;
  tags: readonly string[];
};

/**
 * Derive badges from existing project data, in fixed display order. OS
 * badges are hidden for libraries and font projects; other badges are kept.
 */
export function deriveProjectBadges(project: BadgeProject): ProjectBadgeDefinition[] {
  const platforms = new Set(project.platforms);
  const tags = new Set(project.tags);
  const hideOsBadges =
    project.category === 'libraries' || project.interfaces.includes('font');

  return PROJECT_BADGES.filter((badge) => {
    if (badge.kind === 'os') {
      return !hideOsBadges && platforms.has(badge.id);
    }

    switch (badge.id) {
      case 'terminal':
        return tags.has('cli');
      case 'obsidian':
        return tags.has('obsidian');
      case 'vscode':
        return tags.has('vscode');
      case 'browser-extension':
        return tags.has('browser-extension');
      case 'library':
        return project.category === 'libraries';
      case 'game':
        return project.category === 'games';
      default:
        return false;
    }
  });
}

/** Tags already stated by a badge; only applied while that badge is shown. */
const BADGE_TAG_EQUIVALENTS: Partial<Record<string, ProjectBadgeId>> = {
  linux: 'linux',
  windows: 'windows',
  macos: 'macos',
  android: 'android',
  web: 'web',
  cli: 'terminal',
  terminal: 'terminal',
  obsidian: 'obsidian',
  vscode: 'vscode',
  'browser-extension': 'browser-extension',
  library: 'library',
  libraries: 'library',
  game: 'game',
  games: 'game',
};

/** Categories whose chip is redundant when the matching badge is shown. */
const CATEGORY_BADGE_EQUIVALENTS: Partial<Record<string, ProjectBadgeId>> = {
  libraries: 'library',
  games: 'game',
  terminal: 'terminal',
};

/** True when a shown badge already communicates the category. */
export function categoryCoveredByBadges(
  categoryId: string,
  badges: readonly Pick<ProjectBadgeDefinition, 'id'>[],
): boolean {
  const badgeId = CATEGORY_BADGE_EQUIVALENTS[categoryId];
  return Boolean(badgeId && badges.some((badge) => badge.id === badgeId));
}

/** Tags already stated by the category chip. */
const CATEGORY_TAG_EQUIVALENTS: Record<string, readonly string[]> = {
  'dev-tools': ['dev-tools'],
  terminal: ['terminal'],
  libraries: ['libraries', 'library'],
  farsi: ['farsi'],
  'network-security': ['network-security'],
  apps: ['apps'],
  games: ['games', 'game'],
  'learning-data': ['learning-data'],
};

/** Tags that merely restate a category, shared with the /tags directory. */
export function categoryTagEquivalents(categoryId: string): readonly string[] {
  return CATEGORY_TAG_EQUIVALENTS[categoryId] ?? [categoryId];
}

export interface VisibleTagOptions {
  /** Catalog cards and list rows hide the generic "gui" tag while filters keep it. */
  hideGui?: boolean;
  /** Displayed language chip label; matching tags are hidden case-insensitively. */
  languageLabel?: string | null;
  /** Displayed category chip label; matching tags are hidden case-insensitively. */
  categoryLabel?: string | null;
}

/** Comparison key for tag/category/language display labels. */
export function tagComparisonKey(value: string): string {
  return value.trim().normalize('NFKC').toLocaleLowerCase('en-US');
}

/**
 * Normal project tags that would add no new information: duplicates of a
 * shown badge, category or language label, repeated tags (case-insensitive),
 * and optionally "gui". Authored order is preserved.
 */
export function visibleProjectTags(
  project: Pick<BadgeProject, 'category' | 'tags'>,
  badges: readonly Pick<ProjectBadgeDefinition, 'id'>[],
  options: VisibleTagOptions = {},
): string[] {
  const shownBadges = new Set(badges.map((badge) => badge.id));
  const excludedLabels = new Set<string>();
  const excludeLabel = (value: string | null | undefined) => {
    if (!value) return;
    const key = tagComparisonKey(value);
    if (key) excludedLabels.add(key);
  };

  for (const equivalent of categoryTagEquivalents(project.category)) {
    excludeLabel(equivalent);
  }
  excludeLabel(options.categoryLabel);
  excludeLabel(options.languageLabel);

  const seen = new Set<string>();
  const visible: string[] = [];

  for (const tag of project.tags) {
    const key = tagComparisonKey(tag);
    if (!key || seen.has(key)) continue;
    seen.add(key);

    if (options.hideGui && key === 'gui') continue;
    if (excludedLabels.has(key)) continue;

    const badgeId = BADGE_TAG_EQUIVALENTS[key];
    if (badgeId && shownBadges.has(badgeId)) continue;

    visible.push(tag);
  }

  return visible;
}

/**
 * GitHub language chip label unless the category is learning-data or it
 * repeats the project category (id, equivalent tag or displayed label)
 * case-insensitively.
 */
export function visibleProjectLanguage(
  language: string | null | undefined,
  project: Pick<BadgeProject, 'category'>,
  categoryLabel?: string | null,
): string | null {
  const label = language?.trim();
  if (!label) return null;
  // Guides/data repositories are not a programming-language showcase.
  if (project.category === 'learning-data') return null;

  const keys = new Set(categoryTagEquivalents(project.category).map(tagComparisonKey));
  if (project.category) keys.add(tagComparisonKey(project.category));
  if (categoryLabel) keys.add(tagComparisonKey(categoryLabel));

  return keys.has(tagComparisonKey(label)) ? null : label;
}

/** Maximum normal tags shown on a compact list row before the "+N" counter. */
export const LIST_TAG_LIMIT = 4;

export interface LimitedProjectTags {
  shown: string[];
  hidden: string[];
}

/** Split visible tags into the first `limit` entries and the overflow list. */
export function limitProjectTags(
  tags: readonly string[],
  limit: number = LIST_TAG_LIMIT,
): LimitedProjectTags {
  const bounded = Math.max(0, Math.floor(limit));
  return {
    shown: tags.slice(0, bounded),
    hidden: tags.slice(bounded),
  };
}

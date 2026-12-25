// Recently applied tags, stored in localStorage. Every storage access is
// wrapped in try/catch so private mode or blocked storage never breaks the UI.

export interface RecentTag {
  groupId: string;
  nodeId: string;
}

export const RECENT_TAGS_KEY = 'sudo98-recent-tags';
export const MAX_RECENT_TAGS = 5;

// Persian-support values are too generic as standalone recent rows (e.g.
// «کامل»); exclude the whole taxonomy group from recents.
const EXCLUDED_RECENT_GROUPS: ReadonlySet<string> = new Set(['persian-support']);

export function isRecordableRecentTag(tag: RecentTag): boolean {
  return !EXCLUDED_RECENT_GROUPS.has(tag.groupId);
}

/** Put the tag first, de-duplicate and keep at most `max` entries. */
export function addRecentTag(
  list: readonly RecentTag[],
  tag: RecentTag,
  max: number = MAX_RECENT_TAGS,
): RecentTag[] {
  if (!isRecordableRecentTag(tag)) return [...list];

  const without = list.filter(
    (item) => !(item.groupId === tag.groupId && item.nodeId === tag.nodeId),
  );
  return [tag, ...without].slice(0, max);
}

export function removeRecentTag(
  list: readonly RecentTag[],
  groupId: string,
  nodeId: string,
): RecentTag[] {
  return list.filter((item) => !(item.groupId === groupId && item.nodeId === nodeId));
}

/** Validate raw JSON from storage; malformed entries are dropped. */
export function parseRecentTags(raw: string | null): RecentTag[] {
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const tags: RecentTag[] = [];
    for (const item of parsed) {
      if (
        item &&
        typeof item === 'object' &&
        typeof (item as RecentTag).groupId === 'string' &&
        typeof (item as RecentTag).nodeId === 'string'
      ) {
        const tag = {
          groupId: (item as RecentTag).groupId,
          nodeId: (item as RecentTag).nodeId,
        };
        if (
          isRecordableRecentTag(tag) &&
          !tags.some((t) => t.groupId === tag.groupId && t.nodeId === tag.nodeId)
        ) {
          tags.push(tag);
        }
      }
      if (tags.length >= MAX_RECENT_TAGS) break;
    }
    return tags;
  } catch {
    return [];
  }
}

export function loadRecentTags(): RecentTag[] {
  try {
    return parseRecentTags(localStorage.getItem(RECENT_TAGS_KEY));
  } catch {
    return [];
  }
}

export function saveRecentTags(tags: readonly RecentTag[]): void {
  try {
    localStorage.setItem(RECENT_TAGS_KEY, JSON.stringify(tags));
  } catch {
    /* storage may be unavailable */
  }
}

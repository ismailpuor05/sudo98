// Pinned sidebar tags, stored separately from recently applied tags. Storage
// access is wrapped in try/catch so private mode or blocked storage never
// breaks the UI.

import { removeRecentTag, type RecentTag } from './recent-tags.ts';

export const PINNED_TAGS_KEY = 'sudo98-pinned-tags';

function tagKey(tag: RecentTag): string {
  return `${tag.groupId}:${tag.nodeId}`;
}

function sameTag(a: RecentTag, b: RecentTag): boolean {
  return a.groupId === b.groupId && a.nodeId === b.nodeId;
}

/** Add a pinned tag, moving it to the front and dropping duplicates. */
export function addPinnedTag(list: readonly RecentTag[], tag: RecentTag): RecentTag[] {
  return [tag, ...list.filter((item) => !sameTag(item, tag))];
}

export function removePinnedTag(
  list: readonly RecentTag[],
  groupId: string,
  nodeId: string,
): RecentTag[] {
  return list.filter((item) => !(item.groupId === groupId && item.nodeId === nodeId));
}

/** Pin when absent, unpin when already pinned. */
export function togglePinnedTag(list: readonly RecentTag[], tag: RecentTag): RecentTag[] {
  const exists = list.some((item) => sameTag(item, tag));
  return exists ? removePinnedTag(list, tag.groupId, tag.nodeId) : addPinnedTag(list, tag);
}

/**
 * Split the two sidebar lists for display: pinned tags stay pinned and are
 * never repeated in the recents section. Removing a pin leaves the tag in
 * recents (if it was there before) so unpinning restores it naturally.
 */
export function partitionPinnedTags(
  pinned: readonly RecentTag[],
  recents: readonly RecentTag[],
): { pinned: RecentTag[]; recents: RecentTag[] } {
  const pinnedKeys = new Set(pinned.map(tagKey));
  return {
    pinned: [...pinned],
    recents: recents.filter((tag) => !pinnedKeys.has(tagKey(tag))),
  };
}

/** Remove a tag from both lists (used by the calm delete menu action). */
export function removeTagEverywhere(
  pinned: readonly RecentTag[],
  recents: readonly RecentTag[],
  groupId: string,
  nodeId: string,
): { pinned: RecentTag[]; recents: RecentTag[] } {
  return {
    pinned: removePinnedTag(pinned, groupId, nodeId),
    recents: removeRecentTag(recents, groupId, nodeId),
  };
}

/** Validate raw JSON from storage; malformed/duplicate entries are dropped. */
export function parsePinnedTags(raw: string | null): RecentTag[] {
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
        if (!tags.some((existing) => sameTag(existing, tag))) tags.push(tag);
      }
    }
    return tags;
  } catch {
    return [];
  }
}

export function loadPinnedTags(): RecentTag[] {
  try {
    return parsePinnedTags(localStorage.getItem(PINNED_TAGS_KEY));
  } catch {
    return [];
  }
}

export function savePinnedTags(tags: readonly RecentTag[]): void {
  try {
    localStorage.setItem(PINNED_TAGS_KEY, JSON.stringify(tags));
  } catch {
    /* storage may be unavailable */
  }
}

import { useEffect, useMemo, useState } from 'preact/hooks';
import {
  addRecentTag,
  loadRecentTags,
  removeRecentTag,
  saveRecentTags,
  type RecentTag,
} from '../../lib/recent-tags';
import {
  loadPinnedTags,
  partitionPinnedTags,
  removePinnedTag,
  savePinnedTags,
  togglePinnedTag,
} from '../../lib/pinned-tags';
import type { FacetGroupView, FacetTagRef } from '../../lib/filters';

export interface SidebarTagsState {
  pinnedItems: FacetTagRef[];
  recentItems: FacetTagRef[];
  addRecent: (groupId: string, nodeId: string) => void;
  addRecentFromFacets: (facets: Record<string, string[]>) => void;
  togglePin: (groupId: string, nodeId: string) => void;
  removeTag: (groupId: string, nodeId: string) => void;
}

/**
 * Shared pinned/recents tag state for the sidebar. Lists persist in
 * localStorage and resolve against the current facet view so labels and counts
 * stay live; both Explorer and the secondary-page shell use the same logic.
 */
export function useSidebarTags(facetGroups: FacetGroupView[]): SidebarTagsState {
  const [recentTags, setRecentTags] = useState<RecentTag[]>([]);
  const [pinnedTags, setPinnedTags] = useState<RecentTag[]>([]);

  useEffect(() => {
    setRecentTags(loadRecentTags());
    setPinnedTags(loadPinnedTags());
  }, []);

  const tagLookup = useMemo(() => {
    const map = new Map<string, FacetTagRef>();

    function walk(groupId: string, nodes: FacetGroupView['nodes']): void {
      for (const nodeView of nodes) {
        map.set(`${groupId}:${nodeView.node.id}`, {
          groupId,
          nodeId: nodeView.node.id,
          label: nodeView.node.label,
          count: nodeView.count,
        });
        walk(groupId, nodeView.children);
      }
    }

    for (const group of facetGroups) walk(group.group.id, group.nodes);
    return map;
  }, [facetGroups]);

  const { pinnedItems, recentItems } = useMemo(() => {
    const { pinned, recents } = partitionPinnedTags(pinnedTags, recentTags);
    const resolve = (tags: RecentTag[]): FacetTagRef[] =>
      tags
        .map((tag) => tagLookup.get(`${tag.groupId}:${tag.nodeId}`))
        .filter((item): item is FacetTagRef => Boolean(item));
    return { pinnedItems: resolve(pinned), recentItems: resolve(recents) };
  }, [pinnedTags, recentTags, tagLookup]);

  const addRecent = (groupId: string, nodeId: string) => {
    setRecentTags((previous) => {
      const next = addRecentTag(previous, { groupId, nodeId });
      saveRecentTags(next);
      return next;
    });
  };

  const addRecentFromFacets = (facets: Record<string, string[]>) => {
    const entries = Object.entries(facets).flatMap(([groupId, nodeIds]) =>
      nodeIds.map((nodeId) => ({ groupId, nodeId })),
    );
    if (entries.length === 0) return;

    setRecentTags((previous) => {
      let next = [...previous];
      for (const tag of entries) next = addRecentTag(next, tag);
      saveRecentTags(next);
      return next;
    });
  };

  const togglePin = (groupId: string, nodeId: string) => {
    const tag = { groupId, nodeId };
    const wasPinned = pinnedTags.some(
      (item) => item.groupId === groupId && item.nodeId === nodeId,
    );

    setPinnedTags((previous) => {
      const next = togglePinnedTag(previous, tag);
      savePinnedTags(next);
      return next;
    });

    // Restore an unpinned tag to recents even if it had been evicted there.
    if (wasPinned) addRecent(groupId, nodeId);
  };

  const removeTag = (groupId: string, nodeId: string) => {
    setRecentTags((previous) => {
      const next = removeRecentTag(previous, groupId, nodeId);
      saveRecentTags(next);
      return next;
    });
    setPinnedTags((previous) => {
      const next = removePinnedTag(previous, groupId, nodeId);
      savePinnedTags(next);
      return next;
    });
  };

  return {
    pinnedItems,
    recentItems,
    addRecent,
    addRecentFromFacets,
    togglePin,
    removeTag,
  };
}

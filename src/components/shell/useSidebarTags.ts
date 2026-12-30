import { useEffect, useLayoutEffect, useMemo, useState } from 'preact/hooks';
import {
  addRecentTag,
  isRecordableRecentTag,
  loadRecentTags,
  removeRecentTag,
  saveRecentTags,
  type RecentTag,
} from '../../lib/recent-tags';
import { clearRecentHistory } from '../../lib/recent-history';
import {
  loadRecentProjects,
  recordRecentProject,
  removeRecentProject,
  saveRecentProjects,
} from '../../lib/recent-projects';
import {
  loadPinnedProjects,
  partitionPinnedProjects,
  removePinnedProject,
  savePinnedProjects,
  togglePinnedProject,
} from '../../lib/pinned-projects';
import {
  loadPinnedTags,
  partitionPinnedTags,
  removePinnedTag,
  savePinnedTags,
  togglePinnedTag,
} from '../../lib/pinned-tags';
import {
  loadRecentOrder,
  mergeRecentCollections,
  notifySidebarCollectionsChanged,
  resolveProjectRefs,
  SIDEBAR_COLLECTIONS_EVENT,
  touchRecentOrder,
  type RecentOrderEntry,
  type SidebarCollectionEntry,
  type SidebarProjectRef,
} from '../../lib/sidebar-collections';
import type { FacetGroupView, FacetTagRef } from '../../lib/filters';
import type { Project } from '../../lib/types';

export interface SidebarTagsState {
  pinnedEntries: SidebarCollectionEntry[];
  recentEntries: SidebarCollectionEntry[];
  addRecent: (groupId: string, nodeId: string) => void;
  addRecentFromFacets: (facets: Record<string, string[]>) => void;
  togglePin: (groupId: string, nodeId: string) => void;
  removeTag: (groupId: string, nodeId: string) => void;
  togglePinProject: (slug: string) => void;
  removeProject: (slug: string) => void;
  clearRecents: () => void;
}

/**
 * Shared pinned/recents collections for the sidebar: pinned/recent tags plus
 * pinned/recent projects. Lists persist in localStorage, resolve against the
 * current catalog so stale tags/slugs disappear, and refresh across islands
 * through the sidebar-collections event.
 */
export function useSidebarTags(
  facetGroups: FacetGroupView[],
  projects: readonly Pick<Project, 'slug' | 'name'>[],
): SidebarTagsState {
  const [recentTags, setRecentTags] = useState<RecentTag[]>([]);
  const [pinnedTags, setPinnedTags] = useState<RecentTag[]>([]);
  const [recentProjects, setRecentProjects] = useState<string[]>([]);
  const [pinnedProjects, setPinnedProjects] = useState<string[]>([]);
  const [recentOrder, setRecentOrder] = useState<RecentOrderEntry[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const reload = () => {
      setRecentTags(loadRecentTags());
      setPinnedTags(loadPinnedTags());
      setRecentProjects(loadRecentProjects());
      setPinnedProjects(loadPinnedProjects());
      setRecentOrder(loadRecentOrder());
    };

    reload();
    setReady(true);

    const onCollections = () => reload();
    const onStorage = () => reload();

    window.addEventListener(SIDEBAR_COLLECTIONS_EVENT, onCollections);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(SIDEBAR_COLLECTIONS_EVENT, onCollections);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  // Swap the reserved sidebar space for the real pinned/recent rows.
  useLayoutEffect(() => {
    if (ready && typeof document !== 'undefined') {
      document.documentElement.dataset.sidebarReady = '';
    }
  }, [ready]);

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

  const catalogProjects = useMemo<SidebarProjectRef[]>(
    () => projects.map((project) => ({ slug: project.slug, name: project.name })),
    [projects],
  );

  const { pinnedEntries, recentEntries } = useMemo(() => {
    const { pinned, recents } = partitionPinnedTags(pinnedTags, recentTags);
    const resolveTag = (tags: RecentTag[]): FacetTagRef[] =>
      tags
        .map((tag) => tagLookup.get(`${tag.groupId}:${tag.nodeId}`))
        .filter((item): item is FacetTagRef => Boolean(item));

    const pinnedTagItems = resolveTag(pinned);
    const recentTagItems = resolveTag(recents);

    const projectSplit = partitionPinnedProjects(pinnedProjects, recentProjects);
    const pinnedProjectItems = resolveProjectRefs(projectSplit.pinned, catalogProjects);
    const recentProjectItems = resolveProjectRefs(projectSplit.recents, catalogProjects);

    const pinnedList: SidebarCollectionEntry[] = [
      ...pinnedProjectItems.map((project) => ({ kind: 'project' as const, project })),
      ...pinnedTagItems.map((tag) => ({ kind: 'tag' as const, tag })),
    ];
    const recentList = mergeRecentCollections(
      recentProjectItems,
      recentTagItems,
      recentOrder,
    );

    return { pinnedEntries: pinnedList, recentEntries: recentList };
  }, [
    pinnedTags,
    recentTags,
    pinnedProjects,
    recentProjects,
    recentOrder,
    tagLookup,
    catalogProjects,
  ]);

  const addRecent = (groupId: string, nodeId: string) => {
    const tag = { groupId, nodeId };
    if (!isRecordableRecentTag(tag)) return;

    const next = addRecentTag(loadRecentTags(), tag);
    saveRecentTags(next);
    setRecentTags(next);
    touchRecentOrder({ kind: 'tag', groupId, nodeId });
    notifySidebarCollectionsChanged();
  };

  const addRecentFromFacets = (facets: Record<string, string[]>) => {
    const entries = Object.entries(facets).flatMap(([groupId, nodeIds]) =>
      nodeIds
        .map((nodeId) => ({ groupId, nodeId }))
        .filter((tag) => isRecordableRecentTag(tag)),
    );
    if (entries.length === 0) return;

    let next = loadRecentTags();
    for (const tag of entries) next = addRecentTag(next, tag);
    saveRecentTags(next);
    setRecentTags(next);
    for (const tag of entries) {
      touchRecentOrder({ kind: 'tag', groupId: tag.groupId, nodeId: tag.nodeId });
    }
    notifySidebarCollectionsChanged();
  };

  const togglePin = (groupId: string, nodeId: string) => {
    const tag = { groupId, nodeId };
    const current = loadPinnedTags();
    const wasPinned = current.some(
      (item) => item.groupId === groupId && item.nodeId === nodeId,
    );
    const next = togglePinnedTag(current, tag);
    savePinnedTags(next);
    setPinnedTags(next);

    // Restore an unpinned tag to recents even if it had been evicted there.
    if (wasPinned) addRecent(groupId, nodeId);
    else notifySidebarCollectionsChanged();
  };

  const removeTag = (groupId: string, nodeId: string) => {
    const nextRecent = removeRecentTag(loadRecentTags(), groupId, nodeId);
    const nextPinned = removePinnedTag(loadPinnedTags(), groupId, nodeId);
    saveRecentTags(nextRecent);
    savePinnedTags(nextPinned);
    setRecentTags(nextRecent);
    setPinnedTags(nextPinned);
    notifySidebarCollectionsChanged();
  };

  const togglePinProject = (slug: string) => {
    const trimmed = slug.trim();
    if (!trimmed) return;
    const current = loadPinnedProjects();
    const wasPinned = current.includes(trimmed);
    const next = togglePinnedProject(current, trimmed);
    savePinnedProjects(next);
    setPinnedProjects(next);

    // Unpinning returns the project to Recents; pinning hides it via partition.
    if (wasPinned) {
      const nextRecent = recordRecentProject(trimmed);
      setRecentProjects(nextRecent);
    } else {
      notifySidebarCollectionsChanged();
    }
  };

  const removeProject = (slug: string) => {
    const trimmed = slug.trim();
    if (!trimmed) return;
    const nextPinned = removePinnedProject(loadPinnedProjects(), trimmed);
    const nextRecent = removeRecentProject(loadRecentProjects(), trimmed);
    savePinnedProjects(nextPinned);
    saveRecentProjects(nextRecent);
    setPinnedProjects(nextPinned);
    setRecentProjects(nextRecent);
    notifySidebarCollectionsChanged();
  };

  const clearRecents = () => {
    clearRecentHistory();
    setRecentTags([]);
    setRecentProjects([]);
    setRecentOrder([]);
    notifySidebarCollectionsChanged();
  };

  return {
    pinnedEntries,
    recentEntries,
    addRecent,
    addRecentFromFacets,
    togglePin,
    removeTag,
    togglePinProject,
    removeProject,
    clearRecents,
  };
}

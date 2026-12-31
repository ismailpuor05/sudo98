// Shared presentation for tag entries across the /tags directory and sidebar
// pinned/recent rows. Pins only store groupId/nodeId, so labels and icons are
// always derived from the current taxonomy presentation rules.

import { PROJECT_BADGES, type ProjectBadgeId } from './project-badges.ts';

// Tags shown in their own "Apps and extensions" section instead of Topics.
export const APP_TAG_IDS = ['obsidian', 'vscode', 'browser-extension'] as const;

// Synthetic first entry in «کاربرد»; links to the dynamic `gui` tag.
export const GUI_CARD_ID = 'gui';
export const GUI_CARD_LABEL = 'برنامه‌های گرافیکی';

const badgeLabels = new Map(PROJECT_BADGES.map((badge) => [badge.id, badge.label]));

export type LucideTagVisual =
  | 'app-window'
  | 'code'
  | 'graduation-cap'
  | 'languages'
  | 'layout-grid'
  | 'package'
  | 'scale'
  | 'shield-check'
  | 'tag'
  | 'user';

export type TagVisualKey =
  | `badge:${ProjectBadgeId | 'ios'}`
  | `lucide:${LucideTagVisual}`;

function isAppTag(nodeId: string): nodeId is (typeof APP_TAG_IDS)[number] {
  return (APP_TAG_IDS as readonly string[]).includes(nodeId);
}

function badgeVisual(id: ProjectBadgeId | 'ios'): TagVisualKey {
  return `badge:${id}`;
}

function lucideVisual(id: LucideTagVisual): TagVisualKey {
  return `lucide:${id}`;
}

export function tagDisplayLabel(groupId: string, nodeId: string, fallback: string): string {
  if (groupId !== 'tags') return fallback;
  if (nodeId === GUI_CARD_ID) return GUI_CARD_LABEL;
  if (isAppTag(nodeId)) return badgeLabels.get(nodeId) ?? fallback;
  return fallback;
}

export function tagVisualKey(groupId: string, nodeId: string): TagVisualKey {
  if (groupId === 'tags') {
    if (nodeId === GUI_CARD_ID) return lucideVisual('app-window');
    if (isAppTag(nodeId)) return badgeVisual(nodeId);
    if (nodeId === 'cli') return badgeVisual('terminal');
    return lucideVisual('tag');
  }

  if (groupId === 'category') {
    switch (nodeId) {
      case 'dev-tools':
        return lucideVisual('code');
      case 'terminal':
        return badgeVisual('terminal');
      case 'libraries':
        return badgeVisual('library');
      case 'farsi':
        return lucideVisual('languages');
      case 'network-security':
        return lucideVisual('shield-check');
      case 'apps':
        return lucideVisual('layout-grid');
      case 'games':
        return badgeVisual('game');
      case 'learning-data':
        return lucideVisual('graduation-cap');
      default:
        return lucideVisual('tag');
    }
  }

  if (groupId === 'platform') {
    switch (nodeId) {
      case 'linux':
      case 'windows':
      case 'macos':
      case 'android':
      case 'web':
        return badgeVisual(nodeId);
      case 'ios':
        return badgeVisual('ios');
      default:
        return lucideVisual('tag');
    }
  }

  if (groupId === 'language') return lucideVisual('code');
  if (groupId === 'developer') return lucideVisual('user');
  if (groupId === 'package-managers') return lucideVisual('package');
  if (groupId === 'license') return lucideVisual('scale');
  return lucideVisual('tag');
}

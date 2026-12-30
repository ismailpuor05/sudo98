// Clear only recent history. Pinned tags and projects live under separate
// storage keys and must remain untouched.

import { saveRecentProjects } from './recent-projects.ts';
import { saveRecentTags } from './recent-tags.ts';
import { saveRecentOrder } from './sidebar-collections.ts';

export function clearRecentHistory(): void {
  saveRecentTags([]);
  saveRecentProjects([]);
  saveRecentOrder([]);
}

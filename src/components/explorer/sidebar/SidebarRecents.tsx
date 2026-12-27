import { Hash } from 'lucide-preact';
import SidebarTagSection from './SidebarTagSection';
import type { SidebarCollectionEntry } from '../../../lib/sidebar-collections';
import { withBase } from '../../../lib/url';

interface Props {
  open: boolean;
  onToggleOpen: () => void;
  entries: SidebarCollectionEntry[];
  onApplyTag: (groupId: string, nodeId: string) => void;
  onTogglePin: (groupId: string, nodeId: string) => void;
  onRemoveTag: (groupId: string, nodeId: string) => void;
  onTogglePinProject: (slug: string) => void;
  onRemoveProject: (slug: string) => void;
  getTagHref: (groupId: string, nodeId: string) => string;
  getApplyHref?: (groupId: string, nodeId: string) => string;
}

/**
 * Flat "اخیرها" section mixing recently visited projects and recently applied
 * tags/categories newest-first. The bottom row links directly to the /tags
 * catalog page (BASE_URL aware), not the search dialog.
 */
export default function SidebarRecents({
  open,
  onToggleOpen,
  entries,
  onApplyTag,
  onTogglePin,
  onRemoveTag,
  onTogglePinProject,
  onRemoveProject,
  getTagHref,
  getApplyHref,
}: Props) {
  return (
    <SidebarTagSection
      id="recents"
      title="اخیرها"
      open={open}
      onToggleOpen={onToggleOpen}
      entries={entries}
      pinned={false}
      emptyText="هنوز پروژه یا دسته‌ای بازدید نکرده‌ای"
      onApplyTag={onApplyTag}
      onTogglePin={onTogglePin}
      onRemoveTag={onRemoveTag}
      onTogglePinProject={onTogglePinProject}
      onRemoveProject={onRemoveProject}
      getTagHref={getTagHref}
      getApplyHref={getApplyHref}
      footer={
        <a
          href={withBase('tags')}
          dir="ltr"
          class="flex h-10 items-center gap-2.5 rounded-md px-2.5 text-start text-sm text-sidebar-fg transition-colors hover:bg-surface-hover"
        >
          <Hash size={20} strokeWidth={1.75} class="shrink-0" aria-hidden="true" />
          <span>همه دسته‌ها</span>
        </a>
      }
    />
  );
}

import SidebarTagSection from './SidebarTagSection';
import type { SidebarCollectionEntry } from '../../../lib/sidebar-collections';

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

/** Pinned projects/tags; only rendered by the sidebar when at least one exists. */
export default function SidebarPinned({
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
      id="pinned"
      title="پین‌شده‌ها"
      open={open}
      onToggleOpen={onToggleOpen}
      entries={entries}
      pinned
      onApplyTag={onApplyTag}
      onTogglePin={onTogglePin}
      onRemoveTag={onRemoveTag}
      onTogglePinProject={onTogglePinProject}
      onRemoveProject={onRemoveProject}
      getTagHref={getTagHref}
      getApplyHref={getApplyHref}
    />
  );
}

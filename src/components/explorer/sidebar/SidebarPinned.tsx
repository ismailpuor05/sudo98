import SidebarTagSection from './SidebarTagSection';
import type { FacetTagRef } from '../../../lib/filters';

interface Props {
  open: boolean;
  onToggleOpen: () => void;
  items: FacetTagRef[];
  onApplyTag: (groupId: string, nodeId: string) => void;
  onTogglePin: (groupId: string, nodeId: string) => void;
  onRemoveTag: (groupId: string, nodeId: string) => void;
  getTagHref: (groupId: string, nodeId: string) => string;
  getApplyHref?: (groupId: string, nodeId: string) => string;
}

/** Pinned tags section; only rendered by the sidebar when at least one exists. */
export default function SidebarPinned({
  open,
  onToggleOpen,
  items,
  onApplyTag,
  onTogglePin,
  onRemoveTag,
  getTagHref,
  getApplyHref,
}: Props) {
  return (
    <SidebarTagSection
      id="pinned"
      title="پین‌شده‌ها"
      open={open}
      onToggleOpen={onToggleOpen}
      items={items}
      pinned
      onApplyTag={onApplyTag}
      onTogglePin={onTogglePin}
      onRemoveTag={onRemoveTag}
      getTagHref={getTagHref}
      getApplyHref={getApplyHref}
    />
  );
}

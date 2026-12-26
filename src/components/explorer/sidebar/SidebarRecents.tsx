import { Hash } from 'lucide-preact';
import SidebarTagSection from './SidebarTagSection';
import type { FacetTagRef } from '../../../lib/filters';
import { withBase } from '../../../lib/url';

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

/**
 * Flat "اخیرها" section: only tags the user actually applied before, never an
 * auto-generated fallback. The bottom row links directly to the /tags catalog
 * page (BASE_URL aware), not the search dialog.
 */
export default function SidebarRecents({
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
      id="recents"
      title="اخیرها"
      open={open}
      onToggleOpen={onToggleOpen}
      items={items}
      pinned={false}
      emptyText="هنوز دسته‌ای بازدید نکرده‌ای"
      onApplyTag={onApplyTag}
      onTogglePin={onTogglePin}
      onRemoveTag={onRemoveTag}
      getTagHref={getTagHref}
      getApplyHref={getApplyHref}
      footer={
        <a
          href={withBase('tags')}
          dir="ltr"
          class="flex h-9 items-center gap-2.5 rounded-md px-2.5 text-start text-sm text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg"
        >
          <Hash size={15} strokeWidth={1.75} class="shrink-0" aria-hidden="true" />
          <span>همه دسته‌ها</span>
        </a>
      }
    />
  );
}

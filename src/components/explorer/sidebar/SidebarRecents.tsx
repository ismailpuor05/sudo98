import { useEffect, useState } from 'preact/hooks';
import { Check, Trash2, X } from 'lucide-preact';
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
  onClear: () => void;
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
  onClear,
  getTagHref,
  getApplyHref,
}: Props) {
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (entries.length === 0) setConfirming(false);
  }, [entries.length]);

  const headerAction =
    entries.length > 0 ? (
      <div
        class={`flex shrink-0 items-center gap-0.5 pe-1.5 ${
          confirming
            ? ''
            : 'hover-reveal opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100'
        }`}
      >
        {confirming ? (
          <>
            <span class="text-xs text-fg-muted">پاک شود؟</span>
            <button
              type="button"
              class="icon-btn h-7 w-7 text-danger"
              title="تأیید پاک کردن اخیرها"
              aria-label="تأیید پاک کردن اخیرها"
              onClick={() => {
                onClear();
                setConfirming(false);
              }}
            >
              <Check size={14} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              class="icon-btn h-7 w-7"
              title="لغو پاک کردن اخیرها"
              aria-label="لغو پاک کردن اخیرها"
              onClick={() => setConfirming(false)}
            >
              <X size={14} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </>
        ) : (
          <button
            type="button"
            class="icon-btn h-7 w-7"
            title="پاک کردن تاریخچه اخیرها"
            aria-label="پاک کردن تاریخچه اخیرها"
            onClick={() => setConfirming(true)}
          >
            <Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
      </div>
    ) : null;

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
      headerAction={headerAction}
      getTagHref={getTagHref}
      getApplyHref={getApplyHref}
      footer={
        <a
          href={withBase('tags')}
          dir="ltr"
          class="flex h-10 items-center rounded-md px-2.5 text-start text-sm text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg"
        >
          <span>دسته‌ها</span>
        </a>
      }
    />
  );
}

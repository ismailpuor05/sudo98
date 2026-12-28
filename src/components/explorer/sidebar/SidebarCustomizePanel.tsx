import { useEffect, useRef } from 'preact/hooks';
import { ArrowLeft } from 'lucide-preact';
import {
  isSidebarItemVisible,
  type SidebarOptionalItem,
} from '../../../lib/sidebar-prefs';

interface Props {
  items: readonly SidebarOptionalItem[];
  hiddenItems: readonly string[];
  onSetVisible: (itemId: string, visible: boolean) => void;
  onReset: () => void;
  onBack: () => void;
}

/**
 * Small flat customization panel shown inside the footer help popover. Native
 * checkboxes keep keyboard/mobile behaviour simple; there is no drag and drop.
 */
export default function SidebarCustomizePanel({
  items,
  hiddenItems,
  onSetVisible,
  onReset,
  onBack,
}: Props) {
  const firstCheckboxRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    firstCheckboxRef.current?.focus();
  }, []);

  return (
    <div dir="ltr" class="flex flex-col gap-0.5">
      <div class="flex items-center gap-1.5 px-1 py-1">
        <button
          type="button"
          class="icon-btn h-7 w-7"
          title="بازگشت"
          aria-label="بازگشت"
          onClick={onBack}
        >
          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
        </button>
        <span dir="auto" class="text-sm font-bold text-fg">شخصی‌سازی سایدبار</span>
      </div>

      <div class="flex flex-col gap-0.5">
        {items.map((item, index) => (
          <label
            key={item.id}
            class="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-fg transition-colors hover:bg-surface-hover"
          >
            <input
              ref={index === 0 ? firstCheckboxRef : undefined}
              type="checkbox"
              class="h-4 w-4 shrink-0 accent-accent"
              checked={isSidebarItemVisible(hiddenItems, item.id)}
              onChange={(event) => onSetVisible(item.id, event.currentTarget.checked)}
            />
            <span dir="auto">{item.label}</span>
          </label>
        ))}
      </div>

      <div class="mt-0.5 border-t border-border pt-1.5">
        <button type="button" class="btn-outline h-7 w-full px-2" onClick={onReset}>
          بازنشانی
        </button>
      </div>
    </div>
  );
}

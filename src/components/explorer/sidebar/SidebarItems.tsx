import {
  Flame,
  Gamepad2,
  HeartHandshake,
  LayoutGrid,
  Layers,
  Plus,
  Search,
  Sparkles,
  Terminal,
} from 'lucide-preact';
import type { SidebarItemDefinition } from '../../../lib/sidebar-items';

export type PrimaryNavId = 'all' | 'persian' | 'hot' | 'support';

interface Props {
  items: readonly SidebarItemDefinition[];
  activePreset: PrimaryNavId | null;
  submitHref: string;
  activeCollectionId: string | null;
  collectionHrefs?: Record<string, string>;
  onOpenSearch: () => void;
  onSelectAll: () => void;
  onSelectPersian: () => void;
  onSelectHot: () => void;
  onSelectSupport: () => void;
  onSelectCollection?: (collectionId: string) => void;
  /**
   * When provided, preset rows become real catalog anchors. Home leaves this
   * unset so rows filter in place instead of reloading the page.
   */
  presetHrefs?: Partial<Record<PrimaryNavId, string>>;
}

const rowBase =
  'group flex h-10 w-full items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors';
const idleRow = 'text-sidebar-fg hover:bg-surface-hover';
const activeRow = 'bg-sidebar-active text-sidebar-fg';

// Named imports keep lucide-preact tree-shaken. Unknown collection icon names
// fall back to Layers.
const itemIcons = {
  Search,
  Plus,
  LayoutGrid,
  Sparkles,
  Flame,
  HeartHandshake,
  Terminal,
  Gamepad2,
  Layers,
} as const;

function resolveItemIcon(name: string) {
  return itemIcons[name as keyof typeof itemIcons] ?? Layers;
}

function presetHandler(
  id: string,
  handlers: Pick<Props, 'onSelectAll' | 'onSelectPersian' | 'onSelectHot' | 'onSelectSupport'>,
): (() => void) | null {
  switch (id) {
    case 'all':
      return handlers.onSelectAll;
    case 'persian':
      return handlers.onSelectPersian;
    case 'hot':
      return handlers.onSelectHot;
    case 'support':
      return handlers.onSelectSupport;
    default:
      return null;
  }
}

/**
 * One flat ordered list for every visible sidebar row. Order and visibility
 * come from the shared sidebar preferences; collections are filtered to
 * visible non-empty ones by the caller.
 */
export default function SidebarItems({
  items,
  activePreset,
  submitHref,
  activeCollectionId,
  collectionHrefs,
  onOpenSearch,
  onSelectAll,
  onSelectPersian,
  onSelectHot,
  onSelectSupport,
  onSelectCollection,
  presetHrefs,
}: Props) {
  return (
    <nav dir="ltr" aria-label="دسترسی سریع" class="flex flex-col gap-0.5">
      {items.map((item) => {
        const Icon = resolveItemIcon(item.icon);
        const presetActive =
          item.kind === 'required' || item.kind === 'optional'
            ? activePreset === item.id
            : false;
        const collectionActive =
          item.kind === 'collection' && activeCollectionId === item.collectionId;
        const active = presetActive || collectionActive;
        const className = `${rowBase} ${active ? activeRow : idleRow}`;
        const content = (
          <>
            <Icon
              size={20}
              strokeWidth={1.75}
              class={`shrink-0 ${active ? 'text-sidebar-active-icon' : ''}`}
              aria-hidden="true"
            />
            <span dir="auto">{item.label}</span>
          </>
        );

        if (item.id === 'search') {
          return (
            <button
              key={item.id}
              type="button"
              class={className}
              aria-haspopup="dialog"
              aria-keyshortcuts="Control+K"
              title="جستجو (Ctrl+K)"
              onClick={onOpenSearch}
            >
              {content}
              <kbd
                class="kbd-key ms-auto opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                dir="ltr"
                aria-hidden="true"
              >
                Ctrl+K
              </kbd>
            </button>
          );
        }

        if (item.id === 'submit') {
          return (
            <a key={item.id} href={submitHref} class={className}>
              {content}
            </a>
          );
        }

        if (item.kind === 'collection' && item.collectionId) {
          const href = collectionHrefs?.[item.collectionId];
          if (href) {
            return (
              <a
                key={item.id}
                href={href}
                class={className}
                aria-current={collectionActive ? 'page' : undefined}
                data-collection={item.collectionId}
              >
                {content}
              </a>
            );
          }

          return (
            <button
              key={item.id}
              type="button"
              class={className}
              aria-pressed={collectionActive}
              data-collection={item.collectionId}
              onClick={() => onSelectCollection?.(item.collectionId as string)}
            >
              {content}
            </button>
          );
        }

        const onClick = presetHandler(item.id, {
          onSelectAll,
          onSelectPersian,
          onSelectHot,
          onSelectSupport,
        });
        const href = presetHrefs?.[item.id as PrimaryNavId];

        if (href) {
          return (
            <a
              key={item.id}
              href={href}
              class={className}
              aria-current={presetActive ? 'page' : undefined}
              data-preset={item.id}
            >
              {content}
            </a>
          );
        }

        return (
          <button
            key={item.id}
            type="button"
            class={className}
            aria-pressed={presetActive}
            data-preset={item.id}
            onClick={onClick ?? undefined}
          >
            {content}
          </button>
        );
      })}
    </nav>
  );
}

import { Gamepad2, Layers, Terminal } from 'lucide-preact';
import type { CollectionLink } from '../../../lib/types';

interface Props {
  collections: readonly CollectionLink[];
  activeCollectionId: string | null;
  /** Home filters in place; workspace pages provide `collectionHrefs` instead. */
  onSelect?: (collectionId: string) => void;
  collectionHrefs?: Record<string, string>;
}

const rowBase =
  'group flex h-10 w-full items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors';
const idleRow = 'text-sidebar-fg hover:bg-surface-hover';
const activeRow = 'bg-sidebar-active text-sidebar-fg';

// Named imports keep lucide-preact tree-shaken. Unknown names fall back safely.
const collectionIcons = {
  Terminal,
  Gamepad2,
  Layers,
} as const;

function resolveCollectionIcon(name: string) {
  return collectionIcons[name as keyof typeof collectionIcons] ?? Layers;
}

/** Flat curated collection rows; only non-empty collections reach this list. */
export default function SidebarCollections({
  collections,
  activeCollectionId,
  onSelect,
  collectionHrefs,
}: Props) {
  return (
    <section dir="ltr" aria-label="مجموعه‌ها" class="flex flex-col gap-0.5">
      <div dir="ltr" class="px-2.5 py-1.5 text-xs text-fg-muted">
        <span dir="auto">مجموعه‌ها</span>
      </div>

      {collections.map((collection) => {
        const active = activeCollectionId === collection.id;
        const className = `${rowBase} ${active ? activeRow : idleRow}`;
        const Icon = resolveCollectionIcon(collection.icon);
        const content = (
          <>
            <Icon
              size={20}
              strokeWidth={1.75}
              class={`shrink-0 ${active ? 'text-sidebar-active-icon' : ''}`}
              aria-hidden="true"
            />
            <span dir="auto">{collection.title}</span>
          </>
        );

        const href = collectionHrefs?.[collection.id];
        if (href) {
          return (
            <a
              key={collection.id}
              href={href}
              class={className}
              aria-current={active ? 'page' : undefined}
              data-collection={collection.id}
            >
              {content}
            </a>
          );
        }

        return (
          <button
            key={collection.id}
            type="button"
            class={className}
            aria-pressed={active}
            data-collection={collection.id}
            onClick={() => onSelect?.(collection.id)}
          >
            {content}
          </button>
        );
      })}
    </section>
  );
}

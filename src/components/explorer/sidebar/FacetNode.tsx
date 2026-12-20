import { useState } from 'preact/hooks';
import { ChevronDown } from 'lucide-preact';
import HighlightedLabel from '../HighlightedLabel';
import { formatNumber } from '../../../lib/format';
import type { FacetNodeView } from '../../../lib/filters';

interface Props {
  groupId: string;
  node: FacetNodeView;
  selectedIds: string[];
  labelQuery: string;
  onToggle: (groupId: string, nodeId: string) => void;
}

function isLatinLabel(text: string): boolean {
  return /^[\x20-\x7E]+$/.test(text);
}

/**
 * One facet row. Clicking toggles the facet (OR within its group). Parents keep
 * their children selectable and include descendants in their own count.
 */
export default function FacetNode({ groupId, node, selectedIds, labelQuery, onToggle }: Props) {
  const [open, setOpen] = useState(true);
  const selected = selectedIds.includes(node.node.id);
  const disabled = node.count === 0 && !selected;
  const latin = isLatinLabel(node.node.label);

  return (
    <div class="flex flex-col gap-0.5">
      <div class="flex items-center gap-0.5">
        <button
          type="button"
          class={`flex min-w-0 flex-1 items-center justify-between gap-2.5 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
            selected
              ? 'bg-accent-soft font-bold text-accent-text'
              : 'text-fg-muted hover:bg-surface-hover hover:text-fg'
          } ${disabled ? 'cursor-not-allowed opacity-40' : ''}`}
          disabled={disabled}
          aria-pressed={selected}
          onClick={() => onToggle(groupId, node.node.id)}
        >
          <span
            class={`min-w-0 truncate ${latin ? 'font-mono text-xs' : ''}`}
            dir={latin ? 'ltr' : 'auto'}
          >
            <HighlightedLabel text={node.node.label} query={labelQuery} />
          </span>
          <span class="shrink-0 font-mono text-xs" dir="ltr">
            {formatNumber(node.count)}
          </span>
        </button>

        {node.children.length > 0 && (
          <button
            type="button"
            class="icon-btn h-6 w-6"
            title={open ? 'بستن زیرتگ‌ها' : 'باز کردن زیرتگ‌ها'}
            aria-label={open ? 'بستن زیرتگ‌ها' : 'باز کردن زیرتگ‌ها'}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            <ChevronDown
              size={13}
              strokeWidth={1.75}
              class={`transition-transform ${open ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
        )}
      </div>

      {open && node.children.length > 0 && (
        <div class="ms-3 flex flex-col gap-0.5 border-s border-border ps-3">
          {node.children.map((child) => (
            <FacetNode
              key={child.node.id}
              groupId={groupId}
              node={child}
              selectedIds={selectedIds}
              labelQuery={labelQuery}
              onToggle={onToggle}
            />
          ))}
        </div>
      )}
    </div>
  );
}

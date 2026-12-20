import { useState } from 'preact/hooks';
import { ChevronDown } from 'lucide-preact';
import FacetNode from './FacetNode';
import type { FacetGroupView } from '../../../lib/filters';

interface Props {
  group: FacetGroupView;
  selectedIds: string[];
  labelQuery: string;
  onToggle: (groupId: string, nodeId: string) => void;
}

/** Collapsible taxonomy group with its facet rows. */
export default function FacetGroup({ group, selectedIds, labelQuery, onToggle }: Props) {
  const [open, setOpen] = useState(true);

  return (
    <section class="flex flex-col gap-1">
      <button
        type="button"
        class="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1 text-xs font-bold text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span>{group.group.label}</span>
        <ChevronDown
          size={14}
          strokeWidth={1.75}
          class={`shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div class="flex flex-col gap-0.5">
          {group.nodes.map((node) => (
            <FacetNode
              key={node.node.id}
              groupId={group.group.id}
              node={node}
              selectedIds={selectedIds}
              labelQuery={labelQuery}
              onToggle={onToggle}
            />
          ))}
        </div>
      )}
    </section>
  );
}

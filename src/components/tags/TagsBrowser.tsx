import { useMemo, useState } from 'preact/hooks';
import { Search, X } from 'lucide-preact';
import HighlightedLabel from '../explorer/HighlightedLabel';
import {
  buildFacetView,
  type FacetGroupView,
  type FacetNodeView,
} from '../../lib/filters';
import { buildTagHref } from '../../lib/url-state';
import { formatNumber } from '../../lib/format';
import type { Taxonomy, TaxonomyGroup } from '../../lib/types';

interface Props {
  taxonomy: Taxonomy;
  counts: Record<string, Record<string, number>>;
  totalProjects: number;
}

function isLatinLabel(text: string): boolean {
  return /^[\x20-\x7E]+$/.test(text);
}

function countNodes(groups: FacetGroupView[]): number {
  function count(nodes: FacetNodeView[]): number {
    return nodes.reduce((sum, node) => sum + 1 + count(node.children), 0);
  }
  return groups.reduce((sum, group) => sum + count(group.nodes), 0);
}

function TagNode({
  group,
  node,
  query,
}: {
  group: TaxonomyGroup;
  node: FacetNodeView;
  query: string;
}) {
  const href = buildTagHref(group.param, node.node.id);
  const dimmed = node.count === 0;
  const latin = isLatinLabel(node.node.label);

  return (
    <div class="flex flex-col gap-0.5">
      {/* Real anchor to the home explorer with the matching URL param. */}
      <a
        href={href}
        class={`flex items-center justify-between gap-2.5 rounded-md px-2.5 py-1.5 text-sm transition-colors hover:bg-surface-hover ${
          dimmed ? 'text-fg-muted opacity-40' : 'text-fg'
        }`}
        title={dimmed ? 'هنوز پروژه‌ای با این دسته نیست' : node.node.label}
      >
        <span
          class={`min-w-0 truncate ${latin ? 'font-mono text-xs' : ''}`}
          dir={latin ? 'ltr' : 'auto'}
        >
          <HighlightedLabel text={node.node.label} query={query} />
        </span>
        <span class="shrink-0 font-mono text-xs text-fg-muted" dir="ltr">
          {formatNumber(node.count)}
        </span>
      </a>

      {node.children.length > 0 && (
        <div class="ms-3 flex flex-col gap-0.5 border-s border-border ps-3">
          {node.children.map((child) => (
            <TagNode key={child.node.id} group={group} node={child} query={query} />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Client island for /tags: filters every group's labels (hierarchy and counts
 * included) using the shared Persian normalization. Tags are plain anchors, so
 * the page works as static HTML without hydration too.
 */
export default function TagsBrowser({ taxonomy, counts, totalProjects }: Props) {
  const [query, setQuery] = useState('');
  const groups = useMemo(() => buildFacetView(taxonomy, counts, query), [taxonomy, counts, query]);
  const visibleTags = useMemo(() => countNodes(groups), [groups]);

  return (
    <div class="flex flex-col gap-4">
      <div class="relative flex items-center">
        <span class="pointer-events-none absolute start-3 flex items-center text-fg-muted">
          <Search size={15} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <input
          type="search"
          class="input h-10 ps-9 pe-9"
          placeholder="جست‌وجوی دسته‌ها..."
          aria-label="جست‌وجوی دسته‌ها"
          value={query}
          onInput={(event) => setQuery((event.target as HTMLInputElement).value)}
        />
        {query && (
          <button
            type="button"
            class="icon-btn absolute end-2"
            title="پاک کردن جست‌وجو"
            aria-label="پاک کردن جست‌وجو"
            onClick={() => setQuery('')}
          >
            <X size={14} strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
      </div>

      <div class="flex items-center justify-between gap-2 text-xs text-fg-muted">
        <span>{formatNumber(visibleTags)} دسته</span>
        <span>از {formatNumber(totalProjects)} پروژه</span>
      </div>

      {groups.length === 0 ? (
        <p class="rounded-lg border border-dashed border-border-strong bg-surface px-4 py-6 text-center text-sm text-fg-muted">
          دسته‌ای با این عبارت پیدا نشد.
        </p>
      ) : (
        <div class="grid items-start gap-3 md:grid-cols-2">
          {groups.map((group) => (
            <section key={group.group.id} class="card flex flex-col gap-1.5">
              <h2 class="text-xs font-bold text-fg-muted">{group.group.label}</h2>
              <div class="flex flex-col gap-0.5">
                {group.nodes.map((node) => (
                  <TagNode
                    key={node.node.id}
                    group={group.group}
                    node={node}
                    query={query}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

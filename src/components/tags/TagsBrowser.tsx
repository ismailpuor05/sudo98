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

/** Directory page hides empty facets (zero-count rows and empty groups). */
function withoutZeroCounts(groups: FacetGroupView[]): FacetGroupView[] {
  function prune(nodes: FacetNodeView[]): FacetNodeView[] {
    return nodes
      .filter((node) => node.count > 0)
      .map((node) => ({ ...node, children: prune(node.children) }));
  }

  return groups
    .map((group) => ({ ...group, nodes: prune(group.nodes) }))
    .filter((group) => group.nodes.length > 0);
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
  const latin = isLatinLabel(node.node.label);

  return (
    <div class="flex flex-col">
      {/* Real anchor to the home explorer with the matching URL param. */}
      <a
        href={href}
        class="flex h-9 items-center justify-between gap-3 rounded-md px-2.5 text-sm text-fg transition-colors hover:bg-surface-hover hover:text-link-hover"
        title={node.node.label}
      >
        <span class="min-w-0 flex-1 truncate text-start">
          <span class={latin ? 'font-mono text-xs' : ''} dir={latin ? 'ltr' : 'auto'}>
            <HighlightedLabel text={node.node.label} query={query} />
          </span>
        </span>
        <span class="w-10 shrink-0 text-end font-mono text-xs text-fg-muted" dir="ltr">
          {formatNumber(node.count)}
        </span>
      </a>

      {node.children.length > 0 && (
        <div class="ms-4 flex flex-col border-s border-border ps-3">
          {node.children.map((child) => (
            <TagNode key={child.node.id} group={group} node={child} query={query} />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Client island for /tags: LTR directory with one compact search input,
 * grouped sections and real tag anchors. Names sit on the left, counts on the
 * right, Persian labels use dir="auto", and zero-count rows stay hidden.
 * Filtering uses the shared Persian normalization; links are BASE_URL-aware.
 */
export default function TagsBrowser({ taxonomy, counts, totalProjects }: Props) {
  const [query, setQuery] = useState('');
  const groups = useMemo(
    () => withoutZeroCounts(buildFacetView(taxonomy, counts, query)),
    [taxonomy, counts, query],
  );
  const visibleTags = useMemo(() => countNodes(groups), [groups]);

  return (
    <div dir="ltr" class="flex flex-col gap-4">
      <div class="relative flex max-w-md items-center">
        <span class="pointer-events-none absolute start-3 flex items-center text-fg-muted">
          <Search size={15} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <input
          type="search"
          dir="auto"
          class="input h-9 ps-9 pe-9"
          placeholder="جست‌وجوی دسته‌ها..."
          aria-label="جست‌وجوی دسته‌ها"
          value={query}
          onInput={(event) => setQuery((event.target as HTMLInputElement).value)}
        />
        {query && (
          <button
            type="button"
            class="icon-btn absolute end-1.5 h-7 w-7"
            title="پاک کردن جست‌وجو"
            aria-label="پاک کردن جست‌وجو"
            onClick={() => setQuery('')}
          >
            <X size={14} strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
      </div>

      <div class="flex items-center justify-between gap-2 border-b border-border pb-2 text-xs text-fg-muted">
        <span dir="auto">{formatNumber(visibleTags)} دسته</span>
        <span dir="auto">از {formatNumber(totalProjects)} پروژه</span>
      </div>

      {groups.length === 0 ? (
        <p
          class="border-y border-border py-8 text-center text-sm text-fg-muted"
          dir="auto"
        >
          دسته‌ای با این عبارت پیدا نشد.
        </p>
      ) : (
        <div class="flex flex-col">
          {groups.map((group) => (
            <section
              key={group.group.id}
              class="flex flex-col gap-1 border-b border-border py-4 first:pt-0 last:border-b-0 last:pb-0"
            >
              <h2 class="px-2.5 pb-0.5 text-sm font-bold text-fg">
                <span dir="auto">{group.group.label}</span>
              </h2>
              <div class="flex flex-col">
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

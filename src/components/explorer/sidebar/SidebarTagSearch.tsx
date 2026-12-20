import { useState } from 'preact/hooks';
import { Search, X } from 'lucide-preact';
import HighlightedLabel from '../HighlightedLabel';
import {
  matchingFacetTags,
  type FacetGroupView,
  type SelectedFacets,
} from '../../../lib/filters';
import { formatNumber } from '../../../lib/format';

interface Props {
  groups: FacetGroupView[];
  selected: SelectedFacets;
  /** Top-bar tags/all query, reused when the local input is empty. */
  externalQuery: string;
  onApplyTag: (groupId: string, nodeId: string) => void;
}

/**
 * Compact tag search for the sidebar. Uses the same label-matching logic and
 * Persian normalization as the top search's tags scope; matching tags appear
 * inline and clicking one applies the filter.
 */
export default function SidebarTagSearch({
  groups,
  selected,
  externalQuery,
  onApplyTag,
}: Props) {
  const [localQuery, setLocalQuery] = useState('');

  const activeQuery = localQuery.trim() ? localQuery : externalQuery.trim();
  const matches = matchingFacetTags(groups, activeQuery);

  return (
    <div class="flex flex-col gap-1.5">
      <div class="relative flex items-center">
        <span class="pointer-events-none absolute start-2.5 flex items-center text-fg-muted">
          <Search size={14} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <input
          type="search"
          class="input h-8 ps-8 pe-8 text-xs"
          placeholder="جست‌وجوی دسته‌ها"
          aria-label="جست‌وجوی دسته‌ها"
          value={localQuery}
          onInput={(event) => setLocalQuery((event.target as HTMLInputElement).value)}
        />
        {localQuery && (
          <button
            type="button"
            class="icon-btn absolute end-1.5 h-6 w-6"
            title="پاک کردن جست‌وجوی دسته‌ها"
            aria-label="پاک کردن جست‌وجوی دسته‌ها"
            onClick={() => setLocalQuery('')}
          >
            <X size={12} strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
      </div>

      {activeQuery &&
        (matches.length > 0 ? (
          <ul class="flex flex-col gap-0.5" aria-label="دسته‌های یافت‌شده">
            {matches.map((match) => {
              const isSelected = (selected[match.groupId] ?? []).includes(match.node.id);
              return (
                <li key={`${match.groupId}:${match.node.id}`}>
                  <button
                    type="button"
                    class={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-start text-sm transition-colors ${
                      isSelected
                        ? 'bg-accent-soft font-bold text-accent-text'
                        : 'text-fg-muted hover:bg-surface-hover hover:text-fg'
                    }`}
                    aria-pressed={isSelected}
                    onClick={() => onApplyTag(match.groupId, match.node.id)}
                  >
                    <span class="flex min-w-0 flex-col">
                      <span class="truncate" dir="auto">
                        <HighlightedLabel text={match.node.label} query={activeQuery} />
                      </span>
                      <span class="truncate text-xs text-fg-muted">{match.groupLabel}</span>
                    </span>
                    <span class="shrink-0 font-mono text-xs" dir="ltr">
                      {formatNumber(match.count)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p class="px-2.5 text-xs text-fg-muted">تگی با این عبارت پیدا نشد.</p>
        ))}
    </div>
  );
}

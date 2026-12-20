import type { SearchScope } from '../../lib/search';

interface Props {
  scope: SearchScope;
  onScopeChange: (scope: SearchScope) => void;
}

const options: Array<{ value: SearchScope; label: string }> = [
  { value: 'all', label: 'همه' },
  { value: 'projects', label: 'پروژه‌ها' },
  { value: 'tags', label: 'تگ‌ها' },
];

/** Segmented control for the search scope: all | projects | tags. */
export default function ScopeControl({ scope, onScopeChange }: Props) {
  return (
    <div
      role="group"
      aria-label="محدوده جست‌وجو"
      class="inline-flex items-center gap-0.5 rounded-md border border-border bg-surface p-0.5"
    >
      {options.map((option) => {
        const active = scope === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            class={`rounded-sm px-2.5 py-1 text-xs transition-colors ${
              active
                ? 'bg-accent-soft font-bold text-accent-text'
                : 'text-fg-muted hover:bg-surface-hover hover:text-fg'
            }`}
            onClick={() => onScopeChange(option.value)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

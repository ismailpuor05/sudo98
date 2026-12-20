import { Search } from 'lucide-preact';

interface Props {
  onReset: () => void;
}

/** Shown when search and facets match no projects. */
export default function EmptyState({ onReset }: Props) {
  return (
    <section
      class="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border-strong bg-surface px-6 py-10 text-center"
      aria-live="polite"
    >
      <Search size={22} strokeWidth={1.75} class="text-fg-muted" aria-hidden="true" />
      <p class="text-lg font-light text-fg">پروژه‌ای پیدا نشد</p>
      <p class="text-sm text-fg-muted">
        جست‌وجو یا فیلترها را تغییر بده تا پروژه‌های بیشتری ببینی.
      </p>
      <button type="button" class="btn-outline" onClick={onReset}>
        پاک کردن جست‌وجو و فیلترها
      </button>
    </section>
  );
}

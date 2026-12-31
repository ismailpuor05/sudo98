import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentType } from 'preact';
import { LoaderCircle, X } from 'lucide-preact';
import { PALETTE_TABS, adjacentPaletteTab, type PaletteTab } from '../../lib/palette';
import type { FacetGroupView } from '../../lib/filters';
import type { ProjectSearchIndex, PaletteData } from '../../lib/palette-data';
import type { Project } from '../../lib/types';
import type { CommandPaletteProps } from './CommandPalette';

type CommonProps = Pick<
  CommandPaletteProps,
  'initialTab' | 'onSelectProject' | 'onSelectTag' | 'onClose'
>;

type Props = CommonProps &
  (
    | {
        projects: Project[];
        categories: FacetGroupView[];
        searchIndex: ProjectSearchIndex;
      }
    | {
        projects?: undefined;
        categories?: undefined;
        searchIndex?: undefined;
      }
  );

type LoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | {
      status: 'ready';
      Component: ComponentType<CommandPaletteProps>;
      data: PaletteData;
    };

const dialogClass =
  'flex h-128 max-h-full w-full max-w-xl flex-col overflow-hidden rounded-lg border border-border-strong bg-surface shadow-panel';

const FOCUSABLE_SELECTOR =
  'input:not([disabled]), button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

/**
 * Mounts the search dialog shell immediately so Ctrl+K / "/" always opens on
 * the first press. Only the heavy dialog/search-code chunk and, on non-home
 * pages, catalog.json load on demand. Typed text and the selected tab live in
 * this wrapper until the real dialog takes over, and stay intact on retry.
 */
export default function LazyCommandPalette(props: Props) {
  const { initialTab = 'all', onSelectProject, onSelectTag, onClose } = props;
  const [tab, setTab] = useState<PaletteTab>(initialTab);
  const [query, setQuery] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  // Remember the trigger before the loading shell mounts; restore it when the
  // whole palette closes. The real dialog's own restore targets the wrapper
  // input, which is gone by then, so only this cleanup matters.
  const previousFocus = useRef<HTMLElement | null>(null);

  const readyProjects = props.projects;
  const readyCategories = props.categories;
  const readySearchIndex = props.searchIndex;

  useEffect(() => {
    previousFocus.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return () => {
      const target = previousFocus.current;
      if (target && target.isConnected) target.focus();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const inlineData: PaletteData | null =
      readyProjects && readyCategories && readySearchIndex
        ? {
            projects: readyProjects,
            categories: readyCategories,
            searchIndex: readySearchIndex,
          }
        : null;

    void (async () => {
      try {
        const [module, data] = await Promise.all([
          import('./CommandPalette'),
          inlineData
            ? Promise.resolve(inlineData)
            : import('../../lib/palette-data').then((loader) =>
                loader.loadPaletteData(controller.signal),
              ),
        ]);
        if (cancelled) return;
        setState({
          status: 'ready',
          Component: module.default,
          data,
        });
      } catch {
        if (cancelled) return;
        setState({ status: 'error' });
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [attempt]);

  useEffect(() => {
    if (state.status !== 'ready') inputRef.current?.focus();
  }, [state.status]);

  if (state.status === 'ready') {
    const Dialog = state.Component;
    return (
      <Dialog
        initialTab={tab}
        initialQuery={query}
        restoreFocus={false}
        projects={state.data.projects}
        categories={state.data.categories}
        searchIndex={state.data.searchIndex}
        onSelectProject={onSelectProject}
        onSelectTag={onSelectTag}
        onClose={onClose}
      />
    );
  }

  const inputEmpty = query.length === 0;
  const retry = () => {
    inputRef.current?.focus();
    setState({ status: 'loading' });
    setAttempt((value) => value + 1);
  };

  return (
    <div
      class="fixed inset-0 z-50 flex items-start justify-center p-4 sm:items-center"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        dir="ltr"
        role="dialog"
        aria-modal="true"
        aria-label="جستجو و دسترسی سریع"
        class={dialogClass}
        onKeyDown={(event) => {
          if (event.code === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            if (!inputEmpty) {
              setQuery('');
              inputRef.current?.focus();
              return;
            }
            onClose();
            return;
          }

          if (event.code === 'Tab') {
            const dialog = dialogRef.current;
            if (!dialog) return;
            const focusables = Array.from(
              dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
            ).filter((element) => element.getClientRects().length > 0);
            if (focusables.length === 0) return;
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (event.shiftKey && document.activeElement === first) {
              event.preventDefault();
              last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
              event.preventDefault();
              first.focus();
            }
            return;
          }

          if (
            inputEmpty &&
            event.target === inputRef.current &&
            (event.code === 'ArrowLeft' || event.code === 'ArrowRight')
          ) {
            event.preventDefault();
            setTab(adjacentPaletteTab(tab, event.code === 'ArrowLeft' ? -1 : 1));
          }
        }}
      >
        <div class="flex shrink-0 items-center gap-2 border-b border-border px-3 py-2.5">
          <input
            ref={inputRef}
            type="text"
            dir="auto"
            value={query}
            placeholder="جست‌وجو در پروژه‌ها، دسته‌ها، توسعه‌دهنده‌ها و جایگزین‌ها..."
            aria-label="جست‌وجو"
            autocomplete="off"
            spellcheck={false}
            class="min-w-0 flex-1 bg-transparent text-base text-fg placeholder:text-fg-muted focus:outline-none"
            onInput={(event) => setQuery((event.target as HTMLInputElement).value)}
          />
          <button
            type="button"
            class="icon-btn h-8 w-8"
            title={inputEmpty ? 'بستن' : 'پاک کردن جست‌وجو'}
            aria-label={inputEmpty ? 'بستن' : 'پاک کردن جست‌وجو'}
            onClick={() => {
              if (!inputEmpty) {
                setQuery('');
                inputRef.current?.focus();
                return;
              }
              onClose();
            }}
          >
            <X size={16} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div
          role="tablist"
          aria-label="بخش‌های جست‌وجو"
          class="filter-rail flex shrink-0 items-center justify-start gap-0.5 overflow-x-auto border-b border-border px-2 py-1.5"
        >
          {PALETTE_TABS.map((item) => {
            const active = item.id === tab;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                class={`shrink-0 whitespace-nowrap rounded-md px-2 py-1 text-xs transition-colors ${
                  active
                    ? 'bg-surface-hover font-bold text-fg'
                    : 'text-fg-muted hover:bg-surface-hover hover:text-fg'
                }`}
                onClick={() => setTab(item.id)}
              >
                <span dir="auto">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div class="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
          {state.status === 'loading' ? (
            <p
              role="status"
              class="flex items-center gap-2 text-sm text-fg-muted"
            >
              <LoaderCircle
                size={15}
                strokeWidth={1.75}
                class="animate-spin"
                aria-hidden="true"
              />
              <span dir="auto">در حال بارگذاری جست‌وجو…</span>
            </p>
          ) : (
            <div role="alert" class="flex flex-col items-center gap-3">
              <p class="text-sm text-fg-muted" dir="auto">
                بارگذاری جست‌وجو ناموفق بود.
              </p>
              <button type="button" class="btn-outline" onClick={retry}>
                تلاش دوباره
              </button>
            </div>
          )}
        </div>

        <div class="flex h-10 shrink-0 flex-nowrap items-center justify-between gap-3 overflow-hidden whitespace-nowrap border-t border-border px-3 text-xs text-fg-muted">
          <div class="flex min-w-0 items-center gap-x-3">
            <span class="inline-flex items-center gap-1.5">
              <kbd class="kbd-key">Esc</kbd>
              <span dir="auto">بستن</span>
            </span>
            <span class="inline-flex items-center gap-1.5">
              <span class="inline-flex items-center gap-1">
                <kbd class="kbd-key">↑</kbd>
                <kbd class="kbd-key">↓</kbd>
              </span>
              <span dir="auto">حرکت</span>
            </span>
            <span class="inline-flex items-center gap-1.5">
              <kbd class="kbd-key">Enter</kbd>
              <span dir="auto">باز کردن</span>
            </span>
          </div>

          <span
            class={`${
              inputEmpty ? '' : 'invisible '
            }hidden shrink-0 items-center gap-1.5 sm:inline-flex`}
          >
            <span class="inline-flex items-center gap-1">
              <kbd class="kbd-key">←</kbd>
              <kbd class="kbd-key">→</kbd>
            </span>
            <span dir="auto">تغییر بخش</span>
          </span>
        </div>
      </div>
    </div>
  );
}

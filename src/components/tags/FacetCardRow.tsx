import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { formatNumber } from '../../lib/format';

export interface FacetCard {
  id: string;
  label: string;
  count: number;
  projects: string[];
  href: string;
  /** Soft background + accent text for the main icon tile. */
  toneClass: string;
  /** Accent text alone for the faint corner watermark. */
  toneTextClass: string;
  icon: (size: number) => ComponentChildren;
}

interface Props {
  title: string;
  cards: FacetCard[];
}

/**
 * One horizontally paged directory row. Touch keeps native overflow swiping;
 * mouse users can drag the row (without activating the card) and use the
 * page dots below it. Dots disappear when every card fits.
 */
export default function FacetCardRow({ title, cards }: Props) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const cleanupDragRef = useRef<(() => void) | null>(null);
  const suppressClickRef = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [pager, setPager] = useState({ pages: 1, active: 0 });

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const update = () => {
      const max = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
      const pages = max <= 1 ? 1 : Math.ceil(scroller.scrollWidth / scroller.clientWidth);
      const active =
        pages <= 1 || max === 0
          ? 0
          : Math.round((scroller.scrollLeft / max) * (pages - 1));
      setPager((previous) =>
        previous.pages === pages && previous.active === active
          ? previous
          : { pages, active },
      );
    };

    update();
    scroller.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(scroller);

    return () => {
      scroller.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      observer?.disconnect();
    };
  }, [cards.length]);

  useEffect(() => () => cleanupDragRef.current?.(), []);

  const goToPage = (index: number) => {
    const scroller = scrollerRef.current;
    if (!scroller || pager.pages <= 1) return;
    const max = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
    const left = pager.pages === 2 ? (index === 0 ? 0 : max) : (index / (pager.pages - 1)) * max;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    scroller.scrollTo({ left, behavior: reduced ? 'auto' : 'smooth' });
  };

  const startMouseDrag = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    const scroller = scrollerRef.current;
    if (!scroller) return;

    cleanupDragRef.current?.();
    const startX = event.clientX;
    const startScroll = scroller.scrollLeft;
    let moved = false;

    const cleanup = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
    };
    const finish = () => {
      cleanup();
      cleanupDragRef.current = null;
      setDragging(false);
      if (moved) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 0);
      }
    };
    const move = (moveEvent: PointerEvent) => {
      const delta = moveEvent.clientX - startX;
      if (!moved && Math.abs(delta) <= 4) return;
      if (!moved) {
        moved = true;
        setDragging(true);
      }
      moveEvent.preventDefault();
      scroller.scrollLeft = startScroll - delta;
    };

    cleanupDragRef.current = cleanup;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  };

  return (
    <section class="flex min-w-0 flex-col gap-2" aria-labelledby={`row-${title}`}>
      <h2 id={`row-${title}`} class="text-sm font-bold text-fg">
        <span dir="auto">{title}</span>
      </h2>

      <div
        ref={scrollerRef}
        dir="ltr"
        class={`card-row -mx-1 flex snap-x select-none gap-3 overflow-x-auto px-1 py-1 ${
          dragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        onPointerDown={(event) => startMouseDrag(event as unknown as PointerEvent)}
        onDragStart={(event) => event.preventDefault()}
        onClickCapture={(event) => {
          if (!suppressClickRef.current) return;
          suppressClickRef.current = false;
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        {cards.map((card) => (
          <a
            key={card.id}
            href={card.href}
            data-row-card
            draggable={false}
            title={card.label}
            class="relative flex h-44 w-64 shrink-0 snap-start flex-col overflow-hidden rounded-lg border border-border bg-surface p-4 text-start transition-colors hover:border-border-strong hover:bg-surface-2"
          >
            <span
              aria-hidden="true"
              class={`pointer-events-none absolute -bottom-4 -end-3 opacity-10 ${card.toneTextClass}`}
            >
              {card.icon(96)}
            </span>

            <span class="relative flex items-start justify-between gap-3">
              <span
                aria-hidden="true"
                class={`flex h-11 w-11 items-center justify-center rounded-lg ${card.toneClass}`}
              >
                {card.icon(26)}
              </span>
              <span class="pt-1 font-mono text-xs text-fg-muted" dir="ltr">
                {formatNumber(card.count)}
              </span>
            </span>

            <span class="relative mt-auto flex flex-col gap-0.5">
              <span class="truncate text-sm font-bold text-fg" dir="auto">
                {card.label}
              </span>
              {card.projects.map((name) => (
                <span key={name} class="truncate text-xs text-fg-muted" dir="auto">
                  {name}
                </span>
              ))}
            </span>
          </a>
        ))}
      </div>

      {pager.pages > 1 && (
        <div
          class="flex items-center justify-center gap-0.5"
          role="group"
          aria-label={`صفحه‌بندی ${title}`}
        >
          {Array.from({ length: pager.pages }, (_, index) => (
            <button
              key={index}
              type="button"
              class="inline-flex h-5 w-4 items-center justify-center rounded-full"
              aria-label={`${title}: صفحه ${formatNumber(index + 1)}`}
              aria-current={index === pager.active ? 'page' : undefined}
              title={`صفحه ${formatNumber(index + 1)}`}
              onClick={() => goToPage(index)}
            >
              <span
                class={`block h-1.5 rounded-full transition-all ${
                  index === pager.active ? 'w-4 bg-accent' : 'w-1.5 bg-border-strong'
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

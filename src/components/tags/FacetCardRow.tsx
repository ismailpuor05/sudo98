import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { ChevronLeft, ChevronRight } from 'lucide-preact';
import { formatNumber } from '../../lib/format';

export interface FacetCard {
  id: string;
  label: string;
  count: number;
  href: string;
  toneClass: string;
  icon: ComponentChildren;
}

interface Props {
  title: string;
  cards: FacetCard[];
}

/**
 * One horizontally scrollable directory row. Touch uses native overflow
 * scrolling with snap; desktop gets small arrows that page by one card.
 * The row is LTR, while each Persian label opts into dir="auto".
 */
export default function FacetCardRow({ title, cards }: Props) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const update = () => {
      const max = scroller.scrollWidth - scroller.clientWidth;
      setCanLeft(scroller.scrollLeft > 1);
      setCanRight(max - scroller.scrollLeft > 1);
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

  const scrollByCard = (direction: -1 | 1) => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const card = scroller.querySelector<HTMLElement>('[data-row-card]');
    const step = (card?.offsetWidth ?? 192) + 12;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    scroller.scrollBy({ left: direction * step, behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <section class="flex min-w-0 flex-col gap-2" aria-labelledby={`row-${title}`}>
      <div class="flex h-8 items-center justify-between gap-2">
        <h2 id={`row-${title}`} class="text-sm font-bold text-fg">
          <span dir="auto">{title}</span>
        </h2>
        {(canLeft || canRight) && (
          <div class="hidden items-center gap-1 md:flex">
            <button
              type="button"
              class="icon-btn h-7 w-7 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent"
              aria-label={`${title}: کارت‌های قبلی`}
              title="کارت‌های قبلی"
              disabled={!canLeft}
              onClick={() => scrollByCard(-1)}
            >
              <ChevronLeft size={16} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              class="icon-btn h-7 w-7 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent"
              aria-label={`${title}: کارت‌های بعدی`}
              title="کارت‌های بعدی"
              disabled={!canRight}
              onClick={() => scrollByCard(1)}
            >
              <ChevronRight size={16} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <div
        ref={scrollerRef}
        dir="ltr"
        class="card-row -mx-1 flex snap-x gap-3 overflow-x-auto px-1 py-1"
      >
        {cards.map((card) => (
          <a
            key={card.id}
            href={card.href}
            data-row-card
            title={card.label}
            class="flex h-24 w-48 shrink-0 snap-start flex-col justify-between rounded-lg border border-border bg-surface p-3 transition-colors hover:border-border-strong hover:bg-surface-2"
          >
            <span
              class={`flex h-8 w-8 items-center justify-center rounded-md ${card.toneClass}`}
              aria-hidden="true"
            >
              {card.icon}
            </span>
            <span class="flex items-end justify-between gap-2">
              <span class="min-w-0 truncate text-sm font-bold text-fg" dir="auto">
                {card.label}
              </span>
              <span class="shrink-0 font-mono text-xs text-fg-muted" dir="ltr">
                {formatNumber(card.count)}
              </span>
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}

import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import EmblaCarousel, { type EmblaCarouselType } from 'embla-carousel';
import { ChevronLeft, ChevronRight } from 'lucide-preact';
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

interface CarouselState {
  snaps: number;
  selected: number;
  canPrev: boolean;
  canNext: boolean;
}

/**
 * Embla-powered horizontal directory row: mouse/touch dragging with snapping,
 * one edge chevron while more cards exist that way, and clickable dots taken
 * from Embla's snap points. A click guard keeps drags from opening cards.
 */
export default function FacetCardRow({ title, cards }: Props) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const emblaRef = useRef<EmblaCarouselType | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const draggedRef = useRef(false);
  const suppressClickRef = useRef(false);
  const [carousel, setCarousel] = useState<CarouselState>({
    snaps: 0,
    selected: 0,
    canPrev: false,
    canNext: false,
  });

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const embla = EmblaCarousel(viewport, {
      align: 'start',
      containScroll: false,
      dragFree: false,
      skipSnaps: false,
      duration: 25,
    });
    emblaRef.current = embla;

    const update = () => {
      const snaps = embla.scrollSnapList().length;
      const selected = Math.min(embla.selectedScrollSnap(), Math.max(0, snaps - 1));
      const next: CarouselState = {
        snaps,
        selected,
        canPrev: embla.canScrollPrev(),
        canNext: embla.canScrollNext(),
      };
      setCarousel((previous) =>
        previous.snaps === next.snaps &&
        previous.selected === next.selected &&
        previous.canPrev === next.canPrev &&
        previous.canNext === next.canNext
          ? previous
          : next,
      );
    };

    update();
    embla.on('select', update);
    embla.on('scroll', update);
    embla.on('reInit', update);
    embla.on('settle', update);

    return () => {
      embla.destroy();
      emblaRef.current = null;
    };
  }, [cards]);

  // Track pointer travel only to suppress the click that follows a real drag.
  useEffect(() => {
    const move = (event: PointerEvent) => {
      const start = pointerStartRef.current;
      if (!start) return;
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6) {
        draggedRef.current = true;
      }
    };
    const finish = () => {
      if (!pointerStartRef.current) return;
      pointerStartRef.current = null;
      if (draggedRef.current) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 80);
      }
      draggedRef.current = false;
    };

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
    };
  }, []);

  const scrollToSnap = (index: number) => emblaRef.current?.scrollTo(index);
  const hasPaging = carousel.snaps > 1;

  return (
    <section class="flex min-w-0 flex-col gap-2" aria-labelledby={`row-${title}`}>
      <h2 id={`row-${title}`} class="text-sm font-bold text-fg">
        <span dir="auto">{title}</span>
      </h2>

      <div class="relative">
        <div
          ref={viewportRef}
          dir="ltr"
          class="touch-pan-y overflow-hidden"
          onPointerDown={(event) => {
            if (event.pointerType === 'mouse' && event.button !== 0) return;
            pointerStartRef.current = { x: event.clientX, y: event.clientY };
            draggedRef.current = false;
          }}
          onDragStart={(event) => event.preventDefault()}
          onClickCapture={(event) => {
            if (!suppressClickRef.current) return;
            suppressClickRef.current = false;
            event.preventDefault();
            event.stopPropagation();
          }}
        >
          <div class="card-row flex cursor-grab select-none gap-3 active:cursor-grabbing">
            {cards.map((card) => (
              <a
                key={card.id}
                href={card.href}
                draggable={false}
                title={card.label}
                class="relative flex h-44 w-64 shrink-0 flex-col overflow-hidden rounded-lg border border-border bg-surface p-4 transition-colors hover:border-border-strong hover:bg-surface-2"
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

                <span
                  class="relative mt-auto flex min-w-0 flex-col gap-0.5 text-start"
                  dir="ltr"
                >
                  <span class="truncate text-sm font-bold text-fg">
                    <bdi dir="auto">{card.label}</bdi>
                  </span>
                  {card.projects.map((name) => (
                    <span key={name} class="truncate text-xs text-fg-muted">
                      <bdi dir="auto">{name}</bdi>
                    </span>
                  ))}
                </span>
              </a>
            ))}
          </div>
        </div>

        {hasPaging && carousel.canPrev && (
          <button
            type="button"
            class="icon-btn absolute start-1 top-1/2 z-10 h-7 w-7 -translate-y-1/2 rounded-full border border-border bg-surface text-fg hover:border-border-strong"
            aria-label={`${title}: کارت‌های قبلی`}
            title="کارت‌های قبلی"
            onClick={() => emblaRef.current?.scrollPrev()}
          >
            <ChevronLeft size={15} strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
        {hasPaging && carousel.canNext && (
          <button
            type="button"
            class="icon-btn absolute end-1 top-1/2 z-10 h-7 w-7 -translate-y-1/2 rounded-full border border-border bg-surface text-fg hover:border-border-strong"
            aria-label={`${title}: کارت‌های بعدی`}
            title="کارت‌های بعدی"
            onClick={() => emblaRef.current?.scrollNext()}
          >
            <ChevronRight size={15} strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
      </div>

      {hasPaging && (
        <div
          class="flex items-center justify-center gap-0.5"
          role="group"
          aria-label={`صفحه‌بندی ${title}`}
        >
          {Array.from({ length: carousel.snaps }, (_, index) => (
            <button
              key={index}
              type="button"
              class="inline-flex h-5 w-4 items-center justify-center rounded-full"
              aria-label={`${title}: صفحه ${formatNumber(index + 1)}`}
              aria-current={index === carousel.selected ? 'page' : undefined}
              title={`صفحه ${formatNumber(index + 1)}`}
              onClick={() => scrollToSnap(index)}
            >
              <span
                class={`block h-1.5 rounded-full transition-all ${
                  index === carousel.selected ? 'w-4 bg-accent' : 'w-1.5 bg-border-strong'
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

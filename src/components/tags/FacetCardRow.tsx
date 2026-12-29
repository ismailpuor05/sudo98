import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import EmblaCarousel, { type EmblaCarouselType } from 'embla-carousel';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-preact';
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
  /** Full accent colour value for hover/focus border and arrow. */
  tone: string;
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
  progress: number;
  single: boolean;
}

/**
 * Embla-powered horizontal directory row. Dragging and horizontal wheel or
 * trackpad gestures scroll freely in proportion to the input, while arrows,
 * dots and page snaps step two cards at a time. Both header chevrons stay
 * visible and dim at the ends, and a click guard keeps drags from opening
 * cards.
 */
export default function FacetCardRow({ title, cards }: Props) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const emblaRef = useRef<EmblaCarouselType | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const draggedRef = useRef(false);
  const suppressClickRef = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [carousel, setCarousel] = useState<CarouselState>({
    snaps: 0,
    selected: 0,
    canPrev: false,
    canNext: false,
    progress: 0,
    single: false,
  });

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const reduceMotion =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.classList.contains('reduced-motion');
    const getOptions = (single: boolean) => ({
      align: 'start' as const,
      containScroll: false as const,
      dragFree: true,
      skipSnaps: false,
      slidesToScroll: single ? 1 : 2,
      duration: reduceMotion ? 0 : 40,
    });
    const embla = EmblaCarousel(viewport, getOptions(false));
    emblaRef.current = embla;
    let single = false;

    // A single card per view uses one-card snap steps and a progress bar.
    // Measure real slide spacing so the breakpoint follows the container width.
    const isSingleView = () => {
      const slides = embla.slideNodes();
      if (slides.length < 2 || viewport.clientWidth <= 0) return false;
      const first = slides[0].getBoundingClientRect();
      const second = slides[1].getBoundingClientRect();
      const step = Math.abs(second.left - first.left) || first.width;
      return step > 0 && viewport.clientWidth < step * 2;
    };

    const update = () => {
      const snaps = embla.scrollSnapList().length;
      const selected = Math.min(embla.selectedScrollSnap(), Math.max(0, snaps - 1));
      const next: CarouselState = {
        snaps,
        selected,
        canPrev: embla.canScrollPrev(),
        canNext: embla.canScrollNext(),
        progress: snaps > 1 ? Math.min(1, Math.max(0, embla.scrollProgress())) : 0,
        single,
      };
      setCarousel((previous) =>
        previous.snaps === next.snaps &&
        previous.selected === next.selected &&
        previous.canPrev === next.canPrev &&
        previous.canNext === next.canNext &&
        previous.progress === next.progress &&
        previous.single === next.single
          ? previous
          : next,
      );
    };

    const measure = () => {
      const nextSingle = isSingleView();
      if (nextSingle !== single) {
        single = nextSingle;
        embla.reInit(getOptions(single));
      }
      update();
    };

    // Horizontal wheel / trackpad input moves exactly by the received delta
    // instead of jumping a fixed page. Events accumulate on Embla's target so
    // fast trackpad scrolling stays smooth.
    const onWheel = (event: WheelEvent) => {
      const horizontal =
        Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.shiftKey
          ? event.deltaX || event.deltaY
          : 0;
      if (!horizontal) return;

      const unit =
        event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? window.innerWidth : 1;
      const delta = horizontal * unit;
      if (!delta) return;

      const engine = embla.internalEngine();
      const target = engine.target.get();
      const { min, max } = engine.limit;
      if ((delta > 0 && target <= min) || (delta < 0 && target >= max)) return;

      event.preventDefault();
      engine.scrollBody.useBaseFriction().useDuration(reduceMotion ? 0 : 18);
      engine.scrollTo.distance(-delta, false);
    };
    viewport.addEventListener('wheel', onWheel, { passive: false });

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    resizeObserver?.observe(viewport);
    window.addEventListener('resize', measure);
    const narrowQuery = window.matchMedia('(max-width: 639px)');
    narrowQuery.addEventListener('change', measure);

    measure();
    embla.on('select', update);
    embla.on('scroll', update);
    embla.on('reInit', update);
    embla.on('settle', update);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener('resize', measure);
      narrowQuery.removeEventListener('change', measure);
      viewport.removeEventListener('wheel', onWheel);
      embla.destroy();
      emblaRef.current = null;
    };
  }, [cards]);

  // Track pointer travel only to suppress the click that follows a real drag
  // and to disable card hover feedback while dragging.
  useEffect(() => {
    const move = (event: PointerEvent) => {
      const start = pointerStartRef.current;
      if (!start) return;
      if (!draggedRef.current && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6) {
        draggedRef.current = true;
        setDragging(true);
      }
    };
    const finish = () => {
      if (!pointerStartRef.current) return;
      pointerStartRef.current = null;
      const wasDragging = draggedRef.current;
      draggedRef.current = false;
      if (wasDragging) {
        suppressClickRef.current = true;
        setDragging(false);
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 80);
      }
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
  const chevronClass =
    'icon-btn h-7 w-7 rounded-full border border-border bg-surface text-fg hover:border-border-strong hover:text-fg-bright disabled:pointer-events-none disabled:opacity-40';

  return (
    <section class="flex min-w-0 flex-col gap-2" aria-labelledby={`row-${title}`}>
      <div class="flex items-center gap-2">
        <h2 id={`row-${title}`} class="text-sm font-bold text-fg">
          <span dir="auto">{title}</span>
        </h2>
        {hasPaging && (
          <div class="flex items-center gap-0.5">
            <button
              type="button"
              class={chevronClass}
              aria-label={`${title}: کارت‌های قبلی`}
              title="کارت‌های قبلی"
              disabled={!carousel.canPrev}
              onClick={() => emblaRef.current?.scrollPrev()}
            >
              <ChevronLeft size={15} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              class={chevronClass}
              aria-label={`${title}: کارت‌های بعدی`}
              title="کارت‌های بعدی"
              disabled={!carousel.canNext}
              onClick={() => emblaRef.current?.scrollNext()}
            >
              <ChevronRight size={15} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <div
        ref={viewportRef}
        dir="ltr"
        data-carousel
        data-dragging={dragging ? 'true' : undefined}
        class="facet-viewport touch-pan-y overflow-hidden"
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
              style={`--facet-tone: ${card.tone}`}
              class="facet-card relative flex h-44 w-64 shrink-0 flex-col overflow-hidden rounded-lg border border-border bg-surface p-4"
            >
              <span
                aria-hidden="true"
                class={`facet-card-watermark pointer-events-none absolute -bottom-4 -end-3 ${card.toneTextClass}`}
              >
                {card.icon(96)}
              </span>

              <span class="relative flex items-start justify-between gap-3">
                <span
                  aria-hidden="true"
                  class={`facet-card-icon flex h-11 w-11 items-center justify-center rounded-lg ${card.toneClass}`}
                >
                  {card.icon(26)}
                </span>
                <span class="pt-1 font-mono text-xs text-fg-muted" dir="ltr">
                  {formatNumber(card.count)}
                </span>
              </span>

              <span
                class="relative mt-auto flex min-w-0 flex-col gap-0.5 pe-6 text-start"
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

              <ArrowRight
                size={15}
                strokeWidth={1.75}
                aria-hidden="true"
                class="facet-card-arrow pointer-events-none absolute bottom-4 end-4"
              />
            </a>
          ))}
        </div>
      </div>

      {hasPaging &&
        (carousel.single ? (
          <div
            dir="ltr"
            class="mx-auto flex h-4 w-28 items-center"
            role="progressbar"
            aria-label={`صفحه‌بندی ${title}`}
            aria-valuemin={1}
            aria-valuemax={carousel.snaps}
            aria-valuenow={carousel.selected + 1}
          >
            <span class="relative block h-1 w-full overflow-hidden rounded-full bg-border-strong">
              <span
                class="absolute inset-y-0 start-0 block rounded-full bg-accent transition-transform duration-150"
                style={`width:${100 / carousel.snaps}%;transform:translateX(${
                  carousel.progress * (carousel.snaps - 1) * 100
                }%)`}
              />
            </span>
          </div>
        ) : (
          <div
            class="flex items-center justify-center gap-0.5"
            role="group"
            aria-label={`صفحه‌بندی ${title}`}
          >
            {Array.from({ length: carousel.snaps }, (_, index) => (
              <button
                key={index}
                type="button"
                class="group inline-flex h-5 w-4 items-center justify-center rounded-full"
                aria-label={`${title}: صفحه ${formatNumber(index + 1)}`}
                aria-current={index === carousel.selected ? 'page' : undefined}
                onClick={() => scrollToSnap(index)}
              >
                <span
                  class={`block h-1.5 rounded-full transition-all duration-150 group-hover:bg-fg-bright ${
                    index === carousel.selected ? 'w-4 bg-accent' : 'w-1.5 bg-border-strong'
                  }`}
                />
              </button>
            ))}
          </div>
        ))}
    </section>
  );
}

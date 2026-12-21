import { useEffect, useRef, useState } from 'preact/hooks';
import { BookOpen, ChevronDown, Ellipsis, HeartHandshake, Milestone } from 'lucide-preact';
import GithubMark from '../../icons/GithubMark';
import ThemeToggle from '../../ThemeToggle';

interface Props {
  roadmapHref: string;
  sponsorsHref: string;
  repoHref: string | null;
  contributingHref: string | null;
}

const menuRowClass =
  'flex items-center justify-between gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-fg transition-colors hover:bg-surface-hover';

/**
 * Sidebar footer popover with the agreed Phase 1 links only. Settings and
 * keyboard shortcuts are intentionally absent until Phase 2.
 */
export default function SidebarFooter({
  roadmapHref,
  sponsorsHref,
  repoHref,
  contributingHref,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const onPointerDown = (event: PointerEvent) => {
      if (
        menuRef.current &&
        event.target instanceof Node &&
        !menuRef.current.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Escape') setMenuOpen(false);
    };

    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  return (
    <div ref={menuRef} dir="ltr" class="relative border-t border-border px-3 py-2.5">
      <div
        dir="ltr"
        role="menu"
        aria-label="راهنما و لینک‌ها"
        class={`absolute bottom-full end-3 start-3 z-50 mb-2 flex-col gap-0.5 rounded-lg border border-border-strong bg-surface p-1.5 shadow-panel ${
          menuOpen ? 'flex' : 'hidden'
        }`}
      >
        <a role="menuitem" href={roadmapHref} class={menuRowClass}>
          <span class="flex items-center gap-2">
            <Milestone size={15} strokeWidth={1.75} class="text-fg-muted" aria-hidden="true" />
            <span dir="auto">نقشه راه</span>
          </span>
        </a>
        <a role="menuitem" href={sponsorsHref} class={menuRowClass}>
          <span class="flex items-center gap-2">
            <HeartHandshake
              size={15}
              strokeWidth={1.75}
              class="text-fg-muted"
              aria-hidden="true"
            />
            <span dir="auto">حامیان</span>
          </span>
        </a>
        {repoHref && (
          <a
            role="menuitem"
            href={repoHref}
            target="_blank"
            rel="noopener noreferrer"
            class={menuRowClass}
          >
            <span class="flex items-center gap-2">
              <GithubMark size={15} class="text-fg-muted" />
              <span dir="auto">مخزن GitHub</span>
            </span>
            <span class="font-mono text-xs text-fg-muted" dir="ltr">
              ↗
            </span>
          </a>
        )}
        {contributingHref && (
          <a
            role="menuitem"
            href={contributingHref}
            target="_blank"
            rel="noopener noreferrer"
            class={menuRowClass}
          >
            <span class="flex items-center gap-2">
              <BookOpen size={15} strokeWidth={1.75} class="text-fg-muted" aria-hidden="true" />
              <span dir="auto">راهنمای مشارکت</span>
            </span>
            <span class="font-mono text-xs text-fg-muted" dir="ltr">
              ↗
            </span>
          </a>
        )}

        <div role="separator" class="my-0.5 border-t border-border" />

        <ThemeToggle variant="menu" onAction={() => setMenuOpen(false)} />
      </div>

      <button
        type="button"
        dir="ltr"
        class="flex h-9 w-full items-center justify-between gap-2 rounded-md px-2.5 text-start text-sm text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((value) => !value)}
      >
        <span class="flex items-center gap-2">
          <Ellipsis size={16} strokeWidth={1.75} aria-hidden="true" />
          <span dir="auto">راهنما</span>
        </span>
        <ChevronDown
          size={14}
          strokeWidth={1.75}
          class={`transition-transform ${menuOpen ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
    </div>
  );
}

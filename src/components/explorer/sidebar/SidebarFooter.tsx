import { useEffect, useRef, useState } from 'preact/hooks';
import {
  BookOpen,
  ChevronDown,
  Ellipsis,
  HeartHandshake,
  Milestone,
  SlidersHorizontal,
} from 'lucide-preact';
import GithubMark from '../../icons/GithubMark';
import ThemeToggle from '../../ThemeToggle';
import SidebarCustomizePanel from './SidebarCustomizePanel';
import type { SidebarOptionalItem } from '../../../lib/sidebar-prefs';

interface Props {
  roadmapHref: string;
  sponsorsHref: string;
  repoHref: string | null;
  contributingHref: string | null;
  optionalItems: readonly SidebarOptionalItem[];
  hiddenOptionalItems: readonly string[];
  onSetOptionalVisible: (itemId: string, visible: boolean) => void;
  onResetOptional: () => void;
}

const menuRowClass =
  'flex items-center justify-between gap-2.5 rounded-md px-2.5 py-2 text-sm text-fg transition-colors hover:bg-surface-hover';

type MenuView = 'menu' | 'customize';

/**
 * Sidebar footer popover with the agreed Phase 1 links plus sidebar
 * customization. Settings and keyboard shortcuts are intentionally absent
 * until Phase 2.
 */
export default function SidebarFooter({
  roadmapHref,
  sponsorsHref,
  repoHref,
  contributingHref,
  optionalItems,
  hiddenOptionalItems,
  onSetOptionalVisible,
  onResetOptional,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [view, setView] = useState<MenuView>('menu');
  const menuRef = useRef<HTMLDivElement>(null);

  const closeMenu = () => {
    setMenuOpen(false);
    setView('menu');
  };

  useEffect(() => {
    if (!menuOpen) return;

    const onPointerDown = (event: PointerEvent) => {
      if (
        menuRef.current &&
        event.target instanceof Node &&
        !menuRef.current.contains(event.target)
      ) {
        closeMenu();
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Escape') closeMenu();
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
        role={view === 'menu' ? 'menu' : 'dialog'}
        aria-label={view === 'menu' ? 'راهنما و لینک‌ها' : 'شخصی‌سازی سایدبار'}
        class={`absolute bottom-full end-3 start-3 z-50 mb-2 max-h-80 flex-col gap-0.5 overflow-y-auto rounded-lg border border-border-strong bg-surface p-1.5 shadow-panel ${
          menuOpen ? 'flex' : 'hidden'
        }`}
      >
        {view === 'customize' ? (
          <SidebarCustomizePanel
            items={optionalItems}
            hiddenItems={hiddenOptionalItems}
            onSetVisible={onSetOptionalVisible}
            onReset={onResetOptional}
            onBack={() => setView('menu')}
          />
        ) : (
          <>
            <a role="menuitem" href={roadmapHref} class={menuRowClass}>
              <span class="flex items-center gap-2">
                <Milestone size={20} strokeWidth={1.75} class="text-fg-muted" aria-hidden="true" />
                <span dir="auto">نقشه راه</span>
              </span>
            </a>
            <a role="menuitem" href={sponsorsHref} class={menuRowClass}>
              <span class="flex items-center gap-2">
                <HeartHandshake
                  size={20}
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
                  <GithubMark size={20} class="text-fg-muted" />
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
                  <BookOpen size={20} strokeWidth={1.75} class="text-fg-muted" aria-hidden="true" />
                  <span dir="auto">راهنمای مشارکت</span>
                </span>
                <span class="font-mono text-xs text-fg-muted" dir="ltr">
                  ↗
                </span>
              </a>
            )}

            <div role="separator" class="my-0.5 border-t border-border" />

            <ThemeToggle variant="menu" onAction={closeMenu} />

            <div role="separator" class="my-0.5 border-t border-border" />

            <button
              type="button"
              role="menuitem"
              class={menuRowClass}
              onClick={() => setView('customize')}
            >
              <span class="flex items-center gap-2">
                <SlidersHorizontal
                  size={20}
                  strokeWidth={1.75}
                  class="text-fg-muted"
                  aria-hidden="true"
                />
                <span dir="auto">شخصی‌سازی سایدبار</span>
              </span>
            </button>
          </>
        )}
      </div>

      <button
        type="button"
        dir="ltr"
        class="flex h-10 w-full items-center justify-between gap-2 rounded-md px-2.5 text-start text-sm text-sidebar-fg transition-colors hover:bg-surface-hover"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onClick={() => {
          if (menuOpen) closeMenu();
          else {
            setView('menu');
            setMenuOpen(true);
          }
        }}
      >
        <span class="flex items-center gap-2">
          <Ellipsis size={20} strokeWidth={1.75} aria-hidden="true" />
          <span dir="auto">راهنما</span>
        </span>
        <ChevronDown
          size={20}
          strokeWidth={1.75}
          class={`transition-transform ${menuOpen ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
    </div>
  );
}

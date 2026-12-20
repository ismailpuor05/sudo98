import { useEffect, useRef, useState } from 'preact/hooks';
import {
  BookOpen,
  ChevronDown,
  Ellipsis,
  HeartHandshake,
  LayoutGrid,
  Milestone,
  PanelLeftClose,
  Plus,
  X,
} from 'lucide-preact';
import GithubMark from './icons/GithubMark';
import type { FacetGroupWithCounts, FacetNodeWithCounts } from '../lib/facets';
import { formatNumber } from '../lib/format';
import {
  getShellState,
  onShellChange,
  setShellCollapsed,
  setShellDrawerOpen,
  toggleSidebar,
} from '../lib/shell-client';

interface SidebarProps {
  groups: FacetGroupWithCounts[];
  totalProjects: number;
  homeHref: string;
  roadmapHref: string;
  sponsorsHref: string;
  submitHref: string;
  repoHref: string | null;
  contributingHref: string | null;
}

const menuRowClass =
  'flex items-center justify-between gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-fg transition-colors hover:bg-surface-hover';

function isLatinLabel(text: string): boolean {
  return /^[\x20-\x7E]+$/.test(text);
}

function FacetNode({ node }: { node: FacetNodeWithCounts }) {
  const latin = isLatinLabel(node.label);

  return (
    <div class="flex flex-col gap-0.5">
      {/* Not clickable yet: Step 2b wires these rows to filtering. */}
      <div class="flex items-center justify-between gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-fg-muted">
        <span
          class={`min-w-0 truncate ${latin ? 'font-mono text-xs' : ''}`}
          dir={latin ? 'ltr' : 'auto'}
        >
          {node.label}
        </span>
        <span class="shrink-0 font-mono text-xs text-fg-muted" dir="ltr">
          {formatNumber(node.count)}
        </span>
      </div>

      {node.children.length > 0 && (
        <div class="ms-3 flex flex-col gap-0.5 border-s border-border ps-3">
          {node.children.map((child) => (
            <FacetNode key={child.id} node={child} />
          ))}
        </div>
      )}
    </div>
  );
}

function FacetGroup({ group }: { group: FacetGroupWithCounts }) {
  const [open, setOpen] = useState(true);

  return (
    <section class="flex flex-col gap-1">
      <button
        type="button"
        class="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1 text-xs font-bold text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span>{group.label}</span>
        <ChevronDown
          size={14}
          strokeWidth={1.75}
          class={`shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div class="flex flex-col gap-0.5">
          {group.nodes.map((node) => (
            <FacetNode key={node.id} node={node} />
          ))}
        </div>
      )}
    </section>
  );
}

export default function Sidebar({
  groups,
  totalProjects,
  homeHref,
  roadmapHref,
  sponsorsHref,
  submitHref,
  repoHref,
  contributingHref,
}: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sync = () => {
      const state = getShellState();
      setCollapsed(state.collapsed);
      setDrawerOpen(state.drawerOpen);
    };
    sync();
    const unsubscribe = onShellChange(sync);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'KeyB' && event.ctrlKey && !event.altKey && !event.shiftKey) {
        event.preventDefault();
        toggleSidebar();
        return;
      }
      if (event.code === 'Escape') {
        if (getShellState().drawerOpen) setShellDrawerOpen(false);
        setMenuOpen(false);
      }
    };

    const onResize = () => {
      if (window.matchMedia('(min-width: 768px)').matches && getShellState().drawerOpen) {
        setShellDrawerOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);

    return () => {
      unsubscribe();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, []);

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

    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [menuOpen]);

  const closeSidebar = () => {
    if (window.matchMedia('(min-width: 768px)').matches) {
      setShellCollapsed(true);
    } else {
      setShellDrawerOpen(false);
    }
  };

  const asideClass = [
    'w-64 shrink-0 flex-col border-border bg-sidebar text-fg',
    drawerOpen ? 'fixed inset-y-0 end-0 z-40 flex border-s' : 'hidden',
    collapsed ? '' : 'md:sticky md:top-0 md:flex md:h-screen md:self-start md:border-s',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      {drawerOpen && (
        <div
          class="fixed inset-0 z-30 bg-fg/40 md:hidden"
          aria-hidden="true"
          onClick={() => setShellDrawerOpen(false)}
        />
      )}

      <aside id="app-sidebar" dir="rtl" class={asideClass} aria-label="فیلترها و دسترسی‌ها">
        <div dir="ltr" class="flex items-center justify-between gap-2 px-3 pb-2 pt-3">
          <a
            href={homeHref}
            dir="ltr"
            class="inline-flex items-center gap-2 font-mono text-base font-bold text-fg"
          >
            <span class="inline-flex items-center justify-center rounded-md bg-accent px-1.5 py-0.5 font-mono text-xs font-bold text-on-accent">
              $_
            </span>
            <span>sudo98</span>
          </a>
          <button
            type="button"
            class="icon-btn"
            onClick={closeSidebar}
            title="بستن سایدبار (Ctrl+B)"
            aria-label="بستن سایدبار (Ctrl+B)"
          >
            <PanelLeftClose size={17} strokeWidth={1.75} class="hidden md:block" aria-hidden="true" />
            <X size={17} strokeWidth={1.75} class="md:hidden" aria-hidden="true" />
          </button>
        </div>

        <div class="flex flex-1 flex-col gap-3.5 overflow-y-auto px-3 pb-4 pt-1">
          <div class="flex items-center justify-between gap-2 rounded-md bg-accent-soft px-2.5 py-2 text-sm font-bold text-fg">
            <span class="flex items-center gap-2">
              <LayoutGrid size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>همه پروژه‌ها</span>
            </span>
            <span class="font-mono text-xs text-fg-muted" dir="ltr">
              {formatNumber(totalProjects)}
            </span>
          </div>

          <nav aria-label="فیلترها" class="flex flex-col gap-3.5">
            {groups.map((group) => (
              <FacetGroup key={group.id} group={group} />
            ))}
          </nav>
        </div>

        <div
          ref={menuRef}
          class="relative flex items-center gap-1.5 border-t border-border px-3 py-2.5"
        >
          <div
            role="menu"
            aria-label="راهنما و لینک‌ها"
            class={`absolute bottom-full end-3 start-3 z-50 mb-2 flex-col gap-0.5 rounded-lg border border-border-strong bg-surface p-1.5 shadow-panel ${
              menuOpen ? 'flex' : 'hidden'
            }`}
          >
              <a role="menuitem" href={roadmapHref} class={menuRowClass}>
                <span class="flex items-center gap-2">
                  <Milestone size={15} strokeWidth={1.75} class="text-fg-muted" aria-hidden="true" />
                  <span>نقشه راه</span>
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
                  <span>حامیان</span>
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
                    <span>مخزن GitHub</span>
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
                    <BookOpen
                      size={15}
                      strokeWidth={1.75}
                      class="text-fg-muted"
                      aria-hidden="true"
                    />
                    <span>راهنمای مشارکت</span>
                  </span>
                  <span class="font-mono text-xs text-fg-muted" dir="ltr">
                    ↗
                  </span>
                </a>
              )}
          </div>

          <button
            type="button"
            class="flex h-9 flex-1 items-center justify-between gap-2 rounded-md px-2 text-sm text-fg transition-colors hover:bg-surface-hover"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((value) => !value)}
          >
            <span class="flex items-center gap-2">
              <Ellipsis size={16} strokeWidth={1.75} class="text-fg-muted" aria-hidden="true" />
              <span>راهنما</span>
            </span>
            <ChevronDown
              size={14}
              strokeWidth={1.75}
              class={`text-fg-muted transition-transform ${menuOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>

          <a href={submitHref} class="btn-accent h-9 shrink-0 px-3">
            <Plus size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>ثبت</span>
          </a>
        </div>
      </aside>
    </>
  );
}

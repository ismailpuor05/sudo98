// Tiny DOM-event bridge shared by the sidebar and top-bar islands.
// State lives on #app-shell data attributes so separately hydrated islands stay
// in sync without a client-side state library.

export interface ShellState {
  collapsed: boolean;
  drawerOpen: boolean;
}

const CHANGE_EVENT = 'sudo98:shell-change';

function shellElement(): HTMLElement | null {
  return document.getElementById('app-shell');
}

export function getShellState(): ShellState {
  const el = shellElement();
  return {
    collapsed: el?.dataset.sidebarCollapsed === 'true',
    drawerOpen: el?.dataset.drawerOpen === 'true',
  };
}

function emitChange(): void {
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

export function setShellCollapsed(value: boolean): void {
  const el = shellElement();
  if (!el) return;
  el.dataset.sidebarCollapsed = String(value);
  if (value) el.dataset.drawerOpen = 'false';
  emitChange();
}

export function setShellDrawerOpen(value: boolean): void {
  const el = shellElement();
  if (!el) return;
  el.dataset.drawerOpen = String(value);
  emitChange();
}

/** Desktop toggles collapsed state; mobile toggles the drawer. */
export function toggleSidebar(): void {
  const state = getShellState();
  if (window.matchMedia('(min-width: 768px)').matches) {
    setShellCollapsed(!state.collapsed);
  } else {
    setShellDrawerOpen(!state.drawerOpen);
  }
}

export function onShellChange(listener: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, listener);
  return () => window.removeEventListener(CHANGE_EVENT, listener);
}

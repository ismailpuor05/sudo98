import { useEffect, useState } from 'preact/hooks';
import { Menu, PanelLeftOpen } from 'lucide-preact';
import { getShellState, onShellChange, toggleSidebar } from '../lib/shell-client';

// Button that sits in the top bar. On mobile it opens the drawer; on desktop it
// only appears when the sidebar is collapsed, on the same edge as the sidebar.
export default function SidebarOpenButton() {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const sync = () => setCollapsed(getShellState().collapsed);
    sync();
    return onShellChange(sync);
  }, []);

  return (
    <button
      type="button"
      class={`icon-btn ${collapsed ? 'inline-flex' : 'inline-flex md:hidden'}`}
      onClick={toggleSidebar}
      title="باز کردن سایدبار (Ctrl+B)"
      aria-label="باز کردن سایدبار (Ctrl+B)"
    >
      <Menu size={17} strokeWidth={1.75} class="md:hidden" aria-hidden="true" />
      <PanelLeftOpen size={17} strokeWidth={1.75} class="hidden md:block" aria-hidden="true" />
    </button>
  );
}

import { useEffect, useState } from 'preact/hooks';
import { Moon, Sun } from 'lucide-preact';

// Keep in sync with the inline head script in src/layouts/BaseLayout.astro.
const STORAGE_KEY = 'sudo98-theme';

function applyTheme(isDark: boolean): void {
  document.documentElement.classList.toggle('dark', isDark);
  document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
}

interface Props {
  /** `icon` is the compact standalone button; `menu` is a footer menu row. */
  variant?: 'icon' | 'menu';
  onAction?: () => void;
}

export default function ThemeToggle({ variant = 'icon', onAction }: Props) {
  const [isDark, setIsDark] = useState(false);

  const toggleTheme = () => {
    const next = !document.documentElement.classList.contains('dark');
    applyTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? 'dark' : 'light');
    } catch {
      /* storage may be unavailable; the theme still applies for this page */
    }
    setIsDark(next);
  };

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'KeyL' && event.ctrlKey && event.shiftKey) {
        event.preventDefault();
        toggleTheme();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const label = isDark
    ? 'تغییر به تم روشن (Ctrl+Shift+L)'
    : 'تغییر به تم تیره (Ctrl+Shift+L)';

  if (variant === 'menu') {
    return (
      <button
        type="button"
        role="menuitem"
        class="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-start text-sm text-sidebar-fg transition-colors hover:bg-surface-hover"
        onClick={() => {
          toggleTheme();
          onAction?.();
        }}
        title={label}
        aria-label={label}
        aria-pressed={isDark}
      >
        {isDark ? (
          <Sun size={20} strokeWidth={1.75} class="shrink-0 text-sidebar-fg" aria-hidden="true" />
        ) : (
          <Moon size={20} strokeWidth={1.75} class="shrink-0 text-sidebar-fg" aria-hidden="true" />
        )}
        <span dir="auto">{isDark ? 'تم روشن' : 'تم تیره'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      class="icon-btn"
      onClick={toggleTheme}
      title={label}
      aria-label={label}
      aria-pressed={isDark}
    >
      {isDark ? (
        <Sun size={16} strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <Moon size={16} strokeWidth={1.75} aria-hidden="true" />
      )}
    </button>
  );
}

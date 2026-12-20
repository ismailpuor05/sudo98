import { useEffect, useState } from 'preact/hooks';
import { Moon, Sun } from 'lucide-preact';

// Keep in sync with the inline head script in src/layouts/BaseLayout.astro.
const STORAGE_KEY = 'sudo98-theme';

function applyTheme(isDark: boolean): void {
  document.documentElement.classList.toggle('dark', isDark);
  document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
}

export default function ThemeToggle() {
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

import { useEffect, useRef, useState } from 'preact/hooks';
import { Check, Link2 } from 'lucide-preact';

/** Lightweight share action: copies the current page URL to the clipboard. */
export default function CopyLinkButton() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard may be blocked; leave the icon unchanged */
    }
  };

  const label = copied ? 'لینک کپی شد' : 'کپی لینک این صفحه';

  return (
    <button
      type="button"
      class="icon-btn"
      onClick={copy}
      title={label}
      aria-label={label}
    >
      {copied ? (
        <Check size={16} strokeWidth={1.75} class="text-success" aria-hidden="true" />
      ) : (
        <Link2 size={16} strokeWidth={1.75} aria-hidden="true" />
      )}
      <span class="sr-only" role="status" aria-live="polite">
        {copied ? 'لینک کپی شد' : ''}
      </span>
    </button>
  );
}

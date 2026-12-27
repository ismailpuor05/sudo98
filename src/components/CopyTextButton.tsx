import { useEffect, useRef, useState } from 'preact/hooks';
import { Check, Copy } from 'lucide-preact';

interface Props {
  text: string;
  label: string;
  variant?: 'outline' | 'accent';
  prominent?: boolean;
  disabled?: boolean;
}

/** Quiet or primary button that copies arbitrary text (prompt, YAML). */
export default function CopyTextButton({
  text,
  label,
  variant = 'outline',
  prominent = false,
  disabled = false,
}: Props) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  const copy = async () => {
    if (disabled) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard may be blocked; leave the label unchanged */
    }
  };

  const currentLabel = copied ? 'کپی شد' : label;
  const className = [
    variant === 'accent' ? 'btn-accent' : 'btn-outline',
    prominent ? 'min-h-11 w-full px-5 py-2.5 text-base sm:w-auto' : '',
    'disabled:cursor-not-allowed disabled:opacity-50',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type="button"
      class={className}
      onClick={copy}
      disabled={disabled}
      title={currentLabel}
      aria-label={currentLabel}
    >
      {copied ? (
        <Check size={14} strokeWidth={1.75} class="text-success" aria-hidden="true" />
      ) : (
        <Copy size={14} strokeWidth={1.75} aria-hidden="true" />
      )}
      <span dir="auto">{currentLabel}</span>
    </button>
  );
}

import { useEffect, useRef, useState } from 'preact/hooks';
import { Check, Copy } from 'lucide-preact';

interface Props {
  text: string;
  label: string;
}

/** Quiet outline button that copies arbitrary text (draft, YAML template). */
export default function CopyTextButton({ text, label }: Props) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  const copy = async () => {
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

  return (
    <button
      type="button"
      class="btn-outline"
      onClick={copy}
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

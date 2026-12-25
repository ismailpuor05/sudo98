import { useEffect, useRef, useState } from 'preact/hooks';
import { Check, Copy } from 'lucide-preact';
import { copyText } from '../lib/clipboard';

interface Props {
  command: string;
  manager: string;
}

export default function CopyCommandButton({ command, manager }: Props) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  const copy = async () => {
    if (!(await copyText(command))) return;
    setCopied(true);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1600);
  };

  const label = copied ? 'کپی شد' : `کپی دستور نصب (${manager})`;

  return (
    <button
      type="button"
      class="icon-btn"
      onClick={copy}
      title={label}
      aria-label={label}
    >
      {copied ? (
        <Check size={15} strokeWidth={1.75} class="text-success" aria-hidden="true" />
      ) : (
        <Copy size={15} strokeWidth={1.75} aria-hidden="true" />
      )}
    </button>
  );
}

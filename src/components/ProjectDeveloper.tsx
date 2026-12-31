import { User } from 'lucide-preact';

interface Props {
  developer: string | null;
  href: string | null;
  /** Inert preview used by the /submit builder (no links or navigation). */
  preview?: boolean;
}

/**
 * Quiet developer line shared by catalog cards and list rows. The link filters
 * the catalog by the derived developer facet and sits above card/row overlays.
 */
export default function ProjectDeveloper({ developer, href, preview = false }: Props) {
  const name = developer?.trim();
  if (!name) return null;

  const className =
    'relative z-10 min-w-0 truncate font-mono text-xs text-fg-muted transition-colors hover:text-fg hover:underline';

  return (
    <span class="inline-flex min-w-0 items-center gap-1 text-xs text-fg-muted" title="توسعه‌دهنده">
      <User size={12} strokeWidth={1.75} class="shrink-0" aria-hidden="true" />
      {preview || !href ? (
        <span dir="ltr" class="min-w-0 truncate font-mono text-xs text-fg-muted">
          {name}
        </span>
      ) : (
        <a href={href} dir="ltr" title={`پروژه‌های ${name}`} class={className}>
          {name}
        </a>
      )}
    </span>
  );
}

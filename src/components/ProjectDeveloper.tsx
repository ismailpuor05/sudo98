interface Props {
  developer: string | null;
  href: string | null;
  /** Inert preview used by the /submit builder (no links or navigation). */
  preview?: boolean;
}

/**
 * Quiet developer name shown beside the project title on catalog cards and
 * list rows. The link filters the catalog by the derived developer facet and
 * sits above card/row overlays.
 */
export default function ProjectDeveloper({ developer, href, preview = false }: Props) {
  const name = developer?.trim();
  if (!name) return null;

  return (
    <span class="inline-flex min-w-0 max-w-full items-center text-xs text-fg-muted">
      {preview || !href ? (
        <span dir="ltr" title={name} class="min-w-0 truncate font-mono text-xs text-fg-muted">
          {name}
        </span>
      ) : (
        <a
          href={href}
          dir="ltr"
          title={`پروژه‌های ${name}`}
          class="relative z-10 min-w-0 max-w-full truncate font-mono text-xs text-fg-muted transition-colors hover:text-fg hover:underline"
        >
          {name}
        </a>
      )}
    </span>
  );
}

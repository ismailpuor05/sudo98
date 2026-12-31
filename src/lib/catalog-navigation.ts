// Shared rules for in-place catalog filter navigation on the home page.
// Kept dependency-free so plain Node tests can exercise plain primary clicks,
// modified/new-tab clicks and same-catalog href detection.

export interface CatalogClickModifiers {
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  defaultPrevented: boolean;
}

export interface CatalogLinkAttributes {
  target: string;
  hasDownload: boolean;
}

function normalizePath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '');
  return trimmed || '/';
}

/** Only an unmodified primary click is handled in place; new-tab clicks pass through. */
export function isPlainPrimaryClick(event: CatalogClickModifiers): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

/**
 * Resolve an anchor href to the home catalog pathname. Returns null for other
 * pages, external origins, downloads, new-tab targets and hash-only links so
 * the browser keeps its native behavior.
 */
export function catalogDestinationUrl(
  href: string,
  currentHref: string,
  catalogHref: string,
  attributes: CatalogLinkAttributes,
): URL | null {
  if (attributes.hasDownload) return null;
  const target = attributes.target.trim().toLowerCase();
  if (target && target !== '_self') return null;

  let url: URL;
  let current: URL;
  let catalog: URL;
  try {
    current = new URL(currentHref);
    url = new URL(href, current);
    catalog = new URL(catalogHref, current);
  } catch {
    return null;
  }

  if (url.origin !== current.origin) return null;
  if (url.hash) return null;
  if (normalizePath(url.pathname) !== normalizePath(catalog.pathname)) return null;
  return url;
}

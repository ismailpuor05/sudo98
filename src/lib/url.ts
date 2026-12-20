/**
 * Join an internal path to Astro's configured base URL, keeping a single
 * slash between them. Every internal link must go through this helper.
 */
export function withBase(path = ''): string {
  const configured = import.meta.env.BASE_URL || '/';
  const base = configured.endsWith('/') ? configured : `${configured}/`;
  return `${base}${path.replace(/^\/+/, '')}`;
}

// Shared link metadata and validation for optional project links.

import type { LinkType, ProjectLink } from './types.ts';

/** Persian accessible labels and tooltips for icon-only link buttons. */
export const projectLinkLabels: Record<LinkType, string> = {
  website: 'وب‌سایت پروژه',
  docs: 'مستندات پروژه',
  telegram: 'تلگرام پروژه',
  donate: 'حمایت مالی از پروژه',
};

/** True for the public Telegram hosts we accept for `type: telegram`. */
export function isTelegramUrl(input: string): boolean {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return false;
  }

  // Telegram links are restricted to the canonical public t.me host.
  const host = url.hostname.toLowerCase();

  return (
    url.protocol === 'https:' &&
    host === 't.me' &&
    !url.username &&
    !url.password &&
    !url.port &&
    url.pathname.replace(/\/+$/, '').length > 1
  );
}

/** First link of a given type, used by compact cards for the website icon. */
export function findProjectLink(
  links: readonly ProjectLink[],
  type: LinkType,
): ProjectLink | undefined {
  return links.find((link) => link.type === type);
}

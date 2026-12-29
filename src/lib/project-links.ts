// Shared link metadata and validation for optional project links.

import {
  storeLinkTypeValues,
  type LinkType,
  type ProjectLink,
  type StoreLinkType,
} from './types.ts';

/** Persian accessible labels and tooltips for link buttons and selects. */
export const projectLinkLabels: Record<LinkType, string> = {
  website: 'وب‌سایت پروژه',
  docs: 'مستندات پروژه',
  telegram: 'تلگرام پروژه',
  donate: 'حمایت مالی از پروژه',
  google_play: 'گوگل‌پلی',
  fdroid: 'اف‌دروید',
  flathub: 'فلات‌هاب',
  microsoft_store: 'مایکروسافت استور',
  firefox_addon: 'افزونهٔ فایرفاکس',
  chrome_extension: 'افزونهٔ کروم',
  cafebazaar: 'کافه‌بازار',
  myket: 'مایکت',
};

/** Accepted canonical URL shapes shown in builder errors. */
export const storeLinkUrlHints: Record<StoreLinkType, string> = {
  google_play: 'https://play.google.com/store/apps/details?id=...',
  fdroid: 'https://f-droid.org/packages/...',
  flathub: 'https://flathub.org/apps/...',
  microsoft_store: 'https://apps.microsoft.com/detail/...',
  firefox_addon: 'https://addons.mozilla.org/firefox/addon/...',
  chrome_extension: 'https://chromewebstore.google.com/detail/...',
  cafebazaar: 'https://cafebazaar.ir/app/...',
  myket: 'https://myket.ir/app/...',
};

/** True for any official store/add-on link type. */
export function isStoreLinkType(value: string): value is StoreLinkType {
  return (storeLinkTypeValues as readonly string[]).includes(value);
}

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

function parseHttpsUrl(input: string): URL | null {
  try {
    const url = new URL(input.trim());
    if (url.protocol !== 'https:') return null;
    if (url.username || url.password || url.port) return null;
    return url;
  } catch {
    return null;
  }
}

function isHost(url: URL, ...hosts: string[]): boolean {
  return hosts.includes(url.hostname.toLowerCase());
}

const storeUrlValidators: Record<StoreLinkType, (url: URL) => boolean> = {
  google_play: (url) =>
    isHost(url, 'play.google.com') &&
    /^\/store\/apps\/details\/?$/i.test(url.pathname) &&
    Boolean(url.searchParams.get('id')?.trim()),
  fdroid: (url) =>
    isHost(url, 'f-droid.org', 'www.f-droid.org') &&
    /^(?:\/[a-z]{2}(?:-[a-z]{2})?)?\/packages\/[^/]+\/?$/i.test(url.pathname),
  flathub: (url) =>
    isHost(url, 'flathub.org', 'www.flathub.org') &&
    /^\/apps\/(?:details\/)?[^/]+\/?$/i.test(url.pathname),
  microsoft_store: (url) => {
    if (isHost(url, 'apps.microsoft.com')) {
      return /^(?:\/[a-z]{2}(?:-[a-z]{2})?)?\/(?:store\/)?detail\/[^/]+\/?$/i.test(
        url.pathname,
      );
    }
    if (isHost(url, 'microsoft.com', 'www.microsoft.com')) {
      return /^(?:\/[a-z]{2}(?:-[a-z]{2})?)?\/store\/(?:apps|detail|productId)\/[^/]+(?:\/[^/]+)?\/?$/i.test(
        url.pathname,
      );
    }
    return false;
  },
  firefox_addon: (url) =>
    isHost(url, 'addons.mozilla.org', 'www.addons.mozilla.org') &&
    /^(?:\/[a-z]{2}(?:-[a-z]{2})?)?\/firefox\/addon\/[^/]+\/?$/i.test(
      url.pathname,
    ),
  chrome_extension: (url) => {
    if (isHost(url, 'chromewebstore.google.com')) {
      return /^\/detail\/[^/]+(?:\/[^/]+)?\/?$/i.test(url.pathname);
    }
    if (isHost(url, 'chrome.google.com')) {
      return /^\/webstore\/detail\/[^/]+(?:\/[^/]+)?\/?$/i.test(url.pathname);
    }
    return false;
  },
  cafebazaar: (url) =>
    isHost(url, 'cafebazaar.ir', 'www.cafebazaar.ir') &&
    /^\/app\/[^/]+\/?$/i.test(url.pathname),
  myket: (url) =>
    isHost(url, 'myket.ir', 'www.myket.ir') &&
    /^\/app\/[^/]+\/?$/i.test(url.pathname),
};

/** Store links must use https on the official store domain and path. */
export function isValidStoreUrl(type: StoreLinkType, input: string): boolean {
  const url = parseHttpsUrl(input);
  if (!url) return false;
  return storeUrlValidators[type](url);
}

/** First link of a given type, used by compact cards for the website icon. */
export function findProjectLink(
  links: readonly ProjectLink[],
  type: LinkType,
): ProjectLink | undefined {
  return links.find((link) => link.type === type);
}

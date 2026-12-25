// Pure helpers for install tabs: OS labels, visitor OS detection and initial
// tab selection. Kept free of DOM/Astro imports so Node tests can load them.

import { installOsValues, type Install, type InstallOs } from './types.ts';

export const installOsLabels: Record<InstallOs, string> = {
  windows: 'Windows',
  macos: 'macOS',
  linux: 'Linux',
};

/** Stable display order (Windows, macOS, Linux) regardless of YAML order. */
export function formatInstallOs(os: readonly InstallOs[]): string {
  const selected = new Set(os);
  return installOsValues
    .filter((value) => selected.has(value))
    .map((value) => installOsLabels[value])
    .join(' · ');
}

export interface NavigatorLike {
  userAgentData?: { platform?: string };
  platform?: string;
  userAgent?: string;
}

/** Best-effort visitor OS detection for preselecting an install tab. */
export function detectVisitorOs(nav: NavigatorLike): InstallOs | null {
  const source = [
    nav.userAgentData?.platform ?? '',
    nav.platform ?? '',
    nav.userAgent ?? '',
  ]
    .join(' ')
    .toLowerCase();

  if (!source.trim()) return null;
  if (source.includes('win')) return 'windows';
  if (source.includes('mac') || source.includes('iphone') || source.includes('ipad')) {
    return 'macos';
  }
  if (source.includes('linux') || source.includes('x11')) return 'linux';
  return null;
}

/**
 * First install tab whose OS list includes the visitor OS; falls back to the
 * first (primary) tab when the OS is unknown or unsupported.
 */
export function pickInstallIndexForOs(
  installs: readonly Pick<Install, 'os'>[],
  os: InstallOs | null,
): number {
  if (!os || installs.length === 0) return 0;
  const index = installs.findIndex((install) => install.os.includes(os));
  return index >= 0 ? index : 0;
}

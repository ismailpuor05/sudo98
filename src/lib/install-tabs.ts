// Pure install-tab grouping. Commands with the same explicit `tab` key share
// one tab (each keeps its own label, comment and copy button); every other
// install is its own tab, preserving authored order and primary-first ordering.
// Tabs stay method-only unless the same manager appears in separate tabs, in
// which case the OS label disambiguates them (e.g. "script Linux / Windows").

import { formatInstallOs } from './install-os.ts';
import { installOsValues, type Install, type InstallOs } from './types.ts';

export interface InstallTab {
  key: string;
  manager: string;
  label: string;
  os: InstallOs[];
  installs: Install[];
}

interface PendingTab {
  key: string;
  manager: string;
  methodLabel: string;
  os: InstallOs[];
  installs: Install[];
}

export function groupInstallTabs(
  installs: readonly Install[],
  managerLabels: Record<string, string>,
): InstallTab[] {
  const pending: PendingTab[] = [];
  const byKey = new Map<string, PendingTab>();

  for (const [index, install] of installs.entries()) {
    const methodLabel = managerLabels[install.manager] ?? install.manager;
    const key = install.tab ? `tab:${install.tab}` : `install:${index}`;
    const existing = byKey.get(key);

    if (existing) {
      existing.installs.push(install);
      const selected = new Set([...existing.os, ...install.os]);
      existing.os = installOsValues.filter((os) => selected.has(os));
      continue;
    }

    const tab: PendingTab = {
      key,
      manager: install.manager,
      methodLabel,
      os: installOsValues.filter((os) => install.os.includes(os)),
      installs: [install],
    };
    byKey.set(key, tab);
    pending.push(tab);
  }

  const tabsPerManager = new Map<string, number>();
  for (const tab of pending) {
    tabsPerManager.set(tab.manager, (tabsPerManager.get(tab.manager) ?? 0) + 1);
  }

  return pending.map((tab) => {
    const duplicateManager = (tabsPerManager.get(tab.manager) ?? 0) > 1;
    return {
      key: tab.key,
      manager: tab.manager,
      label: duplicateManager
        ? `${tab.methodLabel} ${formatInstallOs(tab.os)}`
        : tab.methodLabel,
      os: tab.os,
      installs: tab.installs,
    };
  });
}

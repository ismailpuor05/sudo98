import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { ExternalLink, TriangleAlert } from 'lucide-preact';
import CopyCommandButton from './CopyCommandButton';
import { detectVisitorOs, pickInstallIndexForOs } from '../lib/install-os';
import { groupInstallTabs } from '../lib/install-tabs';
import type { Install } from '../lib/types';

interface Props {
  /** Installs already ordered with the primary method first. */
  installs: Install[];
  managerLabels: Record<string, string>;
}

/** Windows-only commands read better with a PowerShell-style prompt. */
function promptFor(install: Install): string {
  return install.os.length === 1 && install.os[0] === 'windows' ? '>' : '$';
}

/**
 * Verified install commands in one terminal window. Method-only tabs live in
 * the top bar (with an OS suffix only when the same method has separate tabs);
 * each command keeps its own copy button so alternatives are never copied
 * together. SSR renders the primary tab first; after hydration the visitor's
 * OS picks the first matching tab.
 */
export default function InstallTabs({ installs, managerLabels }: Props) {
  const [active, setActive] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tabs = useMemo(
    () => groupInstallTabs(installs, managerLabels),
    [installs, managerLabels],
  );

  useEffect(() => {
    const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
    const os = detectVisitorOs({
      userAgentData: nav.userAgentData,
      platform: nav.platform,
      userAgent: nav.userAgent,
    });
    const next = pickInstallIndexForOs(tabs, os);
    if (next !== 0) setActive(next);
  }, [tabs]);

  if (tabs.length === 0) return null;

  const activeIndex = Math.min(active, tabs.length - 1);
  const tab = tabs[activeIndex];

  const onTabKeyDown = (event: KeyboardEvent, index: number) => {
    let next = index;

    if (event.code === 'ArrowRight') {
      next = (index + 1) % tabs.length;
    } else if (event.code === 'ArrowLeft') {
      next = (index - 1 + tabs.length) % tabs.length;
    } else if (event.code === 'Home') {
      next = 0;
    } else if (event.code === 'End') {
      next = tabs.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <div
      dir="ltr"
      class="overflow-hidden rounded-lg border border-border bg-terminal shadow-card"
    >
      <div class="flex items-center gap-2 border-b border-border bg-terminal-chrome px-3 py-2">
        <span class="flex shrink-0 items-center gap-1.5" aria-hidden="true">
          <span class="h-2.5 w-2.5 rounded-full bg-terminal-dot-1" />
          <span class="h-2.5 w-2.5 rounded-full bg-terminal-dot-2" />
          <span class="h-2.5 w-2.5 rounded-full bg-terminal-dot-3" />
        </span>
        <div
          role="tablist"
          aria-label="روش‌های نصب"
          class="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto"
        >
          {tabs.map((item, index) => {
            const selected = index === activeIndex;
            return (
              <button
                key={item.key}
                ref={(element) => {
                  tabRefs.current[index] = element;
                }}
                type="button"
                role="tab"
                id={`install-tab-${index}`}
                aria-selected={selected}
                aria-controls="install-panel"
                tabIndex={selected ? 0 : -1}
                class={`inline-flex shrink-0 items-center rounded-md border px-2.5 py-1 text-xs font-bold transition-colors ${
                  selected
                    ? 'border-border bg-terminal text-terminal-tab'
                    : 'border-transparent text-terminal-muted hover:bg-surface-hover hover:text-terminal-fg'
                }`}
                onClick={() => setActive(index)}
                onKeyDown={(event) => onTabKeyDown(event, index)}
              >
                <span dir="auto">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        role="tabpanel"
        id="install-panel"
        aria-labelledby={`install-tab-${activeIndex}`}
        tabIndex={0}
        class="flex flex-col divide-y divide-border"
      >
        {tab.installs.map((install, index) => {
          const copyLabel = install.label
            ? `${tab.label} — ${install.label}`
            : tab.label;
          return (
            <div
              key={`${install.manager}-${index}`}
              class="flex flex-col gap-2 px-3 py-2.5"
            >
              {install.label && (
                <span
                  class="flex items-start gap-1.5 font-mono text-xs text-terminal-muted"
                  dir="ltr"
                >
                  <span aria-hidden="true" class="select-none">
                    #
                  </span>
                  <span dir="auto">{install.label}</span>
                </span>
              )}

              <div class="flex items-start gap-2 font-mono text-xs">
                <span aria-hidden="true" class="select-none text-terminal-prompt">
                  {promptFor(install)}
                </span>
                <code
                  class="min-w-0 flex-1 overflow-x-auto whitespace-pre text-terminal-fg"
                  dir="ltr"
                  title={install.command}
                >
                  {install.command}
                </code>
                <CopyCommandButton command={install.command} manager={copyLabel} />
              </div>

              {install.manager === 'script' && install.script_url && (
                <div
                  role="note"
                  class="flex flex-col gap-1.5 rounded-md border border-border bg-warning-bg px-3 py-2 text-xs text-warning"
                >
                  <span class="flex items-start gap-2">
                    <TriangleAlert
                      size={15}
                      strokeWidth={1.75}
                      class="mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span dir="auto">
                      هشدار: این دستور یک اسکریپت راه دور را دانلود و اجرا می‌کند. پیش از
                      اجرا، اسکریپت را بررسی کنید.
                    </span>
                  </span>
                  <a
                    href={install.script_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-flex w-fit items-center gap-1 font-bold underline underline-offset-2 transition-colors hover:text-link-hover"
                  >
                    <ExternalLink size={13} strokeWidth={1.75} aria-hidden="true" />
                    <span>مشاهدهٔ اسکریپت</span>
                  </a>
                </div>
              )}

              {install.guide_url && install.guide_label && (
                <a
                  href={install.guide_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex w-fit items-center gap-1.5 text-xs text-fg-muted transition-colors hover:text-link-hover"
                >
                  <ExternalLink size={13} strokeWidth={1.75} aria-hidden="true" />
                  <span dir="auto">{install.guide_label}</span>
                </a>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

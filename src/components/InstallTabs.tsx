import { useEffect, useRef, useState } from 'preact/hooks';
import { ExternalLink, TriangleAlert } from 'lucide-preact';
import CopyCommandButton from './CopyCommandButton';
import {
  detectVisitorOs,
  formatInstallOs,
  pickInstallIndexForOs,
} from '../lib/install-os';
import type { Install } from '../lib/types';

interface Props {
  /** Installs already ordered with the primary method first. */
  installs: Install[];
  managerLabels: Record<string, string>;
}

/**
 * Verified install commands as accessible tabs. SSR renders the primary tab
 * first; after hydration the visitor's OS picks the first matching tab.
 */
export default function InstallTabs({ installs, managerLabels }: Props) {
  const [active, setActive] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
    const os = detectVisitorOs({
      userAgentData: nav.userAgentData,
      platform: nav.platform,
      userAgent: nav.userAgent,
    });
    const next = pickInstallIndexForOs(installs, os);
    if (next !== 0) setActive(next);
  }, [installs]);

  if (installs.length === 0) return null;

  const activeIndex = Math.min(active, installs.length - 1);
  const install = installs[activeIndex];
  const label = install.label ?? managerLabels[install.manager] ?? install.manager;
  const osLabel = formatInstallOs(install.os);

  const onTabKeyDown = (event: KeyboardEvent, index: number) => {
    let next = index;

    if (event.code === 'ArrowRight') {
      next = (index + 1) % installs.length;
    } else if (event.code === 'ArrowLeft') {
      next = (index - 1 + installs.length) % installs.length;
    } else if (event.code === 'Home') {
      next = 0;
    } else if (event.code === 'End') {
      next = installs.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <div class="flex flex-col gap-3">
      <div role="tablist" aria-label="روش‌های نصب" class="flex flex-wrap gap-1.5">
        {installs.map((item, index) => {
          const selected = index === activeIndex;
          const itemLabel = item.label ?? managerLabels[item.manager] ?? item.manager;
          return (
            <button
              key={`${item.manager}-${index}`}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`install-tab-${index}`}
              aria-selected={selected}
              aria-controls={`install-panel-${index}`}
              tabIndex={selected ? 0 : -1}
              class={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm transition-colors ${
                selected
                  ? 'border-border-strong bg-surface text-fg'
                  : 'border-border bg-canvas text-fg-muted hover:bg-surface-hover hover:text-fg'
              }`}
              onClick={() => setActive(index)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
            >
              <span dir="auto">{itemLabel}</span>
              <span class="font-mono text-xs text-fg-muted" dir="ltr">
                {formatInstallOs(item.os)}
              </span>
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`install-panel-${activeIndex}`}
        aria-labelledby={`install-tab-${activeIndex}`}
        tabIndex={0}
        class="flex flex-col gap-2.5"
      >
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-xs text-fg-muted" dir="auto">
            {label}
          </span>
          <span class="font-mono text-xs text-fg-muted" dir="ltr">
            {osLabel}
          </span>
          {install.primary && (
            <span class="badge border border-border bg-surface-2 text-fg-muted" dir="auto">
              روش پیشنهادی
            </span>
          )}
        </div>

        <div class="code-block">
          <code
            class="min-w-0 overflow-x-auto whitespace-pre text-fg"
            dir="ltr"
            title={install.command}
          >
            {install.command}
          </code>
          <CopyCommandButton command={install.command} manager={label} />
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
                هشدار: این دستور یک اسکریپت راه دور را دانلود و اجرا می‌کند. پیش از اجرا،
                اسکریپت را بررسی کنید.
              </span>
            </span>
            <a
              href={install.script_url}
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex w-fit items-center gap-1 font-bold underline underline-offset-2"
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
            class="inline-flex w-fit items-center gap-1.5 text-xs text-fg-muted transition-colors hover:text-fg"
          >
            <ExternalLink size={13} strokeWidth={1.75} aria-hidden="true" />
            <span dir="auto">{install.guide_label}</span>
          </a>
        )}
      </div>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentType } from 'preact';
import { LoaderCircle } from 'lucide-preact';
import SubmitForm from './SubmitForm';
import type { ManualBuilderProps } from './ManualBuilder';
import type { SubmitPromptReference } from '../../lib/submit';
import type {
  BuilderImportRequest,
  ExistingProjectRef,
  OpenInBuilderResult,
} from '../../lib/submit-builder';
import type { Taxonomy } from '../../lib/types';

interface Props {
  /** PUBLIC_REPO_URL from build env; null hides GitHub actions. */
  repoUrl: string | null;
  template: SubmitPromptReference['template'];
  packageManagers: readonly string[];
  taxonomy: Taxonomy;
  licenseOptions: readonly string[];
  existingProjects: readonly ExistingProjectRef[];
}

type TabId = 'ai' | 'manual';

const tabs: readonly { id: TabId; label: string }[] = [
  { id: 'ai', label: 'با هوش مصنوعی' },
  { id: 'manual', label: 'ساخت دستی' },
];

const tabId = (id: TabId) => `submit-tab-${id}`;
const panelId = (id: TabId) => `submit-panel-${id}`;

/** Flat accessible tabs: AI flow (unchanged) and visual YAML builder. */
export default function SubmitTabs({
  repoUrl,
  template,
  packageManagers,
  taxonomy,
  licenseOptions,
  existingProjects,
}: Props) {
  const [active, setActive] = useState<TabId>('ai');
  const [importRequest, setImportRequest] =
    useState<BuilderImportRequest | null>(null);
  const [manualRequested, setManualRequested] = useState(false);
  const [ManualBuilderComponent, setManualBuilderComponent] =
    useState<ComponentType<ManualBuilderProps> | null>(null);
  const [manualLoadFailed, setManualLoadFailed] = useState(false);
  const [manualAttempt, setManualAttempt] = useState(0);
  const importIdRef = useRef(0);
  const builderHasContentRef = useRef(false);
  const tabRefs = useRef<Record<TabId, HTMLButtonElement | null>>({
    ai: null,
    manual: null,
  });

  // Load the builder (and its js-yaml/zod chunk) only once it is requested.
  // Once mounted it stays mounted behind `hidden`, so tab switches never drop
  // the draft or form state.
  useEffect(() => {
    if (!manualRequested || ManualBuilderComponent) return;
    let cancelled = false;
    setManualLoadFailed(false);

    void import('./ManualBuilder')
      .then((module) => {
        if (!cancelled) setManualBuilderComponent(() => module.default);
      })
      .catch(() => {
        if (!cancelled) setManualLoadFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [manualRequested, manualAttempt, ManualBuilderComponent]);

  const selectTab = (id: TabId, focus = false) => {
    if (id === 'manual') setManualRequested(true);
    setActive(id);
    if (focus) tabRefs.current[id]?.focus();
  };

  const retryManualLoad = () => {
    setManualLoadFailed(false);
    setManualAttempt((value) => value + 1);
  };

  const handleContentChange = useCallback((hasContent: boolean) => {
    builderHasContentRef.current = hasContent;
  }, []);

  /**
   * Parse pasted AI YAML and feed it to the manual builder. Parse failures
   * stay on the AI tab; schema errors still open in the builder so its normal
   * inline validation can show them. A non-empty draft is never replaced
   * until the user confirms in SubmitForm. The YAML/draft helpers load on
   * demand with the builder chunk.
   */
  const openInBuilder = async (
    rawYaml: string,
    overwrite: boolean,
  ): Promise<OpenInBuilderResult> => {
    const { hasBuilderContent, loadBuilderDraft, parseYamlForBuilder } =
      await import('../../lib/submit-builder');
    const parsed = parseYamlForBuilder(rawYaml, { licenseOptions });
    if (!parsed.ok) {
      return { status: 'error', error: parsed.error, line: parsed.line };
    }

    const storedDraft = loadBuilderDraft();
    const occupied =
      builderHasContentRef.current ||
      Boolean(storedDraft && hasBuilderContent(storedDraft));
    if (occupied && !overwrite) return { status: 'confirm-overwrite' };

    importIdRef.current += 1;
    setImportRequest({
      id: importIdRef.current,
      state: parsed.state,
      unknownKeys: parsed.unknownKeys,
    });
    selectTab('manual');
    return { status: 'opened' };
  };

  const onTabKeyDown = (event: KeyboardEvent) => {
    const index = tabs.findIndex((tab) => tab.id === active);
    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      const rtl = getComputedStyle(event.currentTarget as HTMLElement).direction === 'rtl';
      const step = event.key === 'ArrowRight' ? (rtl ? -1 : 1) : rtl ? 1 : -1;
      nextIndex = (index + step + tabs.length) % tabs.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = tabs.length - 1;
    }

    if (nextIndex === null) return;
    event.preventDefault();
    selectTab(tabs[nextIndex].id, true);
  };

  return (
    <div class="flex min-w-0 flex-col gap-6">
      <div
        role="tablist"
        aria-label="روش ثبت پروژه"
        class="flex items-center justify-center gap-2 border-b border-border"
      >
        {tabs.map((tab) => {
          const selected = tab.id === active;
          return (
            <button
              key={tab.id}
              ref={(element) => {
                tabRefs.current[tab.id] = element;
              }}
              id={tabId(tab.id)}
              type="button"
              role="tab"
              aria-selected={selected ? 'true' : 'false'}
              aria-controls={panelId(tab.id)}
              tabIndex={selected ? 0 : -1}
              class={`-mb-px border-b-2 px-4 py-2.5 text-sm transition-colors ${
                selected
                  ? 'border-accent font-bold text-fg'
                  : 'border-transparent text-fg-muted hover:border-border-strong hover:text-fg'
              }`}
              onClick={() => selectTab(tab.id)}
              onKeyDown={onTabKeyDown}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <section
        id={panelId('ai')}
        role="tabpanel"
        aria-labelledby={tabId('ai')}
        hidden={active !== 'ai'}
      >
        <SubmitForm
          repoUrl={repoUrl}
          template={template}
          packageManagers={packageManagers}
          onOpenInBuilder={openInBuilder}
        />
      </section>

      <section
        id={panelId('manual')}
        role="tabpanel"
        aria-labelledby={tabId('manual')}
        hidden={active !== 'manual'}
      >
        {ManualBuilderComponent ? (
          <ManualBuilderComponent
            repoUrl={repoUrl}
            taxonomy={taxonomy}
            licenseOptions={licenseOptions}
            packageManagers={packageManagers}
            existingProjects={existingProjects}
            importRequest={importRequest}
            onContentChange={handleContentChange}
          />
        ) : manualLoadFailed ? (
          <div
            role="alert"
            class="flex flex-col items-center gap-3 py-10 text-center"
          >
            <p class="text-sm text-fg-muted" dir="auto">
              بارگذاری فرم دستی ناموفق بود.
            </p>
            <button type="button" class="btn-outline" onClick={retryManualLoad}>
              تلاش دوباره
            </button>
          </div>
        ) : (
          <p
            role="status"
            class="flex items-center justify-center gap-2 py-10 text-sm text-fg-muted"
          >
            <LoaderCircle
              size={15}
              strokeWidth={1.75}
              class="animate-spin"
              aria-hidden="true"
            />
            <span dir="auto">در حال بارگذاری فرم…</span>
          </p>
        )}
      </section>
    </div>
  );
}

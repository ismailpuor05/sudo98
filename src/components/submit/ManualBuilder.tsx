import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Check, Download, Plus, Trash2, TriangleAlert } from 'lucide-preact';
import CopyTextButton from '../CopyTextButton';
import GithubMark from '../icons/GithubMark';
import ProjectCard from '../explorer/ProjectCard';
import { buildIssueUrl, isIssueUrlTooLong } from '../../lib/submit';
import {
  addSecondInstallCommand,
  applyGitHubAutofill,
  autofillFieldLabels,
  builderFileName,
  buildPreviewProject,
  clearBuilderDraft,
  createEmptyBuilderState,
  createEmptyInstallRow,
  createEmptyLinkRow,
  fetchGitHubRepoInfo,
  findDuplicateRepo,
  groupBuilderInstalls,
  hasBuilderContent,
  loadBuilderDraft,
  parseGitHubRepo,
  removeInstallRow,
  saveBuilderDraft,
  slugifyName,
  toggleArrayValue,
  validateBuilderState,
  type AutofillField,
  type BuilderImportRequest,
  type BuilderState,
  type ExistingProjectRef,
  type FieldIssue,
  type InstallRow,
  type LinkRow,
} from '../../lib/submit-builder';
import { detectPastedInput, detectScriptUrl } from '../../lib/command-detect';
import { normalizeTag } from '../../lib/tags';
import ProjectLinkIcon from '../ProjectLinkIcon';
import { interfaceLabels } from '../../lib/project-detail';
import { installOsLabels } from '../../lib/install-os';
import {
  isStoreLinkType,
  isValidStoreUrl,
  projectLinkLabels,
  storeLinkUrlHints,
} from '../../lib/project-links';
import { taxonomyGroupLabels } from '../../lib/facets';
import {
  installOsValues,
  interfaceValues,
  iranLinkValues,
  linkTypeValues,
  persianSupportValues,
  platformValues,
  storeLinkTypeValues,
  worksInIranValues,
  type Category,
  type InstallOs,
  type Interface,
  type IranLink,
  type LinkType,
  type PersianSupport,
  type Platform,
  type StoreLinkType,
  type Taxonomy,
  type WorksInIran,
} from '../../lib/types';

type AutofillStatus =
  | { kind: 'success'; fields: AutofillField[] }
  | { kind: 'failure' };

export interface ManualBuilderProps {
  /** PUBLIC_REPO_URL from build env; null hides the GitHub Issue action. */
  repoUrl: string | null;
  taxonomy: Taxonomy;
  licenseOptions: readonly string[];
  packageManagers: readonly string[];
  existingProjects: readonly ExistingProjectRef[];
  /** Latest YAML import from the AI tab; each request has a fresh id. */
  importRequest: BuilderImportRequest | null;
  /** Lets the tabs owner know whether replacing the current builder needs confirmation. */
  onContentChange: (hasContent: boolean) => void;
}

const toPersianDigits = (value: number) =>
  String(value).replace(/[0-9]/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);

function fieldDomId(key: string): string {
  return `builder-field-${key.replace(/\./g, '-')}`;
}

function errorDomId(key: string): string {
  return `builder-error-${key.replace(/\./g, '-')}`;
}

function chipClass(selected: boolean): string {
  return `inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs transition-colors ${
    selected
      ? 'border-border-strong bg-surface-hover text-fg'
      : 'border-border bg-canvas text-fg-muted hover:border-border-strong hover:bg-surface-hover hover:text-fg'
  }`;
}

interface ChoiceOption {
  value: string;
  label: string;
}

function SingleChoiceField({
  fieldKey,
  legend,
  options,
  value,
  error,
  onChange,
}: {
  fieldKey: string;
  legend: string;
  options: readonly ChoiceOption[];
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset
      id={fieldDomId(fieldKey)}
      class="flex min-w-0 flex-col gap-2 border-0 p-0"
    >
      <legend class="mb-1 p-0 text-sm font-bold text-fg">{legend}</legend>
      <div class="flex flex-wrap gap-1.5">
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              class={chipClass(selected)}
              aria-pressed={selected}
              onClick={() => onChange(option.value)}
            >
              {selected && (
                <Check size={12} strokeWidth={1.75} aria-hidden="true" />
              )}
              <span dir="auto">{option.label}</span>
            </button>
          );
        })}
      </div>
      {error && (
        <p id={errorDomId(fieldKey)} class="text-xs text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}

/**
 * Visual YAML builder: form state is validated with the content schema and
 * rendered as a live real ProjectCard + YAML preview. Only chosen values are
 * emitted; empty optional fields are omitted.
 */
export default function ManualBuilder({
  repoUrl,
  taxonomy,
  licenseOptions,
  packageManagers,
  existingProjects,
  importRequest,
  onContentChange,
}: ManualBuilderProps) {
  const [state, setState] = useState<BuilderState>(createEmptyBuilderState);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [hydrated, setHydrated] = useState(false);
  const [autofill, setAutofill] = useState<AutofillStatus | null>(null);
  const [unknownKeysNotice, setUnknownKeysNotice] = useState<string[] | null>(
    null,
  );
  const [pasteValue, setPasteValue] = useState('');
  const [pasteKind, setPasteKind] = useState<'' | 'install' | 'store'>('');
  const [pasteManager, setPasteManager] = useState('');
  const [pasteStoreType, setPasteStoreType] = useState<StoreLinkType | ''>('');
  const [tagInput, setTagInput] = useState('');
  const stateRef = useRef(state);
  stateRef.current = state;

  const sectionRefs = useRef<Record<string, HTMLDetailsElement | null>>({});
  const installAdvancedRefs = useRef<Record<number, HTMLDetailsElement | null>>({});

  useEffect(() => {
    const stored = loadBuilderDraft();
    if (stored) {
      setState(stored);
      setTagInput(stored.tags.join(', '));
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (hasBuilderContent(state)) saveBuilderDraft(state);
    else clearBuilderDraft();
  }, [state, hydrated]);

  useEffect(() => {
    onContentChange(hasBuilderContent(state));
  }, [state, onContentChange]);

  // Apply YAML imported from the AI tab. Schema errors stay visible inline:
  // mark every error field as touched and open the collapsed sections that
  // contain them so the builder never hides what needs fixing.
  useEffect(() => {
    if (!importRequest) return;

    const importedValidation = validateBuilderState(importRequest.state, {
      packageManagers,
    });
    const importedTouched: Record<string, boolean> = {};
    for (const issue of importedValidation.issues) {
      importedTouched[issue.key] = true;
    }

    setState(importRequest.state);
    setTagInput(importRequest.state.tags.join(', '));
    setTouched(importedTouched);
    setAutofill(null);
    setPasteValue('');
    setPasteKind('');
    setPasteManager('');
    setPasteStoreType('');
    setUnknownKeysNotice(
      importRequest.unknownKeys.length > 0 ? importRequest.unknownKeys : null,
    );
    setHydrated(true);

    requestAnimationFrame(() => {
      if (importedValidation.issues.some((issue) => issue.section === 'extras')) {
        const extras = sectionRefs.current.extras;
        if (extras) extras.open = true;
      }
      for (const issue of importedValidation.issues) {
        const match = /^installs\.(\d+)\.(tab|guide_label|guide_url)$/.exec(
          issue.key,
        );
        if (!match) continue;
        const details = installAdvancedRefs.current[Number(match[1])];
        if (details) details.open = true;
      }
    });
  }, [importRequest]);

  // Fill only empty name/license/website from a pasted GitHub repo link.
  useEffect(() => {
    setAutofill(null);
    if (!hydrated) return;
    const repoInput = state.repo;
    const repoRef = parseGitHubRepo(repoInput);
    if (!repoRef) return;

    const repoKey = `${repoRef.owner.toLowerCase()}/${repoRef.repo.toLowerCase()}`;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      const info = await fetchGitHubRepoInfo(repoInput, {
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;

      const current = stateRef.current;
      const currentRef = parseGitHubRepo(current.repo);
      const currentKey = currentRef
        ? `${currentRef.owner.toLowerCase()}/${currentRef.repo.toLowerCase()}`
        : '';
      if (currentKey !== repoKey) return;

      if (!info) {
        setAutofill({ kind: 'failure' });
        return;
      }
      const applied = applyGitHubAutofill(current, info, { licenseOptions });
      if (applied.filled.length > 0) {
        setState(applied.state);
        setAutofill({ kind: 'success', fields: applied.filled });
      }
    }, 450);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [state.repo, hydrated]);

  const topicLabels = useMemo(() => taxonomyGroupLabels(taxonomy, 'tags'), [taxonomy]);
  const categoryLabels = useMemo(() => taxonomyGroupLabels(taxonomy, 'category'), [taxonomy]);
  const platformLabels = useMemo(
    () => taxonomyGroupLabels(taxonomy, 'platform'),
    [taxonomy],
  );
  const persianSupportLabels = useMemo(
    () => taxonomyGroupLabels(taxonomy, 'persian-support'),
    [taxonomy],
  );
  const worksInIranLabels = useMemo(
    () => taxonomyGroupLabels(taxonomy, 'works-in-iran'),
    [taxonomy],
  );
  const iranLinkLabels = useMemo(
    () => taxonomyGroupLabels(taxonomy, 'iran-link'),
    [taxonomy],
  );
  const packageManagerLabels = useMemo(
    () => taxonomyGroupLabels(taxonomy, 'package-managers'),
    [taxonomy],
  );

  const categoryOptions = useMemo(
    () =>
      Object.entries(categoryLabels).map(([id, label]) => ({
        value: id,
        label,
      })),
    [categoryLabels],
  );

  const platformOptions = platformValues.map((value) => ({
    value,
    label: platformLabels[value] ?? value,
  }));
  const persianSupportOptions = persianSupportValues
    .filter((value) => value !== 'unknown')
    .map((value) => ({
      value,
      label: persianSupportLabels[value] ?? value,
    }));
  const worksInIranOptions = worksInIranValues
    .filter((value) => value !== 'unknown')
    .map((value) => ({
      value,
      label: worksInIranLabels[value] ?? value,
    }));
  const iranLinkOptions = iranLinkValues
    .filter((value) => value !== 'unknown')
    .map((value) => ({
      value,
      label: iranLinkLabels[value] ?? value,
    }));

  const genericLinkTypeValues = useMemo(
    () => linkTypeValues.filter((type) => !isStoreLinkType(type)),
    [],
  );
  const storeRows = useMemo(
    () =>
      state.links
        .map((row, index) => ({ row, index }))
        .filter(({ row }) => isStoreLinkType(row.type)),
    [state.links],
  );
  const genericLinkRows = useMemo(
    () =>
      state.links
        .map((row, index) => ({ row, index }))
        .filter(({ row }) => !isStoreLinkType(row.type)),
    [state.links],
  );
  const installGroups = useMemo(
    () => groupBuilderInstalls(state.installs),
    [state.installs],
  );
  const installGroupByIndex = useMemo(() => {
    const map = new Map<number, (typeof installGroups)[number]>();
    for (const group of installGroups) {
      for (const index of group.indices) map.set(index, group);
    }
    return map;
  }, [installGroups]);

  const autoDetected = useMemo(() => detectPastedInput(pasteValue), [pasteValue]);
  const pasted = pasteValue.trim();
  const pasteStoreError =
    pasteKind === 'store' && pasteStoreType && pasted
      ? state.links.some((row) => row.type === pasteStoreType)
        ? 'فقط یک لینک از هر نوع استور مجاز است.'
        : !isValidStoreUrl(pasteStoreType, pasted)
          ? `این لینک با ${projectLinkLabels[pasteStoreType]} هم‌خوانی ندارد؛ لینک باید https و از دامنهٔ رسمی باشد؛ مثلاً ${storeLinkUrlHints[pasteStoreType]}`
          : null
      : null;

  const validation = useMemo(
    () => validateBuilderState(state, { packageManagers }),
    [state, packageManagers],
  );
  const previewProject = useMemo(
    () => buildPreviewProject(state, validation.slug),
    [state, validation.slug],
  );
  const duplicateRepo = useMemo(
    () => findDuplicateRepo(state.repo, existingProjects),
    [state.repo, existingProjects],
  );

  const repoConfigured = Boolean(repoUrl?.trim());
  const issueUrl = useMemo(
    () => buildIssueUrl(validation.yaml, repoUrl),
    [validation.yaml, repoUrl],
  );
  const issueTooLong = issueUrl !== null && isIssueUrlTooLong(issueUrl);
  const issueHref =
    validation.valid && issueUrl !== null && !issueTooLong ? issueUrl : null;

  const hasAnyContent = hasBuilderContent(state);
  const needsSlugField =
    state.name.trim() !== '' && slugifyName(state.name) === '';
  const slugPath = `src/content/projects/${validation.slug || '…'}.yml`;

  const errorText = (key: string): string | undefined =>
    touched[key] ? validation.errors[key] : undefined;

  const markTouched = (...keys: string[]) => {
    setTouched((previous) => {
      let changed = false;
      const next = { ...previous };
      for (const key of keys) {
        if (!next[key]) {
          next[key] = true;
          changed = true;
        }
      }
      return changed ? next : previous;
    });
  };

  const clearTouchedPrefix = (prefix: string) => {
    setTouched((previous) => {
      let changed = false;
      const next: Record<string, boolean> = {};
      for (const [key, value] of Object.entries(previous)) {
        if (key.startsWith(prefix)) changed = true;
        else next[key] = value;
      }
      return changed ? next : previous;
    });
  };

  const handlePasteInput = (value: string) => {
    setPasteValue(value);
    const detected = detectPastedInput(value);
    if (detected.kind === 'install') {
      setPasteKind('install');
      setPasteManager(detected.manager);
      setPasteStoreType('');
    } else if (detected.kind === 'store') {
      setPasteKind('store');
      setPasteStoreType(detected.linkType);
      setPasteManager('');
    } else {
      setPasteKind('');
      setPasteManager('');
      setPasteStoreType('');
    }
  };

  const choosePasteKind = (kind: 'install' | 'store') => {
    setPasteKind(kind);
    setPasteManager('');
    setPasteStoreType('');
  };

  const resetPaste = () => {
    setPasteValue('');
    setPasteKind('');
    setPasteManager('');
    setPasteStoreType('');
  };

  const addPastedInstall = () => {
    const command = pasteValue.trim();
    if (!command || !pasteManager) return;
    const scriptUrl =
      pasteManager === 'script' ? (detectScriptUrl(command) ?? '') : '';
    setState((previous) => ({
      ...previous,
      installs: [
        ...previous.installs,
        {
          ...createEmptyInstallRow(),
          manager: pasteManager,
          command,
          scriptUrl,
        },
      ],
    }));
    resetPaste();
  };

  const addPastedStore = () => {
    const url = pasteValue.trim();
    if (
      !url ||
      !pasteStoreType ||
      pasteStoreError ||
      !isValidStoreUrl(pasteStoreType, url)
    ) {
      return;
    }
    setState((previous) => ({
      ...previous,
      links: [...previous.links, { type: pasteStoreType, url }],
    }));
    resetPaste();
  };

  const updateInstall = (index: number, patch: Partial<InstallRow>) => {
    setState((previous) => ({
      ...previous,
      installs: previous.installs.map((row, rowIndex) =>
        rowIndex === index ? { ...row, ...patch } : row,
      ),
    }));
  };

  const updateLink = (index: number, patch: Partial<LinkRow>) => {
    setState((previous) => ({
      ...previous,
      links: previous.links.map((row, rowIndex) =>
        rowIndex === index ? { ...row, ...patch } : row,
      ),
    }));
  };

  const updateVideo = (index: number, value: string) => {
    setState((previous) => ({
      ...previous,
      videos: previous.videos.map((item, itemIndex) =>
        itemIndex === index ? value : item,
      ),
    }));
  };

  const downloadYaml = () => {
    if (!validation.valid) return;
    try {
      const blob = new Blob([validation.yaml], { type: 'text/yaml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = builderFileName(validation.slug);
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch {
      /* download may be blocked; copy remains available */
    }
  };

  const clearAll = () => {
    setState(createEmptyBuilderState());
    setTagInput('');
    setTouched({});
    setAutofill(null);
    setUnknownKeysNotice(null);
    clearBuilderDraft();
  };

  const goToField = (item: FieldIssue) => {
    if (item.section) {
      const section = sectionRefs.current[item.section];
      if (section) section.open = true;
    }
    const advancedMatch = /^installs\.(\d+)\.(tab|guide_label|guide_url)$/.exec(
      item.key,
    );
    if (advancedMatch) {
      const details = installAdvancedRefs.current[Number(advancedMatch[1])];
      if (details) details.open = true;
    }
    markTouched(item.key);
    requestAnimationFrame(() => {
      const wrapper = document.getElementById(fieldDomId(item.key));
      wrapper?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      const target =
        wrapper?.querySelector<HTMLElement>('input, textarea, select') ??
        wrapper?.querySelector<HTMLElement>('button[aria-pressed], button');
      target?.focus({ preventScroll: true });
    });
  };

  return (
    <div class="grid w-full gap-6 lg:grid-cols-5">
      <div class="flex min-w-0 flex-col gap-6 lg:col-span-3">
        <div class="flex flex-col gap-5">
          {unknownKeysNotice && unknownKeysNotice.length > 0 && (
            <div
              role="status"
              class="flex items-start gap-1.5 text-xs text-warning"
            >
              <TriangleAlert
                size={14}
                strokeWidth={1.75}
                class="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <span class="flex flex-col gap-1">
                <span dir="auto">
                  این کلیدها در قالب پروژه شناخته نمی‌شوند و نادیده گرفته
                  شدند:
                </span>
                <bdi dir="ltr" class="break-all font-mono">
                  {unknownKeysNotice.join(', ')}
                </bdi>
              </span>
            </div>
          )}
          <div id={fieldDomId('repo')} class="flex flex-col gap-1.5">
            <label for="builder-repo" class="text-sm font-bold text-fg">
              لینک مخزن پروژه
            </label>
            <input
              id="builder-repo"
              type="url"
              class={`input font-mono ${errorText('repo') ? 'border-danger' : ''}`}
              dir="ltr"
              placeholder="https://github.com/owner/repo"
              value={state.repo}
              onInput={(event) =>
                setState((previous) => ({
                  ...previous,
                  repo: (event.target as HTMLInputElement).value,
                }))
              }
              onBlur={() => markTouched('repo')}
              aria-invalid={errorText('repo') ? 'true' : undefined}
              aria-describedby={errorText('repo') ? errorDomId('repo') : undefined}
            />
            {errorText('repo') && (
              <p id={errorDomId('repo')} class="text-xs text-danger">
                {errorText('repo')}
              </p>
            )}
            {duplicateRepo && (
              <p class="flex items-start gap-1.5 text-xs text-warning">
                <TriangleAlert
                  size={14}
                  strokeWidth={1.75}
                  class="mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  این مخزن قبلاً در کاتالوگ ثبت شده است: {duplicateRepo.name} (
                  <bdi dir="ltr" class="font-mono">
                    {duplicateRepo.slug}
                  </bdi>
                  )
                </span>
              </p>
            )}
            {autofill && (
              <p
                role="status"
                class={`flex items-start gap-1.5 text-xs ${
                  autofill.kind === 'failure' ? 'text-warning' : 'text-fg-muted'
                }`}
              >
                {autofill.kind === 'failure' ? (
                  <>
                    <TriangleAlert
                      size={14}
                      strokeWidth={1.75}
                      class="mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      دریافت اطلاعات مخزن ممکن نشد؛ فیلدها را دستی پر کن.
                    </span>
                  </>
                ) : (
                  <>
                    <Check
                      size={14}
                      strokeWidth={1.75}
                      class="mt-0.5 shrink-0 text-accent-text"
                      aria-hidden="true"
                    />
                    <span>
                      از گیت‌هاب پر شد:{' '}
                      {autofill.fields
                        .map((field) => autofillFieldLabels[field])
                        .join('، ')}
                    </span>
                  </>
                )}
              </p>
            )}
          </div>
          <div id={fieldDomId('name')} class="flex flex-col gap-1.5">
            <label for="builder-name" class="text-sm font-bold text-fg">
              نام پروژه
            </label>
            <input
              id="builder-name"
              type="text"
              class={`input ${errorText('name') ? 'border-danger' : ''}`}
              dir="auto"
              placeholder="نام پروژه"
              value={state.name}
              onInput={(event) =>
                setState((previous) => ({
                  ...previous,
                  name: (event.target as HTMLInputElement).value,
                }))
              }
              onBlur={() => markTouched('name')}
              aria-invalid={errorText('name') ? 'true' : undefined}
              aria-describedby={errorText('name') ? errorDomId('name') : undefined}
            />
            {errorText('name') && (
              <p id={errorDomId('name')} class="text-xs text-danger">
                {errorText('name')}
              </p>
            )}
          </div>
          {needsSlugField && (
          <div id={fieldDomId('slug')} class="flex flex-col gap-1.5">
            <label for="builder-slug" class="text-sm font-bold text-fg">
              نام فایل (اسلاگ)
            </label>
            <input
              id="builder-slug"
              type="text"
              class={`input font-mono ${errorText('slug') ? 'border-danger' : ''}`}
              dir="ltr"
              placeholder="my-project"
              value={validation.slug}
              onInput={(event) =>
                setState((previous) => ({
                  ...previous,
                  slug: (event.target as HTMLInputElement).value,
                }))
              }
              onBlur={() => markTouched('slug')}
              aria-invalid={errorText('slug') ? 'true' : undefined}
              aria-describedby={
                errorText('slug') ? errorDomId('slug') : undefined
              }
            />
            <p class="text-xs text-fg-muted">
              مسیر فایل: <bdi dir="ltr" class="font-mono">{slugPath}</bdi>
            </p>
            <p class="text-xs text-fg-muted">
              نام فارسی خودکار به انگلیسی تبدیل نمی‌شود؛ نام فایل انگلیسی را
              وارد کن.
            </p>
            {errorText('slug') && (
              <p id={errorDomId('slug')} class="text-xs text-danger">
                {errorText('slug')}
              </p>
            )}
          </div>
          )}
          <div id={fieldDomId('summary')} class="flex flex-col gap-1.5">
            <label for="builder-summary" class="text-sm font-bold text-fg">
              خلاصهٔ فارسی
            </label>
            <textarea
              id="builder-summary"
              rows={3}
              class={`input resize-y ${errorText('summary') ? 'border-danger' : ''}`}
              dir="auto"
              placeholder="یک یا دو جملهٔ واقعی دربارهٔ پروژه"
              value={state.summary}
              onInput={(event) =>
                setState((previous) => ({
                  ...previous,
                  summary: (event.target as HTMLTextAreaElement).value,
                }))
              }
              onBlur={() => markTouched('summary')}
              aria-invalid={errorText('summary') ? 'true' : undefined}
              aria-describedby={
                errorText('summary') ? errorDomId('summary') : undefined
              }
            />
            {errorText('summary') && (
              <p id={errorDomId('summary')} class="text-xs text-danger">
                {errorText('summary')}
              </p>
            )}
          </div>
          <SingleChoiceField
            fieldKey="category"
            legend="دسته‌بندی"
            options={categoryOptions}
            value={state.category}
            error={errorText('category')}
            onChange={(value) => {
              setState((previous) => ({ ...previous, category: value as Category }));
              markTouched('category');
            }}
          />
          <div id={fieldDomId('tags')} class="flex flex-col gap-1.5">
            <label for="builder-tags" class="text-sm font-bold text-fg">
              تگ‌ها <span class="font-normal text-fg-muted">(اختیاری)</span>
            </label>
            <input
              id="builder-tags"
              type="text"
              class={`input ${errorText('tags') ? 'border-danger' : ''}`}
              dir="ltr"
              placeholder="cli, farsi, developer-tools"
              value={tagInput}
              onInput={(event) => {
                const value = (event.target as HTMLInputElement).value;
                setTagInput(value);
                const tags = [
                  ...new Set(
                    value
                      .split(',')
                      .map((tag) => normalizeTag(tag))
                      .filter(Boolean),
                  ),
                ];
                setState((previous) => ({ ...previous, tags }));
                markTouched('tags');
              }}
              onBlur={() => markTouched('tags')}
              aria-invalid={errorText('tags') ? 'true' : undefined}
              aria-describedby="builder-tags-hint"
            />
            <p id="builder-tags-hint" class="text-xs text-fg-muted">
              انگلیسی، حروف کوچک و با خط تیره؛ با کاما جدا کن.
            </p>
            {errorText('tags') && (
              <p id={errorDomId('tags')} class="text-xs text-danger">
                {errorText('tags')}
              </p>
            )}
          </div>
        </div>

        <div class="flex flex-col gap-4 border-t border-border pt-5">
          <div class="flex items-center justify-between gap-2">
            <h2 class="text-sm font-bold text-fg">نصب و استورها</h2>
            {(state.installs.length > 0 || storeRows.length > 0) && (
              <span class="font-mono text-xs text-fg-muted">
                ({toPersianDigits(state.installs.length + storeRows.length)})
              </span>
            )}
          </div>

          <div class="flex flex-col gap-2">
            <label for="builder-paste" class="text-sm font-bold text-fg">
              دستور یا لینک را بچسبان
            </label>
            <input
              id="builder-paste"
              type="text"
              class="input font-mono"
              dir="ltr"
              placeholder="npm install my-app یا https://play.google.com/store/apps/details?id=..."
              value={pasteValue}
              onInput={(event) =>
                handlePasteInput((event.target as HTMLInputElement).value)
              }
              aria-describedby="builder-paste-help"
            />
            <p id="builder-paste-help" class="text-xs text-fg-muted">
              دستور نصب (npm، pip، apt، dnf، pacman، yay، winget، brew و…) یا
              لینک رسمی استور را بچسبان؛ تشخیص نمایش داده می‌شود و می‌توانی
              تغییرش بدهی.
            </p>

            {pasted && pasteKind === '' && (
              <div class="flex flex-col gap-2 border-s border-border ps-3 text-xs">
                <p class="flex items-start gap-1.5 text-fg-muted">
                  <TriangleAlert
                    size={14}
                    strokeWidth={1.75}
                    class="mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span dir="auto">
                    این ورودی به‌صورت خودکار تشخیص داده نشد. نوعش را انتخاب کن:
                  </span>
                </p>
                <div class="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    class="btn-outline"
                    onClick={() => choosePasteKind('install')}
                  >
                    دستور نصب است
                  </button>
                  <button
                    type="button"
                    class="btn-outline"
                    onClick={() => choosePasteKind('store')}
                  >
                    لینک استور است
                  </button>
                </div>
                {/^https?:\/\//i.test(pasted) && (
                  <p class="text-fg-muted" dir="auto">
                    اگر وب‌سایت، مستندات، تلگرام یا حمایت مالی است، از بخش
                    «بیشتر» اضافه کن.
                  </p>
                )}
              </div>
            )}

            {pasted && pasteKind === 'install' && (
              <div class="flex flex-col gap-2 border-s border-border ps-3">
                <p class="text-xs text-fg-muted" dir="auto">
                  {autoDetected.kind === 'install'
                    ? 'دستور نصب تشخیص داده شد؛ می‌توانی مدیر نصب را تغییر بدهی:'
                    : 'دستور نصب — مدیر نصب را انتخاب کن:'}
                </p>
                <div class="flex flex-wrap items-end gap-2">
                  <div class="flex min-w-48 flex-1 flex-col gap-1.5">
                    <label
                      for="builder-paste-manager"
                      class="text-xs text-fg-muted"
                    >
                      مدیر نصب
                    </label>
                    <select
                      id="builder-paste-manager"
                      class="input"
                      value={pasteManager}
                      onChange={(event) =>
                        setPasteManager(
                          (event.target as HTMLSelectElement).value,
                        )
                      }
                    >
                      <option value="">انتخاب کن</option>
                      {packageManagers.map((manager) => (
                        <option key={manager} value={manager}>
                          {packageManagerLabels[manager] ?? manager}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    class="btn-outline disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={!pasteManager}
                    onClick={addPastedInstall}
                  >
                    <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
                    <span>افزودن دستور نصب</span>
                  </button>
                </div>
                {pasteManager === 'script' && !detectScriptUrl(pasted) && (
                  <p class="text-xs text-warning" dir="auto">
                    لینک اسکریپت در متن پیدا نشد؛ بعد از افزودن، لینک اسکریپت را
                    در دستور وارد کن.
                  </p>
                )}
              </div>
            )}

            {pasted && pasteKind === 'store' && (
              <div class="flex flex-col gap-2 border-s border-border ps-3">
                <p class="text-xs text-fg-muted" dir="auto">
                  {autoDetected.kind === 'store'
                    ? 'لینک استور تشخیص داده شد؛ می‌توانی نوع استور را تغییر بدهی:'
                    : 'لینک استور — نوع استور را انتخاب کن:'}
                </p>
                <div class="flex flex-wrap items-end gap-2">
                  <div class="flex min-w-48 flex-1 flex-col gap-1.5">
                    <label
                      for="builder-paste-store"
                      class="text-xs text-fg-muted"
                    >
                      نوع استور
                    </label>
                    <select
                      id="builder-paste-store"
                      class="input"
                      value={pasteStoreType}
                      onChange={(event) =>
                        setPasteStoreType(
                          (event.target as HTMLSelectElement)
                            .value as StoreLinkType | '',
                        )
                      }
                    >
                      {pasteStoreType === '' && (
                        <option value="">انتخاب کن</option>
                      )}
                      {storeLinkTypeValues.map((type) => (
                        <option key={type} value={type}>
                          {projectLinkLabels[type]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    class="btn-outline disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={!pasteStoreType || Boolean(pasteStoreError)}
                    onClick={addPastedStore}
                  >
                    <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
                    <span>افزودن لینک استور</span>
                  </button>
                </div>
                {pasteStoreType && !pasteStoreError && (
                  <p class="flex items-center gap-1.5 text-xs text-fg-muted">
                    <ProjectLinkIcon type={pasteStoreType} size={14} />
                    <span dir="auto">{projectLinkLabels[pasteStoreType]}</span>
                  </p>
                )}
                {pasteStoreError && (
                  <p class="text-xs text-danger" dir="auto">
                    {pasteStoreError}
                  </p>
                )}
              </div>
            )}
          </div>

          {storeRows.length > 0 && (
            <div class="flex flex-col gap-3 border-t border-border pt-4">
              <div class="flex items-center justify-between gap-2">
                <h3 class="text-xs font-bold text-fg">
                  لینک‌های استور{' '}
                  <span class="font-mono font-normal text-fg-muted">
                    ({toPersianDigits(storeRows.length)})
                  </span>
                </h3>
              </div>
              <div class="flex flex-col gap-4">
                {storeRows.map(({ row, index }, storeIndex) => {
                  const typeKey = `links.${index}.type`;
                  const urlKey = `links.${index}.url`;
                  const typeId = `builder-store-${index}-type`;
                  const urlId = `builder-store-${index}-url`;
                  const rowNumber = toPersianDigits(storeIndex + 1);

                  return (
                    <div
                      key={index}
                      class="flex flex-col gap-3 border-t border-border pt-4 first:border-t-0 first:pt-0"
                    >
                      <div class="flex items-center justify-between gap-2">
                        <h4 class="flex items-center gap-1.5 text-xs text-fg-muted">
                          {isStoreLinkType(row.type) && (
                            <ProjectLinkIcon type={row.type} size={14} />
                          )}
                          <span>لینک استور {rowNumber}</span>
                        </h4>
                        <button
                          type="button"
                          class="icon-btn h-7 w-7 hover:text-danger"
                          title={`حذف لینک استور ${rowNumber}`}
                          aria-label={`حذف لینک استور ${rowNumber}`}
                          onClick={() => {
                            setState((previous) => ({
                              ...previous,
                              links: previous.links.filter(
                                (_, rowIndex) => rowIndex !== index,
                              ),
                            }));
                            clearTouchedPrefix('links');
                          }}
                        >
                          <Trash2
                            size={15}
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                      <div class="grid gap-3 sm:grid-cols-2">
                        <div
                          id={fieldDomId(typeKey)}
                          class="flex flex-col gap-1.5"
                        >
                          <label for={typeId} class="text-xs text-fg-muted">
                            نوع استور
                          </label>
                          <select
                            id={typeId}
                            class={`input ${
                              errorText(typeKey) ? 'border-danger' : ''
                            }`}
                            value={row.type}
                            onChange={(event) => {
                              updateLink(index, {
                                type: (event.target as HTMLSelectElement)
                                  .value as StoreLinkType,
                              });
                              markTouched(typeKey, urlKey);
                            }}
                            onBlur={() => markTouched(typeKey)}
                            aria-invalid={
                              errorText(typeKey) ? 'true' : undefined
                            }
                            aria-describedby={
                              errorText(typeKey)
                                ? errorDomId(typeKey)
                                : undefined
                            }
                          >
                            {storeLinkTypeValues.map((type) => (
                              <option key={type} value={type}>
                                {projectLinkLabels[type]}
                              </option>
                            ))}
                          </select>
                          {errorText(typeKey) && (
                            <p
                              id={errorDomId(typeKey)}
                              class="text-xs text-danger"
                            >
                              {errorText(typeKey)}
                            </p>
                          )}
                        </div>
                        <div
                          id={fieldDomId(urlKey)}
                          class="flex flex-col gap-1.5"
                        >
                          <label for={urlId} class="text-xs text-fg-muted">
                            لینک استور
                          </label>
                          <input
                            id={urlId}
                            type="url"
                            class={`input font-mono ${
                              errorText(urlKey) ? 'border-danger' : ''
                            }`}
                            dir="ltr"
                            placeholder={
                              isStoreLinkType(row.type)
                                ? storeLinkUrlHints[row.type]
                                : 'https://...'
                            }
                            value={row.url}
                            onInput={(event) =>
                              updateLink(index, {
                                url: (event.target as HTMLInputElement).value,
                              })
                            }
                            onBlur={() => markTouched(urlKey)}
                            aria-invalid={
                              errorText(urlKey) ? 'true' : undefined
                            }
                            aria-describedby={
                              errorText(urlKey)
                                ? errorDomId(urlKey)
                                : undefined
                            }
                          />
                          {errorText(urlKey) && (
                            <p
                              id={errorDomId(urlKey)}
                              class="text-xs text-danger"
                            >
                              {errorText(urlKey)}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {state.installs.length > 0 && (
            <div class="flex flex-col gap-3 border-t border-border pt-4">
              <h3 class="text-xs font-bold text-fg">
                دستورهای نصب{' '}
                <span class="font-mono font-normal text-fg-muted">
                  ({toPersianDigits(state.installs.length)})
                </span>
              </h3>
              <div id={fieldDomId('installs')} class="flex flex-col gap-4">
                {state.installs.map((row, index) => {
                    const managerKey = `installs.${index}.manager`;
                    const commandKey = `installs.${index}.command`;
                    const osKey = `installs.${index}.os`;
                    const scriptKey = `installs.${index}.script_url`;
                    const tabKey = `installs.${index}.tab`;
                    const labelKey = `installs.${index}.label`;
                    const guideLabelKey = `installs.${index}.guide_label`;
                    const guideUrlKey = `installs.${index}.guide_url`;
                    const rowNumber = toPersianDigits(index + 1);
                    const group = installGroupByIndex.get(index);
                    const isGrouped = (group?.indices.length ?? 1) > 1;
                    const managerId = `builder-install-${index}-manager`;
                    const commandId = `builder-install-${index}-command`;
                    const scriptId = `builder-install-${index}-script`;
                    const tabId = `builder-install-${index}-tab`;
                    const labelId = `builder-install-${index}-label`;
                    const guideLabelId = `builder-install-${index}-guide-label`;
                    const guideUrlId = `builder-install-${index}-guide-url`;

                    return (
                      <div
                        key={index}
                        class="flex flex-col gap-3 border-t border-border pt-4 first:border-t-0 first:pt-0"
                      >
                        <div class="flex flex-wrap items-center justify-between gap-2">
                          <h3 class="flex items-center gap-1.5 text-xs text-fg-muted">
                            <span>دستور {rowNumber}</span>
                            {isGrouped && (
                              <span class="rounded-sm border border-border px-1.5 py-0.5 text-xs">
                                در همان تب
                              </span>
                            )}
                          </h3>
                          <div class="flex items-center gap-1.5">
                            {!isGrouped && row.manager.trim() !== '' && (
                              <button
                                type="button"
                                class="btn-outline px-2 py-1 text-xs"
                                title="افزودن دستور دوم برای همین مدیر در همان تب"
                                onClick={() => {
                                  setState((previous) => {
                                    const installs = addSecondInstallCommand(
                                      previous.installs,
                                      index,
                                    );
                                    return installs
                                      ? { ...previous, installs }
                                      : previous;
                                  });
                                  clearTouchedPrefix('installs');
                                }}
                              >
                                <Plus
                                  size={13}
                                  strokeWidth={1.75}
                                  aria-hidden="true"
                                />
                                <span>دستور دوم</span>
                              </button>
                            )}
                            <button
                              type="button"
                              class="icon-btn h-7 w-7 hover:text-danger"
                              title={`حذف دستور ${rowNumber}`}
                              aria-label={`حذف دستور ${rowNumber}`}
                              onClick={() => {
                                setState((previous) => ({
                                  ...previous,
                                  installs: removeInstallRow(
                                    previous.installs,
                                    index,
                                  ),
                                }));
                                clearTouchedPrefix('installs');
                              }}
                            >
                              <Trash2
                                size={15}
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        </div>

                        <div class="grid gap-3 sm:grid-cols-2">
                          <div
                            id={fieldDomId(managerKey)}
                            class="flex flex-col gap-1.5"
                          >
                            <label for={managerId} class="text-xs text-fg-muted">
                              مدیر نصب
                            </label>
                            <select
                              id={managerId}
                              class={`input ${
                                errorText(managerKey) ? 'border-danger' : ''
                              }`}
                              value={row.manager}
                              onChange={(event) => {
                                const nextManager = (
                                  event.target as HTMLSelectElement
                                ).value;
                                updateInstall(index, { manager: nextManager });
                                if (nextManager === 'script') {
                                  markTouched(scriptKey);
                                }
                              }}
                              onBlur={() => markTouched(managerKey)}
                              aria-invalid={
                                errorText(managerKey) ? 'true' : undefined
                              }
                              aria-describedby={
                                errorText(managerKey)
                                  ? errorDomId(managerKey)
                                  : undefined
                              }
                            >
                              <option value="">انتخاب کن</option>
                              {packageManagers.map((manager) => (
                                <option key={manager} value={manager}>
                                  {packageManagerLabels[manager] ?? manager}
                                </option>
                              ))}
                            </select>
                            {errorText(managerKey) && (
                              <p
                                id={errorDomId(managerKey)}
                                class="text-xs text-danger"
                              >
                                {errorText(managerKey)}
                              </p>
                            )}
                          </div>

                          <div
                            id={fieldDomId(commandKey)}
                            class="flex flex-col gap-1.5"
                          >
                            <label for={commandId} class="text-xs text-fg-muted">
                              دستور نصب
                            </label>
                            <input
                              id={commandId}
                              type="text"
                              class={`input font-mono ${
                                errorText(commandKey) ? 'border-danger' : ''
                              }`}
                              dir="ltr"
                              placeholder="npm install package"
                              value={row.command}
                              onInput={(event) =>
                                updateInstall(index, {
                                  command: (
                                    event.target as HTMLInputElement
                                  ).value,
                                })
                              }
                              onBlur={() => markTouched(commandKey)}
                              aria-invalid={
                                errorText(commandKey) ? 'true' : undefined
                              }
                              aria-describedby={
                                errorText(commandKey)
                                  ? errorDomId(commandKey)
                                  : undefined
                              }
                            />
                            {errorText(commandKey) && (
                              <p
                                id={errorDomId(commandKey)}
                                class="text-xs text-danger"
                              >
                                {errorText(commandKey)}
                              </p>
                            )}
                          </div>
                        </div>

                        <div class="grid gap-3 sm:grid-cols-2">
                          <div
                            id={fieldDomId(osKey)}
                            class="flex flex-col gap-1.5"
                          >
                            <span class="text-xs text-fg-muted">سیستم‌عامل</span>
                            <div class="flex flex-wrap gap-1.5">
                              {installOsValues.map((os) => {
                                const selected = row.os.includes(os);
                                return (
                                  <button
                                    key={os}
                                    type="button"
                                    class={chipClass(selected)}
                                    aria-pressed={selected}
                                    onClick={() => {
                                      updateInstall(index, {
                                        os: toggleArrayValue(
                                          row.os,
                                          os as InstallOs,
                                        ),
                                      });
                                      markTouched(osKey);
                                    }}
                                  >
                                    {selected && (
                                      <Check
                                        size={12}
                                        strokeWidth={1.75}
                                        aria-hidden="true"
                                      />
                                    )}
                                    <span dir="auto">{installOsLabels[os]}</span>
                                  </button>
                                );
                              })}
                            </div>
                            {errorText(osKey) && (
                              <p
                                id={errorDomId(osKey)}
                                class="text-xs text-danger"
                              >
                                {errorText(osKey)}
                              </p>
                            )}
                          </div>

                          <div
                            id={fieldDomId(scriptKey)}
                            class="flex flex-col gap-1.5"
                          >
                            <label for={scriptId} class="text-xs text-fg-muted">
                              لینک اسکریپت (برای script)
                            </label>
                            <input
                              id={scriptId}
                              type="url"
                              class={`input font-mono ${
                                errorText(scriptKey) ? 'border-danger' : ''
                              }`}
                              dir="ltr"
                              placeholder="https://..."
                              value={row.scriptUrl}
                              onInput={(event) =>
                                updateInstall(index, {
                                  scriptUrl: (
                                    event.target as HTMLInputElement
                                  ).value,
                                })
                              }
                              onBlur={() => markTouched(scriptKey)}
                              aria-invalid={
                                errorText(scriptKey) ? 'true' : undefined
                              }
                              aria-describedby={
                                errorText(scriptKey)
                                  ? errorDomId(scriptKey)
                                  : undefined
                              }
                            />
                            {errorText(scriptKey) && (
                              <p
                                id={errorDomId(scriptKey)}
                                class="text-xs text-danger"
                              >
                                {errorText(scriptKey)}
                              </p>
                            )}
                          </div>
                        </div>

                        <div
                          id={fieldDomId(labelKey)}
                          class="flex flex-col gap-1.5"
                        >
                          <label for={labelId} class="text-xs text-fg-muted">
                            توضیح کوتاه دستور (اختیاری، بالای دستور به‌صورت #
                            نمایش داده می‌شود)
                          </label>
                          <input
                            id={labelId}
                            type="text"
                            class={`input ${
                              errorText(labelKey) ? 'border-danger' : ''
                            }`}
                            dir="auto"
                            placeholder="توضیح کوتاه"
                            value={row.label}
                            onInput={(event) =>
                              updateInstall(index, {
                                label: (event.target as HTMLInputElement).value,
                              })
                            }
                            onBlur={() => markTouched(labelKey)}
                            aria-invalid={
                              errorText(labelKey) ? 'true' : undefined
                            }
                            aria-describedby={
                              errorText(labelKey)
                                ? errorDomId(labelKey)
                                : undefined
                            }
                          />
                          {errorText(labelKey) && (
                            <p
                              id={errorDomId(labelKey)}
                              class="text-xs text-danger"
                            >
                              {errorText(labelKey)}
                            </p>
                          )}
                        </div>

                        <label class="flex w-fit cursor-pointer items-center gap-2 text-xs text-fg-muted">
                          <input
                            type="checkbox"
                            class="h-4 w-4 accent-accent"
                            checked={row.primary}
                            onChange={(event) =>
                              updateInstall(index, {
                                primary: (event.target as HTMLInputElement)
                                  .checked,
                              })
                            }
                          />
                          <span>دستور اصلی (primary)</span>
                        </label>

                        <details
                          ref={(element) => {
                            installAdvancedRefs.current[index] = element;
                          }}
                          class="border-t border-border pt-3"
                        >
                          <summary class="cursor-pointer select-none text-xs text-fg-muted">
                            گزینه‌های بیشتر این دستور
                          </summary>
                          <div class="mt-3 grid gap-3 sm:grid-cols-2">
                            <div
                              id={fieldDomId(tabKey)}
                              class="flex flex-col gap-1.5"
                            >
                              <label for={tabId} class="text-xs text-fg-muted">
                                تب مشترک (tab)
                              </label>
                              <input
                                id={tabId}
                                type="text"
                                class={`input font-mono ${
                                  errorText(tabKey) ? 'border-danger' : ''
                                }`}
                                dir="ltr"
                                placeholder="مثلاً dnf"
                                value={row.tab}
                                onInput={(event) =>
                                  updateInstall(index, {
                                    tab: (event.target as HTMLInputElement)
                                      .value,
                                  })
                                }
                                onBlur={() => markTouched(tabKey)}
                                aria-invalid={
                                  errorText(tabKey) ? 'true' : undefined
                                }
                              />
                              {errorText(tabKey) && (
                                <p
                                  id={errorDomId(tabKey)}
                                  class="text-xs text-danger"
                                >
                                  {errorText(tabKey)}
                                </p>
                              )}
                            </div>

                            <div
                              id={fieldDomId(guideLabelKey)}
                              class="flex flex-col gap-1.5"
                            >
                              <label
                                for={guideLabelId}
                                class="text-xs text-fg-muted"
                              >
                                نام راهنما (guide_label)
                              </label>
                              <input
                                id={guideLabelId}
                                type="text"
                                class={`input ${
                                  errorText(guideLabelKey) ? 'border-danger' : ''
                                }`}
                                dir="auto"
                                placeholder="مثلاً نصب با Docker"
                                value={row.guideLabel}
                                onInput={(event) =>
                                  updateInstall(index, {
                                    guideLabel: (
                                      event.target as HTMLInputElement
                                    ).value,
                                  })
                                }
                                onBlur={() =>
                                  markTouched(guideLabelKey, guideUrlKey)
                                }
                                aria-invalid={
                                  errorText(guideLabelKey) ? 'true' : undefined
                                }
                              />
                              {errorText(guideLabelKey) && (
                                <p
                                  id={errorDomId(guideLabelKey)}
                                  class="text-xs text-danger"
                                >
                                  {errorText(guideLabelKey)}
                                </p>
                              )}
                            </div>

                            <div
                              id={fieldDomId(guideUrlKey)}
                              class="flex flex-col gap-1.5"
                            >
                              <label
                                for={guideUrlId}
                                class="text-xs text-fg-muted"
                              >
                                لینک راهنما (guide_url)
                              </label>
                              <input
                                id={guideUrlId}
                                type="url"
                                class={`input font-mono ${
                                  errorText(guideUrlKey) ? 'border-danger' : ''
                                }`}
                                dir="ltr"
                                placeholder="https://..."
                                value={row.guideUrl}
                                onInput={(event) =>
                                  updateInstall(index, {
                                    guideUrl: (
                                      event.target as HTMLInputElement
                                    ).value,
                                  })
                                }
                                onBlur={() =>
                                  markTouched(guideLabelKey, guideUrlKey)
                                }
                                aria-invalid={
                                  errorText(guideUrlKey) ? 'true' : undefined
                                }
                                aria-describedby={
                                  errorText(guideUrlKey)
                                    ? errorDomId(guideUrlKey)
                                    : undefined
                                }
                              />
                              {errorText(guideUrlKey) && (
                                <p
                                  id={errorDomId(guideUrlKey)}
                                  class="text-xs text-danger"
                                >
                                  {errorText(guideUrlKey)}
                                </p>
                              )}
                            </div>
                          </div>
                        </details>
                      </div>
                    );
                })}
                {validation.errors.installs && (
                  <p id={errorDomId('installs')} class="text-xs text-danger">
                    {validation.errors.installs}
                  </p>
                )}
              </div>
            </div>
          )}

          {state.installs.length === 0 && storeRows.length === 0 && (
            <p class="text-xs text-fg-muted">
              هنوز دستور نصب یا لینک استوری اضافه نشده است.
            </p>
          )}
        </div>
        <div class="flex flex-col gap-4">
          <details
            ref={(element) => {
              sectionRefs.current.extras = element;
            }}
            class="border-t border-border pt-4"
          >
            <summary class="cursor-pointer select-none text-sm font-bold text-fg">
              بیشتر
            </summary>
            <div class="mt-4 flex flex-col gap-6">
          <fieldset
            id={fieldDomId('license')}
            class="flex min-w-0 flex-col gap-2 border-0 p-0"
          >
            <legend class="mb-1 p-0 text-sm font-bold text-fg">مجوز</legend>
            <div class="flex flex-wrap gap-1.5">
              {licenseOptions.map((license) => {
                const selected =
                  !state.licenseOtherActive && state.license === license;
                return (
                  <button
                    key={license}
                    type="button"
                    class={chipClass(selected)}
                    aria-pressed={selected}
                    onClick={() => {
                      setState((previous) => {
                        const wasSelected =
                          !previous.licenseOtherActive &&
                          previous.license === license;
                        return {
                          ...previous,
                          license: wasSelected ? '' : license,
                          licenseOtherActive: false,
                        };
                      });
                      markTouched('license');
                    }}
                  >
                    {selected && (
                      <Check size={12} strokeWidth={1.75} aria-hidden="true" />
                    )}
                    <span dir="ltr" class="font-mono">
                      {license}
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                class={chipClass(state.licenseOtherActive)}
                aria-pressed={state.licenseOtherActive}
                onClick={() => {
                  setState((previous) => ({
                    ...previous,
                    licenseOtherActive: !previous.licenseOtherActive,
                  }));
                  markTouched('license');
                }}
              >
                {state.licenseOtherActive && (
                  <Check size={12} strokeWidth={1.75} aria-hidden="true" />
                )}
                <span>مجوز دیگر</span>
              </button>
            </div>
            {state.licenseOtherActive && (
              <input
                type="text"
                class={`input font-mono ${
                  errorText('license') ? 'border-danger' : ''
                }`}
                dir="ltr"
                placeholder="مثلاً MIT"
                value={state.licenseOther}
                onInput={(event) =>
                  setState((previous) => ({
                    ...previous,
                    licenseOther: (event.target as HTMLInputElement).value,
                    licenseOtherActive: true,
                  }))
                }
                onBlur={() => markTouched('license')}
                aria-invalid={errorText('license') ? 'true' : undefined}
                aria-describedby={
                  errorText('license') ? errorDomId('license') : undefined
                }
              />
            )}
            {errorText('license') && (
              <p id={errorDomId('license')} class="text-xs text-danger">
                {errorText('license')}
              </p>
            )}
          </fieldset>
          <fieldset
            id={fieldDomId('platforms')}
            class="flex min-w-0 flex-col gap-2 border-0 p-0"
          >
            <legend class="mb-1 p-0 text-sm font-bold text-fg">پلتفرم‌ها</legend>
            <div class="flex flex-wrap gap-1.5">
              {platformOptions.map((option) => {
                const selected = state.platforms.includes(
                  option.value as Platform,
                );
                return (
                  <button
                    key={option.value}
                    type="button"
                    class={chipClass(selected)}
                    aria-pressed={selected}
                    onClick={() => {
                      setState((previous) => ({
                        ...previous,
                        platforms: toggleArrayValue(
                          previous.platforms,
                          option.value as Platform,
                        ),
                      }));
                      markTouched('platforms');
                    }}
                  >
                    {selected && (
                      <Check size={12} strokeWidth={1.75} aria-hidden="true" />
                    )}
                    <span dir="auto">{option.label}</span>
                  </button>
                );
              })}
            </div>
            {errorText('platforms') && (
              <p id={errorDomId('platforms')} class="text-xs text-danger">
                {errorText('platforms')}
              </p>
            )}
          </fieldset>
              <div class="flex flex-col gap-4">
          <SingleChoiceField
            fieldKey="persian_support"
            legend="پشتیبانی فارسی"
            options={persianSupportOptions}
            value={state.persianSupport}
            error={errorText('persian_support')}
            onChange={(value) => {
              setState((previous) => ({
                ...previous,
                persianSupport:
                  previous.persianSupport === value
                    ? 'unknown'
                    : (value as PersianSupport),
              }));
              markTouched('persian_support');
            }}
          />
          <SingleChoiceField
            fieldKey="works_in_iran"
            legend="کارکرد در ایران"
            options={worksInIranOptions}
            value={state.worksInIran}
            error={errorText('works_in_iran')}
            onChange={(value) => {
              setState((previous) => ({
                ...previous,
                worksInIran:
                  previous.worksInIran === value
                    ? 'unknown'
                    : (value as WorksInIran),
              }));
              markTouched('works_in_iran');
            }}
          />
          <SingleChoiceField
            fieldKey="iran_link"
            legend="ارتباط با ایران"
            options={iranLinkOptions}
            value={state.iranLink}
            error={errorText('iran_link')}
            onChange={(value) => {
              setState((previous) => ({
                ...previous,
                iranLink:
                  previous.iranLink === value
                    ? 'unknown'
                    : (value as IranLink),
              }));
              markTouched('iran_link');
            }}
          />
              </div>
              <div class="flex flex-col gap-4 border-t border-border pt-4">
              <fieldset
                id={fieldDomId('interfaces')}
                class="flex min-w-0 flex-col gap-2 border-0 p-0"
              >
                <legend class="mb-1 p-0 text-xs text-fg-muted">محیط‌ها</legend>
                <div class="flex flex-wrap gap-1.5">
                  {interfaceValues.map((value) => {
                    const selected = state.interfaces.includes(
                      value as Interface,
                    );
                    return (
                      <button
                        key={value}
                        type="button"
                        class={chipClass(selected)}
                        aria-pressed={selected}
                        onClick={() => {
                          setState((previous) => ({
                            ...previous,
                            interfaces: toggleArrayValue(
                              previous.interfaces,
                              value as Interface,
                            ),
                          }));
                          markTouched('interfaces');
                        }}
                      >
                        {selected && (
                          <Check
                            size={12}
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        )}
                        <span dir="auto">{interfaceLabels[value]}</span>
                      </button>
                    );
                  })}
                </div>
                {errorText('interfaces') && (
                  <p id={errorDomId('interfaces')} class="text-xs text-danger">
                    {errorText('interfaces')}
                  </p>
                )}
              </fieldset>

              <div id={fieldDomId('alternative_to')} class="flex flex-col gap-1.5">
                <label for="builder-alternatives" class="text-xs text-fg-muted">
                  جایگزین برای
                </label>
                <input
                  id="builder-alternatives"
                  type="text"
                  class={`input ${
                    errorText('alternative_to') ? 'border-danger' : ''
                  }`}
                  dir="auto"
                  placeholder="Evernote, Notion"
                  value={state.alternatives}
                  onInput={(event) =>
                    setState((previous) => ({
                      ...previous,
                      alternatives: (event.target as HTMLInputElement).value,
                    }))
                  }
                  onBlur={() => markTouched('alternative_to')}
                  aria-invalid={
                    errorText('alternative_to') ? 'true' : undefined
                  }
                  aria-describedby={
                    errorText('alternative_to')
                      ? errorDomId('alternative_to')
                      : undefined
                  }
                />
                <p class="text-xs text-fg-muted">نام‌ها را با ویرگول جدا کن.</p>
                {errorText('alternative_to') && (
                  <p id={errorDomId('alternative_to')} class="text-xs text-danger">
                    {errorText('alternative_to')}
                  </p>
                )}
              </div>
              </div>
          <div class="flex flex-col gap-3 border-t border-border pt-4">
            <h3 class="text-sm font-bold text-fg">
              پیوندها{' '}
              {genericLinkRows.length > 0 && (
                <span class="font-mono text-xs text-fg-muted">
                  ({toPersianDigits(genericLinkRows.length)})
                </span>
              )}
            </h3>
            <div class="flex flex-col gap-4">
              {genericLinkRows.length === 0 && (
                <p class="text-xs text-fg-muted">
                  هنوز پیوندی اضافه نشده است.
                </p>
              )}
              {genericLinkRows.map(({ row, index }, genericIndex) => {
                const typeKey = `links.${index}.type`;
                const urlKey = `links.${index}.url`;
                const typeId = `builder-link-${index}-type`;
                const urlId = `builder-link-${index}-url`;
                const rowNumber = toPersianDigits(genericIndex + 1);

                return (
                  <div
                    key={index}
                    class="flex flex-col gap-3 border-t border-border pt-4 first:border-t-0 first:pt-0"
                  >
                    <div class="flex items-center justify-between gap-2">
                      <h3 class="text-xs text-fg-muted">پیوند {rowNumber}</h3>
                      <button
                        type="button"
                        class="icon-btn h-7 w-7 hover:text-danger"
                        title={`حذف پیوند ${rowNumber}`}
                        aria-label={`حذف پیوند ${rowNumber}`}
                        onClick={() => {
                          setState((previous) => ({
                            ...previous,
                            links: previous.links.filter(
                              (_, rowIndex) => rowIndex !== index,
                            ),
                          }));
                          clearTouchedPrefix('links');
                        }}
                      >
                        <Trash2
                          size={15}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                    <div class="grid gap-3 sm:grid-cols-2">
                      <div id={fieldDomId(typeKey)} class="flex flex-col gap-1.5">
                        <label for={typeId} class="text-xs text-fg-muted">
                          نوع پیوند
                        </label>
                        <select
                          id={typeId}
                          class={`input ${
                            errorText(typeKey) ? 'border-danger' : ''
                          }`}
                          value={row.type}
                          onChange={(event) => {
                            updateLink(index, {
                              type: (event.target as HTMLSelectElement)
                                .value as LinkType | '',
                            });
                            markTouched(typeKey, urlKey);
                          }}
                          onBlur={() => markTouched(typeKey)}
                          aria-invalid={errorText(typeKey) ? 'true' : undefined}
                          aria-describedby={
                            errorText(typeKey) ? errorDomId(typeKey) : undefined
                          }
                        >
                          <option value="">انتخاب کن</option>
                          {genericLinkTypeValues.map((type) => (
                            <option key={type} value={type}>
                              {projectLinkLabels[type]}
                            </option>
                          ))}
                        </select>
                        {errorText(typeKey) && (
                          <p id={errorDomId(typeKey)} class="text-xs text-danger">
                            {errorText(typeKey)}
                          </p>
                        )}
                      </div>
                      <div id={fieldDomId(urlKey)} class="flex flex-col gap-1.5">
                        <label for={urlId} class="text-xs text-fg-muted">
                          لینک
                        </label>
                        <input
                          id={urlId}
                          type="url"
                          class={`input font-mono ${
                            errorText(urlKey) ? 'border-danger' : ''
                          }`}
                          dir="ltr"
                          placeholder={
                            row.type === 'telegram'
                              ? 'https://t.me/...'
                              : 'https://...'
                          }
                          value={row.url}
                          onInput={(event) =>
                            updateLink(index, {
                              url: (event.target as HTMLInputElement).value,
                            })
                          }
                          onBlur={() => markTouched(urlKey)}
                          aria-invalid={errorText(urlKey) ? 'true' : undefined}
                          aria-describedby={
                            errorText(urlKey) ? errorDomId(urlKey) : undefined
                          }
                        />
                        {errorText(urlKey) && (
                          <p id={errorDomId(urlKey)} class="text-xs text-danger">
                            {errorText(urlKey)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              <button
                type="button"
                class="btn-outline self-start"
                onClick={() =>
                  setState((previous) => ({
                    ...previous,
                    links: [...previous.links, createEmptyLinkRow()],
                  }))
                }
              >
                <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>افزودن پیوند</span>
              </button>
            </div>
          </div>
          <div class="flex flex-col gap-3 border-t border-border pt-4">
            <h3 class="text-sm font-bold text-fg">
              ویدیوها{' '}
              {state.videos.length > 0 && (
                <span class="font-mono text-xs text-fg-muted">
                  ({toPersianDigits(state.videos.length)})
                </span>
              )}
            </h3>
            <div class="flex flex-col gap-3">
              {state.videos.length === 0 && (
                <p class="text-xs text-fg-muted">
                  هنوز ویدیویی اضافه نشده است.
                </p>
              )}
              {state.videos.map((video, index) => {
                const videoKey = `videos.${index}`;
                const videoId = `builder-video-${index}`;
                const rowNumber = toPersianDigits(index + 1);

                return (
                  <div key={index} class="flex flex-col gap-1.5">
                    <div class="flex items-end gap-2">
                      <div
                        id={fieldDomId(videoKey)}
                        class="flex min-w-0 flex-1 flex-col gap-1.5"
                      >
                        <label for={videoId} class="text-xs text-fg-muted">
                          لینک ویدیو {rowNumber}
                        </label>
                        <input
                          id={videoId}
                          type="url"
                          class={`input font-mono ${
                            errorText(videoKey) ? 'border-danger' : ''
                          }`}
                          dir="ltr"
                          placeholder="https://www.youtube.com/watch?v=..."
                          value={video}
                          onInput={(event) =>
                            updateVideo(
                              index,
                              (event.target as HTMLInputElement).value,
                            )
                          }
                          onBlur={() => markTouched(videoKey)}
                          aria-invalid={
                            errorText(videoKey) ? 'true' : undefined
                          }
                          aria-describedby={
                            errorText(videoKey)
                              ? errorDomId(videoKey)
                              : undefined
                          }
                        />
                      </div>
                      <button
                        type="button"
                        class="icon-btn shrink-0 hover:text-danger"
                        title={`حذف ویدیو ${rowNumber}`}
                        aria-label={`حذف ویدیو ${rowNumber}`}
                        onClick={() => {
                          setState((previous) => ({
                            ...previous,
                            videos: previous.videos.filter(
                              (_, itemIndex) => itemIndex !== index,
                            ),
                          }));
                          clearTouchedPrefix('videos');
                        }}
                      >
                        <Trash2
                          size={15}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                    {errorText(videoKey) && (
                      <p id={errorDomId(videoKey)} class="text-xs text-danger">
                        {errorText(videoKey)}
                      </p>
                    )}
                  </div>
                );
              })}
              <p class="text-xs text-fg-muted">
                لینک استاندارد یوتیوب یا آپارات (watch URL).
              </p>
              <button
                type="button"
                class="btn-outline self-start"
                onClick={() =>
                  setState((previous) => ({
                    ...previous,
                    videos: [...previous.videos, ''],
                  }))
                }
              >
                <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>افزودن ویدیو</span>
              </button>
            </div>
          </div>
          <div class="flex flex-col gap-3 border-t border-border pt-4">
            <h3 class="text-sm font-bold text-fg">نیاز به حمایت</h3>
            <div class="flex flex-col gap-4">
              <label class="flex w-fit cursor-pointer items-center gap-2 text-sm text-fg">
                <input
                  type="checkbox"
                  class="h-4 w-4 accent-accent"
                  checked={state.needsSupport}
                  onChange={(event) => {
                    const checked = (event.target as HTMLInputElement).checked;
                    setState((previous) => ({
                      ...previous,
                      needsSupport: checked,
                    }));
                    if (checked) markTouched('support_note');
                  }}
                />
                <span>این پروژه به حمایت نیاز دارد (needs_support)</span>
              </label>
              <div
                id={fieldDomId('support_note')}
                class="flex flex-col gap-1.5"
              >
                <label
                  for="builder-support-note"
                  class="text-xs text-fg-muted"
                >
                  توضیح نیاز به حمایت (support_note)
                </label>
                <textarea
                  id="builder-support-note"
                  rows={2}
                  class={`input resize-y ${
                    errorText('support_note') ? 'border-danger' : ''
                  }`}
                  dir="auto"
                  placeholder="چه نوع حمایتی لازم است؟"
                  value={state.supportNote}
                  onInput={(event) =>
                    setState((previous) => ({
                      ...previous,
                      supportNote: (event.target as HTMLTextAreaElement).value,
                    }))
                  }
                  onBlur={() => markTouched('support_note')}
                  aria-invalid={errorText('support_note') ? 'true' : undefined}
                  aria-describedby={
                    errorText('support_note')
                      ? errorDomId('support_note')
                      : undefined
                  }
                />
                {errorText('support_note') && (
                  <p id={errorDomId('support_note')} class="text-xs text-danger">
                    {errorText('support_note')}
                  </p>
                )}
              </div>
              <div id={fieldDomId('support_url')} class="flex flex-col gap-1.5">
                <label for="builder-support-url" class="text-xs text-fg-muted">
                  لینک حمایت (support_url)
                </label>
                <input
                  id="builder-support-url"
                  type="url"
                  class={`input font-mono ${
                    errorText('support_url') ? 'border-danger' : ''
                  }`}
                  dir="ltr"
                  placeholder="https://github.com/owner/repo/issues/..."
                  value={state.supportUrl}
                  onInput={(event) =>
                    setState((previous) => ({
                      ...previous,
                      supportUrl: (event.target as HTMLInputElement).value,
                    }))
                  }
                  onBlur={() => markTouched('support_url')}
                  aria-invalid={errorText('support_url') ? 'true' : undefined}
                  aria-describedby={
                    errorText('support_url')
                      ? errorDomId('support_url')
                      : undefined
                  }
                />
                {errorText('support_url') && (
                  <p id={errorDomId('support_url')} class="text-xs text-danger">
                    {errorText('support_url')}
                  </p>
                )}
              </div>
            </div>
          </div>
            </div>
          </details>
        </div>
        <div class="flex flex-col gap-3 border-t border-border pt-5">
          {!validation.valid && validation.issues.length > 0 && (
            <div class="flex flex-col gap-2">
              <p class="text-xs text-fg-muted">
                برای فعال شدن کپی، دانلود و ارسال، این موارد را کامل کن:
              </p>
              <div class="flex flex-wrap gap-1.5">
                {validation.issues.map((issue) => (
                  <button
                    key={issue.key}
                    type="button"
                    class="inline-flex items-center rounded-sm border border-border bg-canvas px-2 py-0.5 text-xs text-fg transition-colors hover:border-border-strong hover:bg-surface-hover"
                    title={issue.message}
                    onClick={() => goToField(issue)}
                  >
                    {issue.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div class="flex flex-wrap items-center gap-2">
            <CopyTextButton
              text={validation.yaml}
              label="کپی YAML"
              variant="accent"
              disabled={!validation.valid}
            />
            <button
              type="button"
              class="btn-outline disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!validation.valid}
              onClick={downloadYaml}
            >
              <Download size={14} strokeWidth={1.75} aria-hidden="true" />
              <span>دانلود .yml</span>
            </button>
            {repoConfigured &&
              (issueHref ? (
                <a
                  href={issueHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  class="btn-outline"
                >
                  <GithubMark size={14} />
                  <span>باز کردن Issue در گیت‌هاب</span>
                </a>
              ) : (
                <button
                  type="button"
                  class="btn-outline disabled:cursor-not-allowed disabled:opacity-50"
                  disabled
                >
                  <GithubMark size={14} />
                  <span>باز کردن Issue در گیت‌هاب</span>
                </button>
              ))}
            <button
              type="button"
              class="btn-outline ms-auto disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!hasAnyContent}
              onClick={clearAll}
            >
              <Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />
              <span>پاک کردن</span>
            </button>
          </div>

          {repoConfigured && issueTooLong && (
            <p class="flex items-start gap-1.5 text-xs text-warning">
              <TriangleAlert
                size={14}
                strokeWidth={1.75}
                class="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <span>
                YAML برای ارسال در لینک Issue طولانی است؛ از کپی یا دانلود
                استفاده کن.
              </span>
            </p>
          )}

          {hydrated && hasAnyContent && (
            <p class="text-xs text-fg-muted">
              پیش‌نویس در همین مرورگر ذخیره می‌شود.
            </p>
          )}
        </div>
      </div>
      <aside class="flex min-w-0 flex-col gap-3 lg:sticky lg:top-6 lg:col-span-2 lg:self-start">
        <h2 class="text-sm font-bold text-fg">پیش‌نمایش زنده</h2>
        {hasAnyContent ? (
          <>
            <ProjectCard
              project={previewProject}
              taxonomy={taxonomy}
              topicLabels={topicLabels}
              persianSupportLabels={persianSupportLabels}
              preview
            />
            <details class="border-t border-border pt-3">
              <summary class="cursor-pointer select-none text-xs text-fg-muted">
                نمایش YAML
              </summary>
              <div class="mt-2 flex flex-col gap-2">
                <span class="font-mono text-xs text-fg-muted" dir="ltr">
                  {builderFileName(validation.slug)}
                </span>
                <pre
                  dir="ltr"
                  class="max-h-80 overflow-auto rounded-md border border-border bg-surface-2 p-3 text-start font-mono text-xs text-fg"
                >
                  {validation.yaml}
                </pre>
              </div>
            </details>
          </>
        ) : (
          <p class="rounded-lg border border-border bg-surface px-4 py-6 text-center text-sm text-fg-muted">
            با پر کردن فرم، کارت پروژه و YAML اینجا نمایش داده می‌شود.
          </p>
        )}
      </aside>
    </div>
  );
}

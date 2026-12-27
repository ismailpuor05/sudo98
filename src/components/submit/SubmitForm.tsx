import { useRef, useState } from 'preact/hooks';
import { FilePenLine, LoaderCircle, TriangleAlert } from 'lucide-preact';
import CopyTextButton from '../CopyTextButton';
import GithubMark from '../icons/GithubMark';
import {
  buildAiPrompt,
  buildIssueUrl,
  isIssueUrlTooLong,
  type SubmitPromptReference,
} from '../../lib/submit';
import type { OpenInBuilderResult } from '../../lib/submit-builder';

interface Props {
  /** PUBLIC_REPO_URL from build env; null switches step 3 to copy-only. */
  repoUrl: string | null;
  template: SubmitPromptReference['template'];
  packageManagers: readonly string[];
  /** Parse YAML and open it in the manual builder tab. */
  onOpenInBuilder: (
    rawYaml: string,
    overwrite: boolean,
  ) => Promise<OpenInBuilderResult>;
}

/** Three-step submit flow: copy an AI prompt, paste YAML, send or copy it. */
export default function SubmitForm({
  repoUrl,
  template,
  packageManagers,
  onOpenInBuilder,
}: Props) {
  const [repo, setRepo] = useState('');
  const [yaml, setYaml] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmingOverwrite, setConfirmingOverwrite] = useState(false);
  const [importing, setImporting] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const retryOverwriteRef = useRef(false);

  const prompt = buildAiPrompt(repo, { template, packageManagers });
  const issueUrl = buildIssueUrl(yaml, repoUrl);
  const issueTooLong = isIssueUrlTooLong(issueUrl);
  const hasYaml = yaml.trim().length > 0;
  const repoConfigured = Boolean(repoUrl?.trim());

  const handleOpenInBuilder = async (overwrite: boolean) => {
    retryOverwriteRef.current = overwrite;
    setImporting(true);
    setImportError(null);
    setLoadFailed(false);
    try {
      const result = await onOpenInBuilder(yaml, overwrite);
      if (result.status === 'error') {
        setImportError(result.error);
        setConfirmingOverwrite(false);
        return;
      }
      if (result.status === 'confirm-overwrite') {
        setImportError(null);
        setConfirmingOverwrite(true);
        return;
      }
      setImportError(null);
      setConfirmingOverwrite(false);
    } catch {
      setConfirmingOverwrite(false);
      setLoadFailed(true);
    } finally {
      setImporting(false);
    }
  };

  return (
    <ol class="flex w-full list-none flex-col items-center gap-6 p-0">
      <li class="flex w-full flex-col items-center gap-3 border-t border-border pt-6">
        <label class="flex w-full max-w-xl flex-col items-center gap-2">
          <span class="text-base font-bold text-fg">
            ۱. لینک مخزن پروژه <span class="font-normal text-fg-muted">(اختیاری)</span>
          </span>
          <input
            type="url"
            class="input text-center font-mono"
            dir="ltr"
            placeholder="https://github.com/owner/repo"
            value={repo}
            onInput={(event) => setRepo((event.target as HTMLInputElement).value)}
          />
        </label>
        <CopyTextButton
          text={prompt}
          label="کپی دستور برای هوش مصنوعی"
          variant="accent"
          prominent
        />
      </li>

      <li class="flex w-full flex-col items-center gap-2 border-t border-border pt-6">
        <p class="text-base font-bold text-fg">
          ۲. دستور را به ChatGPT یا DeepSeek بده.
        </p>
      </li>

      <li class="flex w-full flex-col items-center gap-3 border-t border-border pt-6">
        <label class="flex w-full max-w-xl flex-col items-center gap-2">
          <span class="text-base font-bold text-fg">۳. YAML را اینجا بچسبان</span>
          <textarea
            class="input min-h-56 w-full resize-y text-start font-mono text-xs"
            dir="ltr"
            spellcheck={false}
            placeholder={'name: ...\nsummary: ...\nrepo: https://github.com/owner/repo'}
            value={yaml}
            onInput={(event) => {
              setYaml((event.target as HTMLTextAreaElement).value);
              setImportError(null);
              setLoadFailed(false);
              setConfirmingOverwrite(false);
            }}
          />
        </label>

        <div class="flex flex-wrap items-center justify-center gap-2">
          {repoConfigured ? (
            <>
              {issueUrl && !issueTooLong ? (
                <a
                  href={issueUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  class="btn-accent"
                >
                  <GithubMark size={15} />
                  <span>ارسال به‌عنوان Issue در گیت‌هاب</span>
                </a>
              ) : (
                <button
                  type="button"
                  class="btn-accent disabled:cursor-not-allowed disabled:opacity-50"
                  disabled
                >
                  <GithubMark size={15} />
                  <span>ارسال به‌عنوان Issue در گیت‌هاب</span>
                </button>
              )}
              {issueTooLong && hasYaml && (
                <CopyTextButton text={yaml} label="کپی YAML" />
              )}
            </>
          ) : (
            <CopyTextButton text={yaml} label="کپی YAML" disabled={!hasYaml} />
          )}
          <button
            type="button"
            class="btn-outline disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!hasYaml || importing}
            onClick={() => {
              void handleOpenInBuilder(false);
            }}
          >
            <FilePenLine size={14} strokeWidth={1.75} aria-hidden="true" />
            <span>باز کردن در فرم</span>
          </button>
        </div>

        {importing && (
          <p
            role="status"
            class="flex items-center gap-1.5 text-xs text-fg-muted"
          >
            <LoaderCircle
              size={14}
              strokeWidth={1.75}
              class="animate-spin"
              aria-hidden="true"
            />
            <span dir="auto">در حال بارگذاری فرم…</span>
          </p>
        )}

        {loadFailed && (
          <div
            role="alert"
            class="flex max-w-xl flex-wrap items-center justify-center gap-2 text-xs text-danger"
          >
            <span dir="auto">بارگذاری ابزار ساخت دستی ناموفق بود.</span>
            <button
              type="button"
              class="btn-outline"
              onClick={() => {
                void handleOpenInBuilder(retryOverwriteRef.current);
              }}
            >
              تلاش دوباره
            </button>
          </div>
        )}

        {repoConfigured && issueTooLong && (
          <p class="flex max-w-xl items-start gap-1.5 text-xs text-warning">
            <TriangleAlert
              size={14}
              strokeWidth={1.75}
              class="mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <span>
              لینک Issue برای این حجم YAML طولانی است؛ فایل را کپی کن و مستقیم
              در گیت‌هاب بچسبان.
            </span>
          </p>
        )}

        {importError && (
          <p
            role="alert"
            class="flex max-w-xl items-start gap-1.5 text-xs text-danger"
          >
            <TriangleAlert
              size={14}
              strokeWidth={1.75}
              class="mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <span dir="auto">{importError}</span>
          </p>
        )}

        {confirmingOverwrite && (
          <div class="flex max-w-xl flex-col gap-2 border-s-2 border-warning ps-3 text-start text-xs text-warning">
            <p dir="auto">
              در فرم دستی از قبل پیش‌نویس/محتوایی ذخیره شده است؛ باز کردن این
              YAML آن را جایگزین می‌کند.
            </p>
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                class="btn-outline hover:border-danger hover:text-danger disabled:cursor-not-allowed disabled:opacity-50"
                disabled={importing}
                onClick={() => {
                  void handleOpenInBuilder(true);
                }}
              >
                جایگزین کردن
              </button>
              <button
                type="button"
                class="btn-outline"
                onClick={() => setConfirmingOverwrite(false)}
              >
                انصراف
              </button>
            </div>
          </div>
        )}
      </li>
    </ol>
  );
}

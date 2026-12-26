import { useMemo, useState } from 'preact/hooks';
import CopyTextButton from '../CopyTextButton';
import GithubMark from '../icons/GithubMark';
import {
  buildIssueUrl,
  buildSubmissionDraft,
  buildSubmissionPreview,
  emptySubmitForm,
  iranLinkChoices,
  persianSupportChoices,
  worksInIranChoices,
  type SubmitFormValues,
} from '../../lib/submit';

interface Props {
  /** PUBLIC_REPO_URL from build env; null hides the direct Issue button. */
  repoUrl: string | null;
}

/**
 * Lightweight client form for path 1: build a copyable Markdown/YAML draft and,
 * only when PUBLIC_REPO_URL is configured, a prefilled GitHub Issue URL.
 */
export default function SubmitForm({ repoUrl }: Props) {
  const [values, setValues] = useState<SubmitFormValues>(emptySubmitForm);

  function update<K extends keyof SubmitFormValues>(key: K, value: SubmitFormValues[K]) {
    setValues((previous) => ({ ...previous, [key]: value }));
  }

  const draft = useMemo(() => buildSubmissionDraft(values), [values]);
  const preview = useMemo(() => buildSubmissionPreview(values), [values]);
  const issueUrl = useMemo(() => buildIssueUrl(values, repoUrl), [values, repoUrl]);

  return (
    <form
      class="flex flex-col gap-4"
      onSubmit={(event) => event.preventDefault()}
    >
      <div class="grid gap-3 sm:grid-cols-2">
        <label class="flex min-w-0 flex-col gap-1">
          <span class="text-xs text-fg-muted">نام پروژه</span>
          <input
            type="text"
            class="input"
            dir="auto"
            placeholder="Hazm"
            value={values.name}
            onInput={(event) => update('name', (event.target as HTMLInputElement).value)}
          />
        </label>

        <label class="flex min-w-0 flex-col gap-1">
          <span class="text-xs text-fg-muted">لینک ریپوی گیت‌هاب</span>
          <input
            type="url"
            class="input font-mono"
            dir="ltr"
            placeholder="https://github.com/owner/repo"
            value={values.repo}
            onInput={(event) => update('repo', (event.target as HTMLInputElement).value)}
          />
        </label>
      </div>

      <label class="flex min-w-0 flex-col gap-1">
        <span class="text-xs text-fg-muted">توضیح کوتاه</span>
        <input
          type="text"
          class="input"
          dir="auto"
          placeholder="یک یا دو جملهٔ واقعی دربارهٔ پروژه"
          value={values.summary}
          onInput={(event) => update('summary', (event.target as HTMLInputElement).value)}
        />
      </label>

      <div class="grid gap-3 sm:grid-cols-3">
        <label class="flex min-w-0 flex-col gap-1">
          <span class="text-xs text-fg-muted">ارتباط با ایران</span>
          <select
            class="input"
            value={values.iran_link}
            onChange={(event) =>
              update('iran_link', (event.target as HTMLSelectElement).value as SubmitFormValues['iran_link'])
            }
          >
            {iranLinkChoices.map((choice) => (
              <option key={choice.value} value={choice.value}>
                {choice.label}
              </option>
            ))}
          </select>
        </label>

        <label class="flex min-w-0 flex-col gap-1">
          <span class="text-xs text-fg-muted">پشتیبانی فارسی</span>
          <select
            class="input"
            value={values.persian_support}
            onChange={(event) =>
              update(
                'persian_support',
                (event.target as HTMLSelectElement).value as SubmitFormValues['persian_support'],
              )
            }
          >
            {persianSupportChoices.map((choice) => (
              <option key={choice.value} value={choice.value}>
                {choice.label}
              </option>
            ))}
          </select>
        </label>

        <label class="flex min-w-0 flex-col gap-1">
          <span class="text-xs text-fg-muted">کارکرد در ایران</span>
          <select
            class="input"
            value={values.works_in_iran}
            onChange={(event) =>
              update(
                'works_in_iran',
                (event.target as HTMLSelectElement).value as SubmitFormValues['works_in_iran'],
              )
            }
          >
            {worksInIranChoices.map((choice) => (
              <option key={choice.value} value={choice.value}>
                {choice.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div class="grid gap-3 sm:grid-cols-2">
        <label class="flex min-w-0 flex-col gap-1">
          <span class="text-xs text-fg-muted">دسته‌ها</span>
          <input
            type="text"
            class="input"
            dir="auto"
            placeholder="persian, nlp"
            value={values.topics}
            onInput={(event) => update('topics', (event.target as HTMLInputElement).value)}
          />
          <span class="text-xs text-fg-muted">با ویرگول جدا کن.</span>
        </label>

        <label class="flex min-w-0 flex-col gap-1">
          <span class="text-xs text-fg-muted">یادداشت</span>
          <textarea
            class="input min-h-20 resize-y"
            dir="auto"
            placeholder="هر نکتهٔ قابل‌راستی‌آزمایی دیگر"
            value={values.note}
            onInput={(event) => update('note', (event.target as HTMLTextAreaElement).value)}
          />
        </label>
      </div>

      <div class="flex flex-col gap-2.5 border-t border-border pt-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-sm font-bold text-fg">پیش‌نویس آماده</h3>
          <div class="flex flex-wrap items-center gap-2">
            <CopyTextButton text={draft} label="کپی پیش‌نویس" />
            {issueUrl && (
              <a
                href={issueUrl}
                target="_blank"
                rel="noopener noreferrer"
                class="btn-accent"
              >
                <GithubMark size={15} />
                <span>
                  باز کردن <bdi dir="ltr">Issue</bdi> در گیت‌هاب
                </span>
              </a>
            )}
          </div>
        </div>

        <pre
          dir="ltr"
          class="overflow-x-auto whitespace-pre-wrap rounded-md border border-border bg-canvas p-3 text-start font-mono text-xs text-fg"
          aria-label="فیلدهای پیش‌نویس پروژه"
        >{preview}</pre>

        {!issueUrl && (
          <p class="text-xs text-fg-muted">
            ارسال مستقیم <bdi dir="ltr">Issue</bdi> در این ساخت فعال نیست؛ می‌توانی
            پیش‌نویس بالا را کپی کنی.
          </p>
        )}
      </div>
    </form>
  );
}

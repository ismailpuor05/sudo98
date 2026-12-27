import { useState } from 'preact/hooks';
import { TriangleAlert } from 'lucide-preact';
import CopyTextButton from '../CopyTextButton';
import GithubMark from '../icons/GithubMark';
import {
  buildAiPrompt,
  buildIssueUrl,
  isIssueUrlTooLong,
  type SubmitPromptReference,
} from '../../lib/submit';

interface Props {
  /** PUBLIC_REPO_URL from build env; null switches step 3 to copy-only. */
  repoUrl: string | null;
  template: SubmitPromptReference['template'];
  packageManagers: readonly string[];
}

/** Three-step submit flow: copy an AI prompt, paste YAML, send or copy it. */
export default function SubmitForm({ repoUrl, template, packageManagers }: Props) {
  const [repo, setRepo] = useState('');
  const [yaml, setYaml] = useState('');

  const prompt = buildAiPrompt(repo, { template, packageManagers });
  const issueUrl = buildIssueUrl(yaml, repoUrl);
  const issueTooLong = isIssueUrlTooLong(issueUrl);
  const hasYaml = yaml.trim().length > 0;
  const repoConfigured = Boolean(repoUrl?.trim());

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
            onInput={(event) => setYaml((event.target as HTMLTextAreaElement).value)}
          />
        </label>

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
            {issueTooLong && (
              <>
                <p class="flex max-w-xl items-start gap-1.5 text-xs text-warning">
                  <TriangleAlert
                    size={14}
                    strokeWidth={1.75}
                    class="mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    لینک Issue برای این حجم YAML طولانی است؛ فایل را کپی کن و
                    مستقیم در گیت‌هاب بچسبان.
                  </span>
                </p>
                {hasYaml && <CopyTextButton text={yaml} label="کپی YAML" />}
              </>
            )}
          </>
        ) : (
          <CopyTextButton text={yaml} label="کپی YAML" disabled={!hasYaml} />
        )}
      </li>
    </ol>
  );
}

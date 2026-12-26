// Pure helpers for the /submit form: structured draft generation and safe
// prefilled GitHub Issue URLs. No DOM or Astro imports so Node tests can load it.

import type { IranLink, PersianSupport, WorksInIran } from './types';

export interface SubmitFormValues {
  name: string;
  repo: string;
  summary: string;
  iran_link: IranLink;
  persian_support: PersianSupport;
  works_in_iran: WorksInIran;
  /** Comma-separated topic ids, e.g. "persian, nlp". */
  topics: string;
  note: string;
}

export const emptySubmitForm: SubmitFormValues = {
  name: '',
  repo: '',
  summary: '',
  iran_link: 'unknown',
  persian_support: 'unknown',
  works_in_iran: 'unknown',
  topics: '',
  note: '',
};

export const iranLinkChoices: readonly { value: IranLink; label: string }[] = [
  { value: 'iranian_made', label: 'ساخته‌شده در ایران' },
  { value: 'iranian_contributors', label: 'مشارکت‌کنندگان ایرانی' },
  { value: 'serves_iranians', label: 'برای کاربران ایرانی' },
  { value: 'general', label: 'عمومی' },
  { value: 'unknown', label: 'نامشخص' },
];

export const persianSupportChoices: readonly { value: PersianSupport; label: string }[] = [
  { value: 'full', label: 'کامل' },
  { value: 'partial', label: 'نسبی' },
  { value: 'none', label: 'ندارد' },
  { value: 'unknown', label: 'نامشخص' },
];

export const worksInIranChoices: readonly { value: WorksInIran; label: string }[] = [
  { value: 'yes', label: 'بله' },
  { value: 'no', label: 'خیر' },
  { value: 'unknown', label: 'نامشخص' },
];

/** Split a comma / Persian-comma / newline separated topic list and dedupe. */
export function parseTopics(raw: string): string[] {
  const seen = new Set<string>();
  const topics: string[] = [];

  for (const part of raw.split(/[,،\n]/)) {
    const topic = part.trim();
    if (topic && !seen.has(topic)) {
      seen.add(topic);
      topics.push(topic);
    }
  }

  return topics;
}

/** JSON-style double-quoted YAML scalar, escaping quotes and newlines safely. */
function yamlString(value: string): string {
  return JSON.stringify(value);
}

function submissionYamlFields(values: SubmitFormValues): string[] {
  const topics = parseTopics(values.topics);
  return [
    `name: ${yamlString(values.name.trim())}`,
    `repo: ${yamlString(values.repo.trim())}`,
    `summary: ${yamlString(values.summary.trim())}`,
    `iran_link: ${values.iran_link}`,
    `persian_support: ${values.persian_support}`,
    `works_in_iran: ${yamlString(values.works_in_iran)}`,
    `topics: [${topics.map(yamlString).join(', ')}]`,
  ];
}

/** YAML fields only, shown in the live preview without Markdown fences/headings. */
export function buildSubmissionPreview(values: SubmitFormValues): string {
  return submissionYamlFields(values).join('\n');
}

/** Structured Markdown + YAML draft copied from the form or used as Issue body. */
export function buildSubmissionDraft(values: SubmitFormValues): string {
  const lines = [
    '## پیش‌نویس پروژهٔ sudo98',
    '',
    '```yaml',
    ...submissionYamlFields(values),
    '```',
  ];

  const note = values.note.trim();
  if (note) {
    lines.push('', '### یادداشت', '', note);
  }

  return lines.join('\n');
}

/**
 * Prefilled GitHub Issue URL. Returns null when PUBLIC_REPO_URL is unset so
 * the UI can hide the GitHub button instead of inventing a repository.
 */
export function buildIssueUrl(
  values: SubmitFormValues,
  repoUrl: string | null | undefined,
): string | null {
  const base = repoUrl?.trim().replace(/\/+$/, '');
  if (!base) return null;

  const name = values.name.trim() || 'پروژهٔ جدید';
  const params = new URLSearchParams({
    title: `پیشنهاد پروژه: ${name}`,
    body: buildSubmissionDraft(values),
  });

  return `${base}/issues/new?${params.toString()}`;
}

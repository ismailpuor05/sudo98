// Pure helpers for the /submit page: AI prompt + safe prefilled GitHub Issue
// URLs. No DOM or Astro imports so Node tests can load it.

import {
  categoryValues,
  installOsValues,
  interfaceValues,
  iranLinkValues,
  linkTypeValues,
  persianSupportValues,
  platformValues,
  storeLinkTypeValues,
  worksInIranValues,
} from './types.ts';
import type { Taxonomy } from './types.ts';

/** Package-manager ids from the real taxonomy file (no hand-kept copy). */
export function packageManagerIds(taxonomy: Pick<Taxonomy, 'groups'>): string[] {
  return (
    taxonomy.groups
      .find((group) => group.id === 'package-managers')
      ?.nodes.map((node) => node.id) ?? []
  );
}

export interface SubmitPromptReference {
  /** Full contents of docs/project-template.yml, read at build time. */
  template: string;
  /** Package-manager ids read from src/data/taxonomy.yml at build time. */
  packageManagers: readonly string[];
}

/** Allowed enum values, generated from the same constants the schema uses. */
export function buildAllowedValuesText(packageManagers: readonly string[]): string {
  const known = (values: readonly string[]) => values.filter((value) => value !== 'unknown');
  const worksInIran = known(worksInIranValues)
    .map((value) => JSON.stringify(value))
    .join(' | ');

  return [
    `category: ${categoryValues.join(' | ')}`,
    `platforms: ${platformValues.join(' | ')}`,
    `interfaces: ${interfaceValues.join(' | ')}`,
    `links[].type: ${linkTypeValues.join(' | ')}`,
    `links[].store types (https official domains only): ${storeLinkTypeValues.join(' | ')}`,
    `installs[].manager: ${packageManagers.join(' | ')}`,
    `installs[].os: ${installOsValues.join(' | ')}`,
    `persian_support: ${known(persianSupportValues).join(' | ')}`,
    `works_in_iran: ${worksInIran}`,
    `iran_link: ${known(iranLinkValues).join(' | ')}`,
  ].join('\n');
}

/**
 * Single copyable prompt for an AI assistant. The template and allowed values
 * are passed in from real repository files instead of being duplicated here.
 */
export function buildAiPrompt(repo: string, reference: SubmitPromptReference): string {
  const repoLink = repo.trim();

  return [
    'یک فایل YAML برای ثبت پروژه در sudo98 بساز.',
    '',
    `لینک مخزن پروژه: ${repoLink || '(لینک وارد نشده است)'}`,
    '',
    'قواعد:',
    '- فقط از حقایقی استفاده کن که در مخزن پروژه یا مستندات رسمی آن پیدا می‌شود.',
    '- خلاصه (summary) را به زبان فارسی بنویس.',
    '- تعداد ستاره، نسخه‌ها، مجوز و دستورهای نصب را هرگز حدس نزن یا نساز.',
    '- فقط فیلدهای قالب را بنویس؛ همهٔ فیلدها به‌جز name، summary، repo و category اختیاری‌اند. دسته (category) را دقیقاً یکی از مقادیر مجاز انتخاب کن. فیلدهای اختیاری را اگر مقدار قطعی‌شان را نمی‌دانی حذف کن؛ هرگز unknown یا مقدار خالی ننویس.',
    '- tags اختیاری است: فهرست تگ‌های آزاد انگلیسی، lowercase و kebab-case (مثل developer-tools)؛ تگ تکراری ننویس. این aliasها را به شکل کانونیک بنویس: persian → farsi، command-line → cli، terminal-ui → tui.',
    `- لینک‌ها حداکثر یکی از هر نوع باشند؛ لینک تلگرام فقط https://t.me/... و لینک‌های استور فقط https روی دامنهٔ رسمی باشند: ${storeLinkTypeValues.join(' | ')}.`,
    '- هر دستور نصب باید manager، command و حداقل یک os داشته باشد؛ حداکثر یک دستور primary: true باشد. برای manager: script، script_url اجباری است. دستورهای جایگزین یک تب با tab مشترک و label کوتاه (انگلیسی) نوشته شوند؛ guide_label و guide_url فقط با هم بیایند.',
    '- videos فقط لینک استاندارد watch یوتیوب یا آپارات باشد.',
    '- needs_support فقط وقتی true باشد که واقعاً نیاز به حمایت مستند است؛ در آن صورت support_note اجباری است و support_url باید لینک معتبر http/https باشد.',
    '- اگر نتوانستی لینک را باز کنی یا به مخزن دسترسی نداشتی، به‌جای حدس زدن از کاربر README پروژه را بخواه.',
    '- خروجی فقط یک فایل YAML مطابق قالب و مقادیر مجاز زیر باشد.',
    '',
    'مقادیر مجاز:',
    buildAllowedValuesText(reference.packageManagers),
    '',
    'قالب کامل docs/project-template.yml:',
    '```yaml',
    reference.template.trimEnd(),
    '```',
  ].join('\n');
}

/** GitHub rejects URLs longer than about 8 KiB; warn before opening one. */
export const MAX_ISSUE_URL_LENGTH = 8192;

export function isIssueUrlTooLong(url: string | null | undefined): boolean {
  return Boolean(url) && (url as string).length > MAX_ISSUE_URL_LENGTH;
}

/**
 * Prefilled GitHub Issue URL with the pasted YAML as the body. Returns null
 * when the public repo is unset or the YAML is empty.
 */
export function buildIssueUrl(
  yamlText: string,
  repoUrl: string | null | undefined,
): string | null {
  const base = repoUrl?.trim().replace(/\/+$/, '');
  const body = yamlText.trim();
  if (!base || !body) return null;

  const params = new URLSearchParams({
    title: 'پیشنهاد پروژه برای sudo98',
    body,
  });

  return `${base}/issues/new?${params.toString()}`;
}

// Pure helpers for the simplified manual YAML builder on /submit. Form state
// is the only source: state -> raw object (empty/unknown values omitted) ->
// YAML, validated by the same projectSchema used by the content collection.
// No DOM/Astro imports so Node tests can load it directly.

import { dump, load } from 'js-yaml';
import { projectSchema } from './schemas.ts';
import { normalizeTag } from './tags.ts';
import {
  isStoreLinkType,
  projectLinkLabels,
  storeLinkUrlHints,
} from './project-links.ts';
import {
  categoryValues,
  installOsValues,
  interfaceValues,
  iranLinkValues,
  linkTypeValues,
  persianSupportValues,
  platformValues,
  worksInIranValues,
  type Category,
  type InstallOs,
  type Interface,
  type IranLink,
  type LinkType,
  type PersianSupport,
  type Platform,
  type Project,
  type ProjectData,
  type WorksInIran,
} from './types.ts';

export const BUILDER_DRAFT_KEY = 'sudo98-submit-builder';
export { MAX_ISSUE_URL_LENGTH, isIssueUrlTooLong } from './submit.ts';

export interface InstallRow {
  manager: string;
  command: string;
  primary: boolean;
  os: InstallOs[];
  tab: string;
  label: string;
  scriptUrl: string;
  guideLabel: string;
  guideUrl: string;
}

export interface LinkRow {
  type: LinkType | '';
  url: string;
}

export interface BuilderState {
  name: string;
  slug: string;
  summary: string;
  repo: string;
  license: string;
  licenseOther: string;
  licenseOtherActive: boolean;
  platforms: Platform[];
  category: Category | '';
  tags: string[];
  interfaces: Interface[];
  alternatives: string;
  installs: InstallRow[];
  links: LinkRow[];
  videos: string[];
  persianSupport: PersianSupport;
  worksInIran: WorksInIran;
  iranLink: IranLink;
  needsSupport: boolean;
  supportNote: string;
  supportUrl: string;
}

export interface ExistingProjectRef {
  slug: string;
  name: string;
  repo: string;
}

export interface BuilderImportRequest {
  id: number;
  state: BuilderState;
  unknownKeys: string[];
}

export interface BuilderImportFailure {
  ok: false;
  error: string;
  line: number | null;
}

export interface BuilderImportSuccess {
  ok: true;
  state: BuilderState;
  unknownKeys: string[];
}

export type BuilderImportResult = BuilderImportFailure | BuilderImportSuccess;

export type OpenInBuilderResult =
  | { status: 'opened' }
  | { status: 'confirm-overwrite' }
  | { status: 'error'; error: string; line: number | null };

export interface FieldIssue {
  key: string;
  label: string;
  message: string;
  section: 'extras' | null;
}

export interface BuilderValidation {
  slug: string;
  slugError: string | null;
  raw: Record<string, unknown>;
  yaml: string;
  valid: boolean;
  errors: Record<string, string>;
  issues: FieldIssue[];
  data: ProjectData | null;
}

export function createEmptyInstallRow(): InstallRow {
  return {
    manager: '',
    command: '',
    primary: false,
    os: [],
    tab: '',
    label: '',
    scriptUrl: '',
    guideLabel: '',
    guideUrl: '',
  };
}

export function createEmptyLinkRow(): LinkRow {
  return { type: '', url: '' };
}

export interface BuilderInstallGroup {
  key: string;
  /** Indices into BuilderState.installs, preserving authored order. */
  indices: number[];
}

/** Group install rows sharing an explicit tab key; others stay single rows. */
export function groupBuilderInstalls(installs: readonly InstallRow[]): BuilderInstallGroup[] {
  const groups: BuilderInstallGroup[] = [];
  const byTab = new Map<string, BuilderInstallGroup>();

  installs.forEach((row, index) => {
    const tab = row.tab.trim();
    if (tab) {
      const existing = byTab.get(tab);
      if (existing) {
        existing.indices.push(index);
        return;
      }
      const group = { key: `tab:${tab}`, indices: [index] };
      byTab.set(tab, group);
      groups.push(group);
      return;
    }
    groups.push({ key: `row:${index}`, indices: [index] });
  });

  return groups;
}

function nextTabKey(
  installs: readonly InstallRow[],
  firstIndex: number,
  manager: string,
): string {
  const used = new Set(
    installs
      .filter((_, index) => index !== firstIndex)
      .map((row) => row.tab.trim())
      .filter(Boolean),
  );
  const base = manager.trim() || 'command';
  let candidate = base;
  let suffix = 2;
  while (used.has(candidate)) candidate = `${base}-${suffix++}`;
  return candidate;
}

/**
 * Add a second command beside a single install using the existing `tab`
 * field so both render in one tab with separate comments/copy buttons.
 * Returns null when that row already belongs to a grouped tab.
 */
export function addSecondInstallCommand(
  installs: readonly InstallRow[],
  firstIndex: number,
): InstallRow[] | null {
  const first = installs[firstIndex];
  if (!first) return null;

  const existingTab = first.tab.trim();
  if (
    existingTab &&
    installs.some((row, index) => index !== firstIndex && row.tab.trim() === existingTab)
  ) {
    return null;
  }

  const sharedTab = existingTab || nextTabKey(installs, firstIndex, first.manager);
  const second: InstallRow = {
    ...createEmptyInstallRow(),
    manager: first.manager,
    os: [...first.os],
    tab: sharedTab,
  };

  const next = installs.map((row) => ({ ...row }));
  next[firstIndex] = { ...first, tab: sharedTab };
  next.splice(firstIndex + 1, 0, second);
  return next;
}

/** Remove one install row and clear a now-single group's unused tab key. */
export function removeInstallRow(
  installs: readonly InstallRow[],
  index: number,
): InstallRow[] {
  const removed = installs[index];
  if (!removed) return installs.map((row) => ({ ...row }));

  const next = installs
    .filter((_, rowIndex) => rowIndex !== index)
    .map((row) => ({ ...row }));
  const tab = removed.tab.trim();
  if (!tab) return next;

  const sharing = next.filter((row) => row.tab.trim() === tab);
  if (sharing.length === 1) {
    return next.map((row) => (row.tab.trim() === tab ? { ...row, tab: '' } : row));
  }
  return next;
}

export function createEmptyBuilderState(): BuilderState {
  return {
    name: '',
    slug: '',
    summary: '',
    repo: '',
    license: '',
    licenseOther: '',
    licenseOtherActive: false,
    platforms: [],
    category: '',
    tags: [],
    interfaces: [],
    alternatives: '',
    installs: [],
    links: [],
    videos: [],
    persianSupport: 'unknown',
    worksInIran: 'unknown',
    iranLink: 'unknown',
    needsSupport: false,
    supportNote: '',
    supportUrl: '',
  };
}

export function toggleArrayValue<T>(items: readonly T[], value: T): T[] {
  return items.includes(value) ? items.filter((item) => item !== value) : [...items, value];
}

/**
 * Generate a kebab-case slug from Latin names only. Persian or mixed names
 * intentionally stay empty so the user can type the English filename.
 */
export function slugifyName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed || /[^\x00-\x7F]/.test(trimmed)) return '';
  return trimmed
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Automatic for Latin names; otherwise the manually entered value is used. */
export function resolveBuilderSlug(state: BuilderState): string {
  return slugifyName(state.name) || state.slug.trim();
}

/** File-name rule for src/content/projects/<slug>.yml. */
export function validateSlug(slug: string): string | null {
  if (!slug.trim()) return 'نام فایل (اسلاگ) را وارد کن.';
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return 'نام فایل باید فقط حروف کوچک انگلیسی، عدد و خط تیره باشد.';
  }
  return null;
}

export function builderFileName(slug: string): string {
  return `${slug.trim() || 'project'}.yml`;
}

export function effectiveLicense(state: BuilderState): string {
  return (state.licenseOtherActive ? state.licenseOther : state.license).trim();
}

function splitAlternatives(value: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of value.split(/[,،\n]/)) {
    const item = part.trim();
    if (!item || seen.has(item)) continue;
    seen.add(item);
    result.push(item);
  }
  return result;
}

function hasInstallContent(row: InstallRow): boolean {
  return Boolean(
    row.manager.trim() ||
      row.command.trim() ||
      row.primary ||
      row.os.length ||
      row.tab.trim() ||
      row.label.trim() ||
      row.scriptUrl.trim() ||
      row.guideLabel.trim() ||
      row.guideUrl.trim(),
  );
}

function installRowToRaw(row: InstallRow): Record<string, unknown> {
  const raw: Record<string, unknown> = {};
  const manager = row.manager.trim();
  const command = row.command.trim();
  if (manager) raw.manager = manager;
  if (command) raw.command = command;
  if (row.primary) raw.primary = true;
  if (row.os.length > 0) raw.os = canonicalOrder(row.os, installOsValues);
  const scriptUrl = row.scriptUrl.trim();
  if (scriptUrl) raw.script_url = scriptUrl;
  const tab = row.tab.trim();
  if (tab) raw.tab = tab;
  const label = row.label.trim();
  if (label) raw.label = label;
  const guideLabel = row.guideLabel.trim();
  if (guideLabel) raw.guide_label = guideLabel;
  const guideUrl = row.guideUrl.trim();
  if (guideUrl) raw.guide_url = guideUrl;
  return raw;
}

function linkRowToRaw(row: LinkRow): Record<string, unknown> {
  const raw: Record<string, unknown> = {};
  if (row.type) raw.type = row.type;
  const url = row.url.trim();
  if (url) raw.url = url;
  return raw;
}

interface RawBuildResult {
  raw: Record<string, unknown>;
  installToState: number[];
  linkToState: number[];
  videoToState: number[];
}

function buildRaw(state: BuilderState): RawBuildResult {
  const raw: Record<string, unknown> = {};
  const installToState: number[] = [];
  const linkToState: number[] = [];
  const videoToState: number[] = [];

  const name = state.name.trim();
  const summary = state.summary.trim();
  const repo = state.repo.trim();
  const license = effectiveLicense(state);

  if (name) raw.name = name;
  if (summary) raw.summary = summary;
  if (repo) raw.repo = repo;
  if (license) raw.license = license;
  if (state.platforms.length > 0) {
    raw.platforms = canonicalOrder(state.platforms, platformValues);
  }
  if (state.interfaces.length > 0) raw.interfaces = uniqueStrings(state.interfaces);

  const installs = state.installs
    .map((row, index) => ({ row, index }))
    .filter(({ row }) => hasInstallContent(row));
  if (installs.length > 0) {
    raw.installs = installs.map(({ row, index }) => {
      installToState.push(index);
      return installRowToRaw(row);
    });
  }

  if (state.category) raw.category = state.category;
  const tags = uniqueStrings(state.tags.map((tag) => normalizeTag(tag)).filter(Boolean));
  if (tags.length > 0) raw.tags = tags;

  const alternatives = splitAlternatives(state.alternatives);
  if (alternatives.length > 0) raw.alternative_to = alternatives;

  const links = state.links
    .map((row, index) => ({ row, index }))
    .filter(({ row }) => row.type !== '' || row.url.trim() !== '');
  if (links.length > 0) {
    raw.links = links.map(({ row, index }) => {
      linkToState.push(index);
      return linkRowToRaw(row);
    });
  }

  const videos = state.videos
    .map((value, index) => ({ value: value.trim(), index }))
    .filter(({ value }) => value !== '');
  if (videos.length > 0) {
    raw.videos = videos.map(({ value, index }) => {
      videoToState.push(index);
      return value;
    });
  }

  // Optional enums: internal defaults are "unknown", never written to YAML.
  if (state.persianSupport !== 'unknown') raw.persian_support = state.persianSupport;
  if (state.worksInIran !== 'unknown') raw.works_in_iran = state.worksInIran;
  if (state.iranLink !== 'unknown') raw.iran_link = state.iranLink;

  if (state.needsSupport) {
    raw.needs_support = true;
    const supportNote = state.supportNote.trim();
    if (supportNote) raw.support_note = supportNote;
    const supportUrl = state.supportUrl.trim();
    if (supportUrl) raw.support_url = supportUrl;
  }

  return { raw, installToState, linkToState, videoToState };
}

/** Object passed to projectSchema and dumped as YAML; never empty/unknown. */
export function buildProjectRaw(state: BuilderState): Record<string, unknown> {
  return buildRaw(state).raw;
}

export function dumpProjectYaml(raw: Record<string, unknown>): string {
  return dump(raw, { lineWidth: -1, noRefs: true });
}

function fieldLabel(key: string): string {
  const parts = key.split('.');
  const top = parts[0];
  const topLabels: Record<string, string> = {
    name: 'نام پروژه',
    slug: 'نام فایل (اسلاگ)',
    summary: 'خلاصهٔ پروژه',
    repo: 'لینک مخزن',
    license: 'مجوز',
    platforms: 'پلتفرم‌ها',
    category: 'دسته‌بندی',
    tags: 'تگ‌ها',
    interfaces: 'محیط‌ها',
    alternative_to: 'جایگزین‌ها',
    persian_support: 'پشتیبانی فارسی',
    works_in_iran: 'کارکرد در ایران',
    iran_link: 'ارتباط با ایران',
    installs: 'دستورهای نصب',
    links: 'پیوندها',
    videos: 'ویدیوها',
    needs_support: 'نیاز به حمایت',
    support_note: 'توضیح نیاز به حمایت',
    support_url: 'لینک حمایت',
  };

  const faNumber = (value: number) =>
    String(value).replace(/[0-9]/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);

  if (top === 'installs' && parts.length >= 3) {
    const row = Number(parts[1]) + 1;
    const fieldLabels: Record<string, string> = {
      manager: 'مدیر نصب',
      command: 'دستور نصب',
      os: 'سیستم‌عامل',
      script_url: 'لینک اسکریپت',
      tab: 'تب مشترک',
      label: 'برچسب',
      guide_label: 'نام راهنما',
      guide_url: 'لینک راهنما',
    };
    return `${fieldLabels[parts[2]] ?? 'گزینه'} — دستور ${faNumber(row)}`;
  }
  if (top === 'links' && parts.length >= 3) {
    const row = Number(parts[1]) + 1;
    return `${parts[2] === 'type' ? 'نوع پیوند' : 'لینک'} — پیوند ${faNumber(row)}`;
  }
  if (top === 'videos' && parts.length >= 2) {
    return `ویدیو ${faNumber(Number(parts[1]) + 1)}`;
  }
  return topLabels[top] ?? 'فرم';
}

const VISIBLE_FORM_FIELDS = new Set(['name', 'summary', 'repo', 'category', 'tags', 'installs']);

function sectionForField(key: string, state: BuilderState): FieldIssue['section'] {
  const parts = key.split('.');
  const top = parts[0];
  if (top === 'slug' || VISIBLE_FORM_FIELDS.has(top)) return null;
  if (top === 'links' && parts.length >= 3) {
    const row = state.links[Number(parts[1])];
    if (row && isStoreLinkType(row.type)) return null;
  }
  return 'extras';
}

function persianIssueMessage(
  key: string,
  issue: { message: string },
  state: BuilderState,
): string {
  const parts = key.split('.');
  const top = parts[0];

  switch (top) {
    case 'name':
      return 'نام پروژه را وارد کن.';
    case 'summary':
      return 'خلاصهٔ فارسی پروژه را وارد کن.';
    case 'repo':
      return state.repo.trim()
        ? 'لینک مخزن باید آدرس معتبر با http یا https باشد.'
        : 'لینک مخزن پروژه را وارد کن.';
    case 'license':
      return 'مقدار مجوز معتبر نیست.';
    case 'platforms':
      return 'پلتفرم‌های انتخاب‌شده معتبر نیستند.';
    case 'category':
      return 'یک دسته‌بندی انتخاب کن.';
    case 'tags':
      return 'تگ‌ها باید انگلیسی، حروف کوچک و با خط تیره باشند (مثل developer-tools).';
    case 'interfaces':
      return 'محیط‌های انتخاب‌شده معتبر نیستند.';
    case 'alternative_to':
      return 'فهرست جایگزین‌ها معتبر نیست.';
    case 'persian_support':
      return 'گزینهٔ پشتیبانی فارسی معتبر نیست.';
    case 'works_in_iran':
      return 'گزینهٔ کارکرد در ایران معتبر نیست.';
    case 'iran_link':
      return 'گزینهٔ ارتباط با ایران معتبر نیست.';
    case 'needs_support':
      return 'مقدار نیاز به حمایت معتبر نیست.';
    case 'support_note':
      return state.needsSupport
        ? 'توضیح بده چه حمایتی لازم است.'
        : 'توضیح نیاز به حمایت معتبر نیست.';
    case 'support_url':
      return 'لینک حمایت باید آدرس معتبر با http یا https باشد.';
    case 'installs': {
      if (parts.length < 3) return 'فقط یک دستور نصب می‌تواند اصلی باشد.';
      const row = state.installs[Number(parts[1])];
      const field = parts[2];
      if (field === 'manager') {
        return row?.manager.trim()
          ? 'مدیر نصب انتخاب‌شده معتبر نیست.'
          : 'مدیر نصب را انتخاب کن.';
      }
      if (field === 'command') return 'دستور نصب را وارد کن.';
      if (field === 'os') {
        return row && row.os.length > 0
          ? 'سیستم‌عامل انتخاب‌شده معتبر نیست.'
          : 'حداقل یک سیستم‌عامل انتخاب کن.';
      }
      if (field === 'script_url') {
        if (row?.manager.trim() === 'script' && !row.scriptUrl.trim()) {
          return 'برای نصب با اسکریپت، لینک اسکریپت را وارد کن.';
        }
        return 'لینک اسکریپت باید آدرس معتبر با http یا https باشد.';
      }
      if (field === 'guide_url') {
        if (issue.message.includes('together')) {
          return 'نام و لینک راهنما باید با هم وارد شوند.';
        }
        return 'لینک راهنما باید آدرس معتبر با http یا https باشد.';
      }
      if (field === 'guide_label') {
        return 'نام و لینک راهنما باید با هم وارد شوند.';
      }
      return 'این مقدار در دستور نصب معتبر نیست.';
    }
    case 'links': {
      if (parts.length < 3) return 'این پیوند معتبر نیست.';
      const row = state.links[Number(parts[1])];
      const field = parts[2];
      if (field === 'type') {
        if (!row || row.type === '') return 'نوع پیوند را انتخاب کن.';
        if (issue.message.includes('Only one')) {
          return 'فقط یک پیوند از هر نوع مجاز است.';
        }
        return 'نوع پیوند معتبر نیست.';
      }
      if (field === 'url') {
        const url = row?.url.trim() ?? '';
        if (!url) return 'لینک را وارد کن.';
        if (row && isStoreLinkType(row.type)) {
          return `لینک ${projectLinkLabels[row.type]} باید https و از دامنهٔ رسمی باشد؛ مثلاً ${storeLinkUrlHints[row.type]}`;
        }
        if (row?.type === 'telegram') {
          return 'لینک تلگرام باید با https://t.me/ شروع شود.';
        }
        return 'لینک باید آدرس معتبر با http یا https باشد.';
      }
      return 'این مقدار در پیوند معتبر نیست.';
    }
    case 'videos': {
      const value = state.videos[Number(parts[1])];
      if (!value || !value.trim()) return 'لینک ویدیو را وارد کن.';
      if (issue.message.includes('only be listed once')) {
        return 'این ویدیو قبلاً اضافه شده است.';
      }
      return 'لینک ویدیو باید لینک استاندارد یوتیوب یا آپارات باشد.';
    }
    default:
      return 'این مقدار معتبر نیست.';
  }
}

const FIELD_ORDER = [
  'name',
  'summary',
  'repo',
  'category',
  'tags',
  'slug',
  'license',
  'platforms',
  'persian_support',
  'works_in_iran',
  'iran_link',
  'interfaces',
  'alternative_to',
  'installs',
  'links',
  'videos',
  'needs_support',
  'support_note',
  'support_url',
];

function compareIssueKeys(a: string, b: string): number {
  const pa = a.split('.');
  const pb = b.split('.');
  const rankA = FIELD_ORDER.indexOf(pa[0]);
  const rankB = FIELD_ORDER.indexOf(pb[0]);
  if (rankA !== rankB) return (rankA === -1 ? 999 : rankA) - (rankB === -1 ? 999 : rankB);
  for (let index = 1; index < Math.max(pa.length, pb.length); index += 1) {
    const partA = pa[index];
    const partB = pb[index];
    if (partA === undefined) return -1;
    if (partB === undefined) return 1;
    const numA = Number(partA);
    const numB = Number(partB);
    if (Number.isFinite(numA) && Number.isFinite(numB) && numA !== numB) {
      return numA - numB;
    }
    if (partA !== partB) return partA.localeCompare(partB);
  }
  return 0;
}

interface BuildContext {
  raw: Record<string, unknown>;
  installToState: number[];
  linkToState: number[];
  videoToState: number[];
  slug: string;
  slugError: string | null;
  yaml: string;
}

function validateWithContext(
  state: BuilderState,
  options: { packageManagers: readonly string[] },
  context: BuildContext,
): BuilderValidation {
  const errors: Record<string, string> = {};
  const issueMap = new Map<string, FieldIssue>();

  const addIssue = (key: string, message: string) => {
    if (errors[key]) return;
    errors[key] = message;
    issueMap.set(key, {
      key,
      label: fieldLabel(key),
      message,
      section: sectionForField(key, state),
    });
  };

  if (context.slugError) addIssue('slug', context.slugError);

  const result = projectSchema.safeParse(context.raw);

  if (!result.success) {
    for (const issue of result.error.issues) {
      const rawPath = issue.path.map(String);
      let key: string | null = rawPath.join('.');
      if (!key) continue;

      const top = rawPath[0];
      if (
        top === 'platforms' ||
        top === 'interfaces' ||
        top === 'tags' ||
        top === 'alternative_to'
      ) {
        // Array item errors still belong to the single chip field.
        key = top;
      } else if (top === 'installs' && rawPath.length >= 3) {
        const rawIndex = Number(rawPath[1]);
        const stateIndex = context.installToState[rawIndex];
        if (stateIndex === undefined) continue;
        // Zod reports the pair on guide_url; point at the empty field instead.
        const field =
          rawPath[2] === 'guide_url' &&
          issue.message.includes('together') &&
          !state.installs[stateIndex]?.guideLabel.trim()
            ? 'guide_label'
            : rawPath[2];
        key = `installs.${stateIndex}.${field}`;
      } else if (top === 'links' && rawPath.length >= 3) {
        const rawIndex = Number(rawPath[1]);
        const stateIndex = context.linkToState[rawIndex];
        if (stateIndex === undefined) continue;
        key = `links.${stateIndex}.${rawPath[2]}`;
      } else if (top === 'videos' && rawPath.length >= 2) {
        const rawIndex = Number(rawPath[1]);
        const stateIndex = context.videoToState[rawIndex];
        if (stateIndex === undefined) continue;
        key = `videos.${stateIndex}`;
      }

      if (errors[key]) continue;
      addIssue(key, persianIssueMessage(key, issue, state));
    }
  }

  // The catalog build also rejects install managers that are not listed in
  // src/data/taxonomy.yml; check the same real list here without duplicating it.
  const allowedManagers = new Set(options.packageManagers);
  state.installs.forEach((row, index) => {
    const manager = row.manager.trim();
    if (!manager) return;
    const key = `installs.${index}.manager`;
    if (!allowedManagers.has(manager) && !errors[key]) {
      addIssue(key, 'این مدیر نصب در فهرست مجاز sudo98 نیست.');
    }
  });

  const issues = [...issueMap.values()].sort((a, b) => compareIssueKeys(a.key, b.key));
  const valid = result.success && Object.keys(errors).length === 0;

  return {
    slug: context.slug,
    slugError: context.slugError,
    raw: context.raw,
    yaml: context.yaml,
    valid,
    errors,
    issues,
    data: valid ? (result.data as unknown as ProjectData) : null,
  };
}

/** Validate the form with the same schema the content collection uses. */
export function validateBuilderState(
  state: BuilderState,
  options: { packageManagers: readonly string[] },
): BuilderValidation {
  const built = buildRaw(state);
  const slug = resolveBuilderSlug(state);
  // A slug only needs to be shown/validated when it cannot be auto-generated
  // from a Latin name.
  const slugError = state.name.trim() ? validateSlug(slug) : null;
  const yaml = dumpProjectYaml(built.raw);

  return validateWithContext(state, options, {
    raw: built.raw,
    installToState: built.installToState,
    linkToState: built.linkToState,
    videoToState: built.videoToState,
    slug,
    slugError,
    yaml,
  });
}

/** Normalized repo key for duplicate detection (host + path, no .git/slash). */
export function normalizeRepoUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    const path = url.pathname
      .replace(/\/+$/, '')
      .replace(/\.git$/i, '')
      .toLowerCase();
    return `${host}${path}`;
  } catch {
    return '';
  }
}

export function findDuplicateRepo(
  repo: string,
  existing: readonly ExistingProjectRef[],
): ExistingProjectRef | null {
  const key = normalizeRepoUrl(repo);
  if (!key) return null;
  return (
    existing.find((project) => normalizeRepoUrl(project.repo) === key) ?? null
  );
}

// ── AI YAML import ────────────────────────────────────────────────────────

const KNOWN_PROJECT_KEYS = new Set([
  'name',
  'summary',
  'repo',
  'license',
  'platforms',
  'interfaces',
  'installs',
  'category',
  'tags',
  'alternative_to',
  'links',
  'videos',
  'persian_support',
  'works_in_iran',
  'iran_link',
  'needs_support',
  'support_note',
  'support_url',
]);

const KNOWN_INSTALL_KEYS = new Set([
  'manager',
  'command',
  'primary',
  'os',
  'tab',
  'label',
  'script_url',
  'guide_label',
  'guide_url',
]);

const KNOWN_LINK_KEYS = new Set(['type', 'url']);

function persianDigits(value: number): string {
  return String(value).replace(/[0-9]/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/** Remove outer Markdown ```yaml fences when an AI answer is pasted with them. */
export function stripYamlFences(raw: string): string {
  const trimmed = raw.replace(/^\uFEFF/, '').trim();
  const lines = trimmed.split(/\r?\n/);
  if (lines.length < 2) return trimmed;

  const first = lines[0].trim();
  const last = lines[lines.length - 1].trim();
  if (/^```(?:ya?ml)?$/i.test(first) && last === '```') {
    return lines.slice(1, -1).join('\n').trim();
  }
  return trimmed;
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

/** Put known values in canonical order while keeping invalid ones for validation. */
function canonicalOrder<T extends string>(values: readonly string[], order: readonly T[]): T[] {
  const unique = [...new Set(values)];
  const known = order.filter((item) => unique.includes(item));
  const unknown = unique.filter((item) => !(order as readonly string[]).includes(item));
  return [...known, ...unknown] as T[];
}

function collectUnknownKeys(data: Record<string, unknown>): string[] {
  const unknown: string[] = [];

  for (const key of Object.keys(data)) {
    if (!KNOWN_PROJECT_KEYS.has(key)) unknown.push(key);
  }

  if (Array.isArray(data.installs)) {
    data.installs.forEach((item, index) => {
      if (!isPlainRecord(item)) return;
      for (const key of Object.keys(item)) {
        if (!KNOWN_INSTALL_KEYS.has(key)) {
          unknown.push(`installs[${index}].${key}`);
        }
      }
    });
  }

  if (Array.isArray(data.links)) {
    data.links.forEach((item, index) => {
      if (!isPlainRecord(item)) return;
      for (const key of Object.keys(item)) {
        if (!KNOWN_LINK_KEYS.has(key)) {
          unknown.push(`links[${index}].${key}`);
        }
      }
    });
  }

  return unknown;
}

function importInstallRow(value: unknown): InstallRow {
  const source = isPlainRecord(value) ? value : {};
  return {
    manager: asString(source.manager),
    command: asString(source.command),
    primary: asBoolean(source.primary),
    // Keep even invalid values so the builder shows the schema error instead of
    // silently dropping them.
    os: canonicalOrder(stringList(source.os), installOsValues),
    tab: asString(source.tab),
    label: asString(source.label),
    scriptUrl: asString(source.script_url),
    guideLabel: asString(source.guide_label),
    guideUrl: asString(source.guide_url),
  };
}

function importLinkRow(value: unknown): LinkRow {
  const source = isPlainRecord(value) ? value : {};
  return {
    type: asString(source.type) as LinkType | '',
    url: asString(source.url),
  };
}

function convertImportedData(
  data: Record<string, unknown>,
  options: { licenseOptions?: readonly string[] },
): { state: BuilderState; unknownKeys: string[] } {
  const state = createEmptyBuilderState();

  state.name = asString(data.name);
  state.summary = asString(data.summary);
  state.repo = asString(data.repo);

  const license = asString(data.license).trim();
  if (license) {
    const known = options.licenseOptions;
    if (known && !known.includes(license)) {
      state.licenseOtherActive = true;
      state.licenseOther = license;
      state.license = '';
    } else {
      state.license = license;
    }
  }

  state.platforms = canonicalOrder(stringList(data.platforms), platformValues);
  state.interfaces = stringList(data.interfaces) as Interface[];
  const category = asString(data.category);
  state.category = (categoryValues as readonly string[]).includes(category)
    ? (category as Category)
    : (category as Category | '');
  state.tags = stringList(data.tags);
  state.alternatives = stringList(data.alternative_to).join(', ');
  state.installs = Array.isArray(data.installs)
    ? data.installs.map(importInstallRow)
    : [];
  state.links = Array.isArray(data.links) ? data.links.map(importLinkRow) : [];
  state.videos = stringList(data.videos);

  state.persianSupport = (
    typeof data.persian_support === 'string' ? data.persian_support : 'unknown'
  ) as PersianSupport;
  state.worksInIran = (
    typeof data.works_in_iran === 'string' ? data.works_in_iran : 'unknown'
  ) as WorksInIran;
  state.iranLink = (
    typeof data.iran_link === 'string' ? data.iran_link : 'unknown'
  ) as IranLink;

  state.needsSupport = asBoolean(data.needs_support);
  state.supportNote = asString(data.support_note);
  state.supportUrl = asString(data.support_url);

  return { state, unknownKeys: collectUnknownKeys(data) };
}

function yamlFailureLine(error: unknown): number | null {
  if (!error || typeof error !== 'object') return null;
  const mark = (error as { mark?: unknown }).mark;
  if (!mark || typeof mark !== 'object') return null;
  const line = (mark as { line?: unknown }).line;
  if (typeof line !== 'number' || !Number.isFinite(line) || line < 0) return null;
  return line + 1;
}

/**
 * Parse pasted AI YAML into builder state. Only unparseable YAML (or a non
 * mapping document) fails here; schema validation errors still open in the
 * builder with their values preserved so the normal inline errors appear.
 */
export function parseYamlForBuilder(
  raw: string,
  options: { licenseOptions?: readonly string[] } = {},
): BuilderImportResult {
  const text = stripYamlFences(raw);
  if (!text) {
    return { ok: false, error: 'متن YAML خالی است.', line: null };
  }

  let data: unknown;
  try {
    data = load(text);
  } catch (error) {
    const line = yamlFailureLine(error);
    const message = 'YAML نامعتبر است؛ ساختار خطوط و فاصله‌ها را بررسی کن.';
    return {
      ok: false,
      line,
      error: line
        ? `خط ${persianDigits(line)}: ${message}`
        : message,
    };
  }

  if (!isPlainRecord(data)) {
    return {
      ok: false,
      line: 1,
      error: 'خط ۱: YAML باید یک نگاشت کلید-مقدار باشد (مثلاً name: ...).',
    };
  }

  const converted = convertImportedData(data, options);
  return { ok: true, ...converted };
}

// ── GitHub repo autofill ──────────────────────────────────────────────────

export interface GitHubRepoRef {
  owner: string;
  repo: string;
}

export type AutofillField = 'name' | 'license' | 'homepage' | 'platforms';

/** Persian labels shown in the autofill status note. */
export const autofillFieldLabels: Record<AutofillField, string> = {
  name: 'نام',
  license: 'مجوز',
  homepage: 'وب‌سایت',
  platforms: 'پلتفرم‌ها',
};

export interface GitHubRepoInfo {
  name: string | null;
  license: string | null;
  homepage: string | null;
  platforms: Platform[];
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Parse owner/repository from a github.com URL; null for any other host. */
export function parseGitHubRepo(input: string): GitHubRepoRef | null {
  try {
    const url = new URL(input.trim());
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (host !== 'github.com') return null;
    const segments = url.pathname.split('/').filter(Boolean);
    if (segments.length < 2) return null;
    const owner = segments[0];
    const repo = segments[1].replace(/\.git$/i, '');
    if (!owner || !repo) return null;
    return { owner, repo };
  } catch {
    return null;
  }
}

export function githubRepoApiUrl(input: string): string | null {
  const ref = parseGitHubRepo(input);
  if (!ref) return null;
  return `https://api.github.com/repos/${encodeURIComponent(ref.owner)}/${encodeURIComponent(ref.repo)}`;
}

/** Read only the fields the public GitHub repository endpoint provides. */
export function parseGitHubRepoResponse(data: unknown): GitHubRepoInfo {
  const empty: GitHubRepoInfo = { name: null, license: null, homepage: null, platforms: [] };
  if (!data || typeof data !== 'object' || Array.isArray(data)) return empty;
  const source = data as Record<string, unknown>;

  const rawName = typeof source.name === 'string' ? source.name.trim() : '';
  const name = rawName || null;

  let license: string | null = null;
  const rawLicense = source.license;
  if (rawLicense && typeof rawLicense === 'object' && !Array.isArray(rawLicense)) {
    const spdx = (rawLicense as Record<string, unknown>).spdx_id;
    if (typeof spdx === 'string') {
      const trimmed = spdx.trim();
      if (trimmed && !/^(NOASSERTION|NONE)$/i.test(trimmed)) license = trimmed;
    }
  }

  const rawHomepage = typeof source.homepage === 'string' ? source.homepage.trim() : '';
  const homepage = rawHomepage && isHttpUrl(rawHomepage) ? rawHomepage : null;

  const rawTopics = Array.isArray(source.topics) ? source.topics : [];
  const platformSet = new Set(
    rawTopics
      .filter((topic): topic is string => typeof topic === 'string')
      .map((topic) => topic.trim().toLowerCase()),
  );
  const platforms = platformValues.filter((platform) => platformSet.has(platform));

  return { name, license, homepage, platforms };
}

/**
 * Fill only empty fields from the GitHub API response: name, license and the
 * website link (homepage) and explicit platform topics. Existing user input is untouched.
 */
export function applyGitHubAutofill(
  state: BuilderState,
  info: GitHubRepoInfo,
  options: { licenseOptions?: readonly string[] } = {},
): { state: BuilderState; filled: AutofillField[] } {
  const filled: AutofillField[] = [];
  const next: BuilderState = {
    ...state,
    links: state.links.map((row) => ({ ...row })),
  };

  if (!next.name.trim() && info.name) {
    next.name = info.name;
    filled.push('name');
  }

  if (!effectiveLicense(next) && info.license) {
    const license = info.license.trim();
    if (license) {
      const known = options.licenseOptions ?? [];
      if (known.includes(license)) {
        next.license = license;
        next.licenseOtherActive = false;
      } else {
        next.licenseOtherActive = true;
        next.licenseOther = license;
        next.license = '';
      }
      filled.push('license');
    }
  }

  if (info.homepage) {
    const hasWebsite = next.links.some(
      (row) => row.type === 'website' && row.url.trim() !== '',
    );
    if (!hasWebsite) {
      const blankIndex = next.links.findIndex(
        (row) => row.type === 'website' && row.url.trim() === '',
      );
      if (blankIndex >= 0) {
        next.links[blankIndex] = { ...next.links[blankIndex], url: info.homepage };
      } else {
        next.links = [...next.links, { type: 'website', url: info.homepage }];
      }
      filled.push('homepage');
    }
  }

  if (next.platforms.length === 0 && info.platforms.length > 0) {
    next.platforms = [...info.platforms];
    filled.push('platforms');
  }

  return { state: filled.length > 0 ? next : state, filled };
}

export interface GitHubFetchResponse {
  ok: boolean;
  json(): Promise<unknown>;
}

export type GitHubFetch = (
  input: string,
  init?: { signal?: AbortSignal; headers?: Record<string, string> },
) => Promise<GitHubFetchResponse>;

export interface FetchGitHubOptions {
  signal?: AbortSignal;
  /** Injectable fetch for tests; defaults to the global fetch. */
  fetchImpl?: GitHubFetch;
}

/**
 * Fetch public GitHub repository facts. Returns null for non-GitHub URLs,
 * network/rate-limit failures or malformed responses; the form stays usable.
 */
export async function fetchGitHubRepoInfo(
  input: string,
  options: FetchGitHubOptions = {},
): Promise<GitHubRepoInfo | null> {
  const apiUrl = githubRepoApiUrl(input);
  if (!apiUrl) return null;
  const fetchImpl =
    options.fetchImpl ??
    (typeof fetch === 'function' ? (fetch as unknown as GitHubFetch) : null);
  if (!fetchImpl) return null;

  try {
    const response = await fetchImpl(apiUrl, {
      signal: options.signal,
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!response.ok) return null;
    return parseGitHubRepoResponse(await response.json());
  } catch {
    return null;
  }
}

/** Lightweight project object for the real ProjectCard live preview. */
export function buildPreviewProject(state: BuilderState, slug: string): Project {
  const links: Project['links'] = [];
  for (const row of state.links) {
    if (!row.type || !row.url.trim()) continue;
    links.push({ type: row.type, url: row.url.trim() });
  }

  const installs: Project['installs'] = [];
  for (const row of state.installs) {
    const manager = row.manager.trim();
    if (!manager) continue;
    const command = row.command.trim();
    installs.push({
      manager,
      command,
      primary: row.primary,
      os: canonicalOrder(row.os, installOsValues),
      ...(row.tab.trim() ? { tab: row.tab.trim() } : {}),
      ...(row.label.trim() ? { label: row.label.trim() } : {}),
      ...(row.scriptUrl.trim() ? { script_url: row.scriptUrl.trim() } : {}),
      ...(row.guideLabel.trim() ? { guide_label: row.guideLabel.trim() } : {}),
      ...(row.guideUrl.trim() ? { guide_url: row.guideUrl.trim() } : {}),
    });
  }

  const packageManagers = [
    ...new Set(installs.map((install) => install.manager).filter(Boolean)),
  ];

  return {
    slug: slug || 'preview',
    name: state.name.trim(),
    summary: state.summary.trim(),
    repo: state.repo.trim(),
    license: effectiveLicense(state),
    platforms: canonicalOrder(state.platforms, platformValues),
    interfaces: [...state.interfaces],
    installs,
    category: (state.category || '') as Category,
    tags: state.tags.map((tag) => normalizeTag(tag)).filter(Boolean),
    alternative_to: splitAlternatives(state.alternatives),
    links,
    videos: [],
    long_description: null,
    package_managers: packageManagers,
    primary_install: installs.find((install) => install.primary) ?? installs[0] ?? null,
    stats: null,
    developer: null,
    github_username: null,
    added_at: null,
    persian_support: state.persianSupport,
    works_in_iran: state.worksInIran,
    iran_link: state.iranLink,
    needs_support: state.needsSupport,
    ...(state.needsSupport && state.supportNote.trim()
      ? { support_note: state.supportNote.trim() }
      : {}),
    ...(state.needsSupport && state.supportUrl.trim()
      ? { support_url: state.supportUrl.trim() }
      : {}),
  };
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asBoolean(value: unknown, fallback = false): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function uniqueStrings(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
  }
  return result;
}

function filterAllowed<T extends string>(value: unknown, allowed: readonly T[]): T[] {
  if (!Array.isArray(value)) return [];
  const present = new Set(value.filter((item): item is string => typeof item === 'string'));
  return allowed.filter((item) => present.has(item));
}

function parseInstallRow(value: unknown): InstallRow | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const source = value as Record<string, unknown>;
  return {
    manager: asString(source.manager),
    command: asString(source.command),
    primary: asBoolean(source.primary),
    os: filterAllowed(source.os, installOsValues),
    tab: asString(source.tab),
    label: asString(source.label),
    scriptUrl: asString(source.scriptUrl, asString(source.script_url)),
    guideLabel: asString(source.guideLabel, asString(source.guide_label)),
    guideUrl: asString(source.guideUrl, asString(source.guide_url)),
  };
}

function parseLinkRow(value: unknown): LinkRow | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const source = value as Record<string, unknown>;
  const type = asString(source.type);
  return {
    type: (linkTypeValues as readonly string[]).includes(type) ? (type as LinkType) : '',
    url: asString(source.url),
  };
}

function parseEnum<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

/** Defensive localStorage draft parser; malformed JSON returns null. */
export function parseBuilderState(raw: string | null): BuilderState | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;

  const source = data as Record<string, unknown>;
  const empty = createEmptyBuilderState();

  const installs = Array.isArray(source.installs)
    ? source.installs
        .map(parseInstallRow)
        .filter((row): row is InstallRow => row !== null)
    : [];
  const links = Array.isArray(source.links)
    ? source.links.map(parseLinkRow).filter((row): row is LinkRow => row !== null)
    : [];
  const videos = Array.isArray(source.videos)
    ? source.videos.filter((item): item is string => typeof item === 'string')
    : [];

  return {
    name: asString(source.name),
    slug: asString(source.slug),
    summary: asString(source.summary),
    repo: asString(source.repo),
    license: asString(source.license),
    licenseOther: asString(source.licenseOther, asString(source.license_other)),
    licenseOtherActive: asBoolean(
      source.licenseOtherActive,
      asBoolean(source.license_other_active),
    ),
    platforms: filterAllowed(source.platforms, platformValues),
    category: (categoryValues as readonly string[]).includes(asString(source.category))
      ? (asString(source.category) as Category)
      : '',
    tags: uniqueStrings(source.tags),
    interfaces: filterAllowed(source.interfaces, interfaceValues),
    alternatives: asString(source.alternatives, asString(source.alternative_to)),
    installs,
    links,
    videos,
    persianSupport: parseEnum(
      source.persianSupport ?? source.persian_support,
      persianSupportValues,
      empty.persianSupport,
    ),
    worksInIran: parseEnum(
      source.worksInIran ?? source.works_in_iran,
      worksInIranValues,
      empty.worksInIran,
    ),
    iranLink: parseEnum(source.iranLink ?? source.iran_link, iranLinkValues, empty.iranLink),
    needsSupport: asBoolean(source.needsSupport, asBoolean(source.needs_support)),
    supportNote: asString(source.supportNote, asString(source.support_note)),
    supportUrl: asString(source.supportUrl, asString(source.support_url)),
  };
}

export function serializeBuilderState(state: BuilderState): string {
  return JSON.stringify(state);
}

export function hasBuilderContent(state: BuilderState): boolean {
  return Boolean(
    state.name.trim() ||
      state.slug.trim() ||
      state.summary.trim() ||
      state.repo.trim() ||
      state.license.trim() ||
      state.licenseOther.trim() ||
      state.licenseOtherActive ||
      state.platforms.length ||
      state.category ||
      state.tags.length ||
      state.interfaces.length ||
      state.alternatives.trim() ||
      state.installs.length ||
      state.links.length ||
      state.videos.length ||
      state.persianSupport !== 'unknown' ||
      state.worksInIran !== 'unknown' ||
      state.iranLink !== 'unknown' ||
      state.needsSupport ||
      state.supportNote.trim() ||
      state.supportUrl.trim(),
  );
}

export function loadBuilderDraft(): BuilderState | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return parseBuilderState(localStorage.getItem(BUILDER_DRAFT_KEY));
  } catch {
    return null;
  }
}

export function saveBuilderDraft(state: BuilderState): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(BUILDER_DRAFT_KEY, serializeBuilderState(state));
  } catch {
    /* storage may be unavailable */
  }
}

export function clearBuilderDraft(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(BUILDER_DRAFT_KEY);
  } catch {
    /* storage may be unavailable */
  }
}

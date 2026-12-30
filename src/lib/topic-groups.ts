// Presentation-only grouping for the /tags «موضوع‌ها» section. Unknown or
// newly added tags fall back to «سایر»; this never changes taxonomy or URLs.
export const TOPIC_GROUPS = [
  { id: 'development', label: 'برنامه‌نویسی' },
  { id: 'network-security', label: 'شبکه و امنیت' },
  { id: 'text-ai', label: 'متن و هوش مصنوعی' },
  { id: 'daily-life', label: 'زندگی و بهره‌وری' },
  { id: 'other', label: 'سایر' },
] as const;

export type TopicGroupId = (typeof TOPIC_GROUPS)[number]['id'];

export const TOPIC_TAG_GROUPS: Readonly<Record<string, TopicGroupId>> = {
  // برنامه‌نویسی
  accessibility: 'development',
  cli: 'development',
  dart: 'development',
  'dev-tools': 'development',
  dotnet: 'development',
  editor: 'development',
  git: 'development',
  icons: 'development',
  javascript: 'development',
  packaging: 'development',
  react: 'development',
  rust: 'development',
  'ui-components': 'development',

  // شبکه و امنیت
  networking: 'network-security',
  privacy: 'network-security',
  security: 'network-security',

  // متن و هوش مصنوعی
  ai: 'text-ai',
  dataset: 'text-ai',
  fonts: 'text-ai',
  markdown: 'text-ai',
  nlp: 'text-ai',
  ocr: 'text-ai',
  regex: 'text-ai',
  search: 'text-ai',

  // زندگی و بهره‌وری
  accounting: 'daily-life',
  calendar: 'daily-life',
  downloader: 'daily-life',
  music: 'daily-life',
  notes: 'daily-life',
  payments: 'daily-life',
  power: 'daily-life',
  productivity: 'daily-life',
  telegram: 'daily-life',

  // سایر
  monitoring: 'other',
};

export function topicGroupFor(tagId: string): TopicGroupId {
  return TOPIC_TAG_GROUPS[tagId] ?? 'other';
}

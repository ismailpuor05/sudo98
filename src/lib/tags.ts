// Shared tag normalization. Tags are free-text English kebab-case labels;
// keep every alias in this single map so YAML, imports and the form agree.
export const TAG_ALIASES: Readonly<Record<string, string>> = {
  persian: 'farsi',
  'command-line': 'cli',
  'terminal-ui': 'tui',
};

export const TAG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Trim, lowercase and apply the central alias map (no other rewriting). */
export function normalizeTag(value: string): string {
  const lower = value.trim().toLowerCase();
  return TAG_ALIASES[lower] ?? lower;
}

export function isValidTag(value: string): boolean {
  return TAG_PATTERN.test(value);
}

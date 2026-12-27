// Pure detection for the one-line /submit builder input. It recognizes
// official store URLs and common package-manager commands only; anything
// ambiguous returns `unknown` so the builder can ask the user instead of
// guessing.

import { isValidStoreUrl } from './project-links.ts';
import { storeLinkTypeValues, type StoreLinkType } from './types.ts';

export type PasteDetection =
  | { kind: 'empty' }
  | { kind: 'install'; manager: string }
  | { kind: 'store'; linkType: StoreLinkType }
  | { kind: 'unknown' };

function commandTokens(raw: string): string[] {
  const firstLine = raw.trim().split(/\r?\n/, 1)[0]?.trim() ?? '';
  const withoutPrompt = firstLine.replace(/^(?:\$|>)\s+/, '');
  const tokens = withoutPrompt.split(/\s+/).filter(Boolean);

  // Skip leading environment assignments and `sudo` (plus simple flags).
  let index = 0;
  while (index < tokens.length) {
    const token = tokens[index];
    if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(token)) {
      index += 1;
      continue;
    }
    if (token.toLowerCase() === 'sudo') {
      index += 1;
      while (index < tokens.length && tokens[index].startsWith('-')) index += 1;
      continue;
    }
    break;
  }

  return tokens.slice(index);
}

function commandName(token: string): string {
  const unquoted = token.toLowerCase().replace(/^["']|["']$/g, '');
  const base = unquoted.split(/[\\/]/).pop() ?? unquoted;
  return base.replace(/\.(?:exe|cmd|bat)$/, '');
}

function isAurFlag(token: string): boolean {
  return /^-[sS]/.test(token) || token === '--sync';
}

// Remote install-script shapes that can be recognized reliably.
const scriptPatterns = [
  /\b(?:curl|wget)\b[\s\S]*\|\s*(?:sudo\s+)?(?:env\s+\S+\s+)*(?:sh|bash|zsh)\b/,
  /\b(?:sh|bash|zsh)\s+<\(\s*(?:curl|wget)\b/,
  /\b(?:sh|bash|zsh)\s+-c\s+["']?\$\(\s*(?:curl|wget)\b/,
];

/** First http(s) URL inside a remote install-script command, or null. */
export function detectScriptUrl(raw: string): string | null {
  const match = raw.match(/https?:\/\/[^\s"'|&;()<>]+/i);
  if (!match) return null;
  const trimmed = match[0].replace(/[.,;]+$/, '');
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.toString() === trimmed ? trimmed : url.toString();
  } catch {
    return null;
  }
}

/** Package-manager id from the command, or null when the command is not clear. */
export function detectManager(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const firstLine = trimmed.split(/\r?\n/, 1)[0]?.trim() ?? '';
  const lowered = firstLine.toLowerCase();
  if (scriptPatterns.some((pattern) => pattern.test(lowered))) {
    return 'script';
  }

  const tokens = commandTokens(trimmed);
  const first = tokens[0];
  if (!first) return null;

  const command = commandName(first);
  const rest = tokens.slice(1).map((token) => token.toLowerCase());
  const has = (value: string) => rest.includes(value);

  // `python -m pip install ...` / `py -m pip ...` are pip commands.
  if (
    (command === 'python' || command === 'python3' || command === 'py') &&
    rest[0] === '-m' &&
    rest[1] === 'pip'
  ) {
    return has('install') ? 'pip' : null;
  }

  switch (command) {
    case 'npm':
      return ['install', 'i', 'ci', 'add'].some((verb) => rest.includes(verb))
        ? 'npm'
        : null;
    case 'yarn':
      return ['add', 'install', 'global'].some((verb) => rest.includes(verb))
        ? 'yarn'
        : null;
    case 'pip':
    case 'pip3':
      return rest[0] === 'install' ? 'pip' : null;
    case 'uv':
      if (rest[0] === 'pip') return has('install') ? 'uv' : null;
      if (rest[0] === 'tool') return has('install') ? 'uv' : null;
      return rest[0] === 'add' ? 'uv' : null;
    case 'nuget':
      return rest[0] === 'install' || rest[0] === 'add' ? 'nuget' : null;
    case 'cargo':
      return rest[0] === 'install' ? 'cargo' : null;
    case 'go':
      return rest[0] === 'install' ? 'go' : null;
    case 'winget':
      return rest[0] === 'install' ? 'winget' : null;
    case 'pacman':
      return rest.some(isAurFlag) ? 'pacman' : null;
    case 'yay':
    case 'paru':
      return rest.some(isAurFlag) ? 'aur' : null;
    case 'apt':
    case 'apt-get':
      return rest[0] === 'install' ? 'apt' : null;
    case 'dnf':
      return rest[0] === 'install' ? 'dnf' : null;
    case 'brew':
      return ['install', 'tap'].some((verb) => rest.includes(verb)) ? 'brew' : null;
    default:
      return null;
  }
}

/** Official store type when the whole input is a valid store URL; else null. */
export function detectStoreLink(raw: string): StoreLinkType | null {
  const input = raw.trim();
  if (!input || /\s/.test(input)) return null;

  for (const type of storeLinkTypeValues) {
    if (isValidStoreUrl(type, input)) return type;
  }
  return null;
}

export function detectPastedInput(raw: string): PasteDetection {
  const trimmed = raw.trim();
  if (!trimmed) return { kind: 'empty' };

  const store = detectStoreLink(trimmed);
  if (store) return { kind: 'store', linkType: store };

  const manager = detectManager(trimmed);
  if (manager) return { kind: 'install', manager };

  return { kind: 'unknown' };
}

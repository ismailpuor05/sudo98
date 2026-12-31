// Build-time added-date derivation from git history. Project YAML may carry an
// explicit `added_at`; otherwise the first commit adding the file is used.
// Kept dependency-free apart from Node's child_process so it is easy to test.

import { execFileSync } from 'node:child_process';

const DATE_MARKER = '@@';
const PROJECT_PATH = /^src\/content\/projects\/([^/]+)\.yml$/;
const STATUS_LINE = /^([ACDMRTUXB]|R\d+|C\d+)\t(.+)$/;

function projectSlug(path: string): string | null {
  const match = PROJECT_PATH.exec(path.trim());
  return match ? match[1] : null;
}

/**
 * Parse `git log --reverse --diff-filter=AR --format=@@%aI --name-status`
 * output into slug -> first-added ISO date. Renamed projects inherit the date
 * of their previous path, and later duplicate adds keep the first (oldest)
 * date. Plain `--name-only` path lines are also accepted.
 */
export function parseGitAddedDates(output: string): Map<string, string> {
  const dates = new Map<string, string>();
  let currentDate: string | null = null;

  for (const rawLine of output.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith(DATE_MARKER)) {
      const date = line.slice(DATE_MARKER.length).trim();
      currentDate = date && !Number.isNaN(Date.parse(date)) ? date : null;
      continue;
    }

    if (!currentDate) continue;

    const statusMatch = STATUS_LINE.exec(line);
    if (statusMatch) {
      const status = statusMatch[1];
      const paths = statusMatch[2].split('\t');
      if (status.startsWith('R')) {
        const newSlug = projectSlug(paths[1] ?? '');
        if (!newSlug || dates.has(newSlug)) continue;
        const oldSlug = projectSlug(paths[0] ?? '');
        const inherited = oldSlug ? dates.get(oldSlug) : undefined;
        dates.set(newSlug, inherited ?? currentDate);
      } else if (status.startsWith('A')) {
        const slug = projectSlug(paths[0] ?? '');
        if (slug && !dates.has(slug)) dates.set(slug, currentDate);
      }
      continue;
    }

    const slug = projectSlug(line);
    if (slug && !dates.has(slug)) dates.set(slug, currentDate);
  }

  return dates;
}

/**
 * Read first-added dates for every project YAML. Returns an empty map when
 * git history is unavailable (for example a tarball or shallow clone).
 */
export function readGitAddedDates(cwd: string = process.cwd()): Map<string, string> {
  try {
    const output = execFileSync(
      'git',
      [
        '-c',
        'core.quotepath=false',
        'log',
        '--reverse',
        '--diff-filter=AR',
        '--find-renames',
        `--format=${DATE_MARKER}%aI`,
        '--name-status',
        '--',
        'src/content/projects',
      ],
      { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    );
    return parseGitAddedDates(output);
  } catch {
    return new Map();
  }
}

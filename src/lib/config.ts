// Public project/site configuration comes from env vars only. When a value is
// missing, dependent links are hidden instead of falling back to a fake URL.

function readEnv(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed.replace(/\/+$/, '') : null;
}

/** Repository URL used by GitHub links, the issue form and contributing paths. */
export const repoUrl: string | null = readEnv(import.meta.env.PUBLIC_REPO_URL);

/** Canonical site URL, if configured. */
export const siteUrl: string | null = readEnv(import.meta.env.PUBLIC_SITE_URL);

/** Build a URL under the repository only when PUBLIC_REPO_URL is set. */
export function repoLink(path = ''): string | null {
  if (!repoUrl) return null;
  return `${repoUrl}/${path.replace(/^\/+/, '')}`;
}

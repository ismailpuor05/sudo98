/// <reference types="astro/client" />

// Minimal Node env typing so astro.config.mjs can read build-time env without
// adding @types/node just for one global.
declare const process: {
  env: Record<string, string | undefined>;
  cwd(): string;
};

declare module 'node:child_process' {
  export function execFileSync(
    file: string,
    args?: readonly string[],
    options?: {
      cwd?: string;
      encoding?: 'utf8';
      stdio?: readonly ('ignore' | 'pipe' | 'inherit')[];
    },
  ): string;
}

interface ImportMetaEnv {
  readonly PUBLIC_REPO_URL?: string;
  readonly PUBLIC_SITE_URL?: string;
  readonly PUBLIC_BASE_PATH?: string;
  readonly BASE_PATH?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module '*.yml?raw' {
  const content: string;
  export default content;
}

declare module '*.md?raw' {
  const content: string;
  export default content;
}

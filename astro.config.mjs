// @ts-check
import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import tailwindcss from '@tailwindcss/vite';

/** @param {string | undefined} value */
function normalizeBase(value) {
  const trimmed = value?.trim();
  if (!trimmed || trimmed === '/') return '/';
  return `/${trimmed.replace(/^\/+|\/+$/g, '')}`;
}

const site = process.env.PUBLIC_SITE_URL?.trim() || undefined;
const base = normalizeBase(process.env.PUBLIC_BASE_PATH ?? process.env.BASE_PATH);

export default defineConfig({
  site,
  base,
  integrations: [preact()],
  vite: {
    plugins: [tailwindcss()],
  },
});

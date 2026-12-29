# AGENTS.md — sudo98 Rules

sudo98 is a static, RTL, Persian-first catalog of verified Iranian open-source projects. The default branch is `main`. Do not push unless the user asks.

## Stack (do not change without asking)

- Astro static SSG + Preact islands (`@astrojs/preact`) + TypeScript strict
- Content Collections + Zod (`src/content.config.ts`, `src/lib/schemas.ts`)
- Tailwind CSS v4 via `@tailwindcss/vite`; tokens live only in `src/styles/global.css`
- Client search: MiniSearch; YAML: `js-yaml`; Markdown: `markdown-it` + `sanitize-html`; icons: `lucide-preact` + named `simple-icons`; carousel: `embla-carousel`
- Package manager: `pnpm`; hosting/CI: GitHub Pages + GitHub Actions

## Where things are

- `src/content/projects/<slug>.yml` + optional sidecar `<slug>.md` — project data and long descriptions
- `src/data/taxonomy.yml` — facets; `collections.yml` — curated collections; `roadmap.yml` / `sponsors.yml` — pages; `stats.json` — auto-fetched GitHub metadata
- `src/lib/data-provider.ts` — the only module reading/rendering project content (future API boundary)
- `src/lib/schemas.ts` / `types.ts` — validation and shared shapes
- `src/lib/` — search, filters, URL state, markdown, links, project detail, submit helpers
- `src/components/explorer/` — catalog shell, sidebar, command palette, cards
- `src/components/project/` — project detail page islands
- `src/components/submit/` — `/submit` tabs and builder
- `src/components/tags/` — `/tags` directory
- `src/components/shell/` + `src/layouts/` — shared workspace layout/sidebar wiring
- `src/pages/` — routes (`index`, `p/[slug]`, `tags`, `submit`, `sponsors`, `roadmap`, `404`, `data/catalog.json.ts`)
- `scripts/check-design.sh`, `scripts/sync-stats.mjs`, `.github/workflows/` — checks, stats sync, CI/deploy
- `tests/` — `node --test` unit tests
- `docs/CLEANUP.md` — cleanup audit/status; `docs/project-template.yml`, `docs/project-descriptions.md`, `docs/projects-inbox.md`, `docs/seed-candidates.md` — submission/content sources

Detailed contracts:

- Data, schema, Markdown, links, videos, dates: `docs/agent/data-and-search.md`
- Sidebar, command palette, mobile drawer, `/tags`, cards, shortcuts: `docs/agent/navigation.md`
- Project page, About panel, installs: `docs/agent/project-page.md`
- `/submit` flow: `docs/agent/submit.md`
- Design tokens, typography, RTL, UI style, fonts: `docs/agent/design-system.md`

## Core rules

- Never invent project data (stars, versions, licenses, install commands); omit/keep unknown instead. Seed policy and data schema rules are in `docs/agent/data-and-search.md`.
- Keep `src/lib/data-provider.ts` as the single data boundary; keep GitHub stats in `src/data/stats.json`; sync scripts never touch project YAML/Markdown.
- Respect `import.meta.env.BASE_URL` through `withBase()` for internal links/assets. Env-gated links (`PUBLIC_REPO_URL`, `PUBLIC_SITE_URL`) stay hidden when unset — no fake fallbacks.
- `src/styles/global.css` is the sole design-token source. Semantic tokens only; no raw colours, default Tailwind palette, `dark:`, physical direction utilities, arbitrary px values, or disallowed font/radius classes. Never edit tokens without asking.
- Behaviour/visuals must stay flat and minimal; ask before inventing a new UI pattern. Never split/refactor the known oversized files (`ManualBuilder.tsx`, `submit-builder.ts`, `CommandPalette.tsx`) without explicit approval.
- Contributor Markdown is untrusted; keep HTML/image stripping, link allowlists and sanitisation in `src/lib/markdown.ts`. External target-blank links use `rel="noopener noreferrer"`.
- All visible dates use `formatJalaliDate` in `src/lib/format.ts`; data/JSON-LD stay ISO Gregorian.
- Do not touch `docs/projects-inbox.md` or `docs/project-descriptions.md` content unless asked.
- Security/privacy observations are tracked in `docs/CLEANUP.md`; do not silently change those behaviours.

## Workflow

- Work in small steps. Show the plan before large/risky changes; keep commits focused.
- After every step run: `pnpm check:design && pnpm astro check && pnpm test && pnpm build`.
- Update docs when behaviour/docs change; tick completed items in `docs/CLEANUP.md` in the same commit as the fix.
- Never push unless explicitly requested.

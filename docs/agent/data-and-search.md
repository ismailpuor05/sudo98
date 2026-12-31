# Data, content and search contract

## Architecture (static MVP -> future Rust backend)

1. Project content lives in `src/content/projects/<slug>.yml` (human-edited via PR/Issue). Optional long descriptions are sidecar `src/content/projects/<slug>.md` files with no frontmatter; `src/lib/data-provider.ts` is the only module that reads/renders them.
2. Auto-fetched GitHub metadata (stars, language, latest_version, released_at, pushed_at, archived) lives separately in `src/data/stats.json`. Sync scripts (`scripts/sync-stats.mjs`) must never modify YAML or sidecar Markdown.
3. Hierarchical taxonomy is centralised in `src/data/taxonomy.yml` (groups such as package managers, platform, category, tags, license, Persian support, works in Iran, Iran link, alternatives).
4. All client-side project data access goes through `src/lib/data-provider.ts` returning typed JSON, so a future Rust (Axum) `/api/*` backend can replace static JSON without rewriting UI components.
5. Internal links/assets respect `import.meta.env.BASE_URL` through `src/lib/url.ts` (`withBase`).
6. Read `PUBLIC_REPO_URL`, `PUBLIC_SITE_URL` and base from env (`src/lib/config.ts`, `astro.config.mjs`). When a value is unset, hide dependent links instead of using a fake fallback.

## Schema and taxonomy rules

- `license`, `platforms`, `persian_support`, `works_in_iran` and `iran_link` are optional in `projectSchema`: omitted values default internally to `''`, `[]` and `unknown`. Never coerce unknown values to booleans or guesses.
- YAML and builder output stay minimal: never write empty optional values or `unknown`, and never render an «نامشخص» placeholder (cards, project page, About panel, preview or sidebar filters). Existing YAML containing `unknown` is accepted and those facts stay hidden. The taxonomy has no `unknown` filter nodes.
- `iran_link` values: `iranian_made | iranian_contributors | serves_iranians | general | unknown`. Its taxonomy group is «ارتباط با ایران» with URL param `iran_link`.
- Every project has exactly one required `category` (`dev-tools | terminal | libraries | farsi | network-security | apps | games | learning-data`) plus optional free-text English lowercase kebab-case `tags`.
- Tag aliases (`persian → farsi`, `command-line → cli`, `terminal-ui → tui`) are centralised in `src/lib/tags.ts`.
- Project badges are derived, never authored: `src/lib/project-badges.ts` maps existing platforms, tags and category to badges and their matching facet filters. It also defines the fixed order and the normal tags suppressed when a badge or category already says the same thing. Libraries and font-interface projects suppress OS badges.
- Taxonomy groups are defined in `src/data/taxonomy.yml`; zero-count facets stay visible in the sidebar. Dynamic groups cover `tags` (`tag` param), `alternative_to`, project `license` values (`license` param), GitHub `stats.language` values (`language` param), and developers (`developer` param) so every card/page/chip facet has a working filter. Unknown or empty languages/developers are omitted from facets and UI.
- `developer` and `github_username` are derived from the project repo URL, never authored. `developer` is the repository owner segment (the `?developer=...` filter id); `github_username` is set only when the repo is hosted on `github.com`.
- `interfaces` accepts `cli | tui | gui | web | library | font`; font projects such as Vazirmatn use `interfaces: [font]`.
- Seed policy is Iranian-first: only verified Iranian-made, Iranian-contributor or Iranian-purpose projects. Unverifiable candidates go in `docs/seed-candidates.md`; never invent stars, versions, licenses or install commands.

## Search contract

- Search scope has a segmented control «همه | پروژه‌ها | تگ‌ها» synced to URL param `scope`.
- Projects scope searches `name` (boost 4), `tags` (raw English tags, boost 2), `alternative_to` (boost 2), `developer` and `github_username` (boost 2), `summary` and `description` (boost 1). Search therefore matches developer names and GitHub usernames as well as project text. Tags scope filters sidebar tags and highlights/applies them; all does both.
- Search normalises Persian text for indexing and queries (ي→ی, ك→ک, ZWNJ/zero-width → space, Persian/Arabic digits → ASCII) so «جعبه ابزار» and «جعبه‌ابزار» match each other.
- A query also searches inside the selected facets.
- Sidecar Markdown plain text feeds the existing `description` field and JSON-LD at boost 1.

## Contributor Markdown and sidecar descriptions

- Contributor Markdown is untrusted: raw HTML/scripts and images are dropped, links are protocol-allowlisted (`http`/`https`/`mailto`), and rendered HTML passes an allowlist sanitizer (`src/lib/markdown.ts`).
- Sidecar Markdown is pure content (no frontmatter) and must be paired with `<slug>.yml`.
- Sidecar descriptions sourced from `docs/project-descriptions.md` start with `## <label>` (for example «توضیحات سازنده» or «معرفی»), keep the copied text verbatim, and end with `منبع: <credit>`.
- The project page renders the sidecar file's own heading and adds no separate description heading. Never overwrite an existing sidecar file.

## Links, store links and videos

- Optional `links` types: `website | docs | telegram | donate | google_play | fdroid | flathub | microsoft_store | firefox_addon | chrome_extension | cafebazaar | myket` (at most one each).
- Telegram links must be `https://t.me/...`; store links must be `https` on the official store domain/path (validated in `src/lib/project-links.ts`).
- Store links render as icon + store-name buttons opening in a new tab inside the «نصب» section, which still appears for projects that only have store links. Generic links stay in the About panel.
- Optional `videos` accepts canonical Aparat/YouTube watch URLs only (`src/lib/videos.ts`); embed URLs are generated in trusted code and loaded click-to-load with a plain watch link fallback (YouTube uses `youtube-nocookie.com`).

## Dates

- All user-visible dates render in the Persian (Jalali) calendar as `YYYY-M-D` with Latin digits and no zero padding (e.g. `1405-10-7`) through the shared `formatJalaliDate` formatter in `src/lib/format.ts` using `Intl.DateTimeFormat('en-US-u-ca-persian', { timeZone: 'UTC' })` + `formatToParts` without era text.
- Rendered dates stay LTR; data files, sorting, URL params and JSON-LD keep ISO Gregorian values.
- A project can carry an optional authored ISO `added_at` in YAML (validated by `projectSchema`, not exposed in the submission template or builder). When absent, `src/lib/added-dates.ts` derives the first git commit that added `src/content/projects/<slug>.yml` at build time (following renames of the YAML); missing git history falls back to `null`.
- CI and deploy checkouts must use full git history (`fetch-depth: 0`) so git-derived added dates are complete. `sort=added` (label «تازه اضافه‌شده») orders newest added first, unknown dates last, with project name as the stable tie-breaker.

## Environment and docs

- `docs/project-template.yml` is the submission template embedded into the `/submit` AI prompt.
- `docs/projects-inbox.md` and `docs/project-descriptions.md` are curated source leads/descriptions; keep them.
- `src/data/collections.yml` feeds curated collections.

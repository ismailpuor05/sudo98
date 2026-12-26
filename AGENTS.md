# AGENTS.md — sudo98 Project Rules

## Stack (do not change without asking)
- Framework: Astro (static SSG output for SEO pages) + Preact (`@astrojs/preact`) for interactive UI islands + TypeScript strict
- Validation: Content Collections + Zod (`src/content.config.ts`)
- Styling: Tailwind CSS v4 (`@tailwindcss/vite`) with `src/styles/global.css` as the single source of truth
- Search: MiniSearch (client-side instant search)
- Package Manager: `pnpm`
- Hosting & CI: GitHub Pages (`site` and `base` configurable via env) + GitHub Actions

## Future-Proof Architecture (Static MVP -> Rust Backend later)
1. Keep project content in `src/content/projects/<slug>.yml` (human-edited via PR/Issue). Optional long descriptions are sidecar `src/content/projects/<slug>.md` files with no frontmatter; `data-provider.ts` is the only module that reads/renders them.
2. Auto-fetched GitHub metadata (stars, language, latest_version, released_at, pushed_at) MUST live separately in `src/data/stats.json`. Sync scripts must NEVER modify YAML files or sidecar Markdown.
3. Keep hierarchical taxonomy centrally in `src/data/taxonomy.yml` (parent-child tags such as Package Managers -> winget/pacman/apt/f-droid, Linux -> cli/tui).
4. Route all client-side project data access through a thin abstraction (`src/lib/data-provider.ts`) returning typed JSON so a future Rust (Axum) `/api/*` backend can replace static JSON without rewriting UI components.
5. Respect `import.meta.env.BASE_URL` for all internal links and assets.
6. Read `PUBLIC_REPO_URL`, `PUBLIC_SITE_URL` and base from env; when a value is unset, hide the links that depend on it instead of using a fake fallback.

## Data & Search Contract (Phase 1)
- `persian_support`, `works_in_iran` and `iran_link` are multi-state enums with an explicit `unknown`; never coerce unknown values to booleans or guesses.
- `iran_link` values: `iranian_made | iranian_contributors | serves_iranians | general | unknown`. Its taxonomy group is «ارتباط با ایران» with URL param `iran_link`.
- Taxonomy groups are centrally defined in `src/data/taxonomy.yml`; zero-count facets stay visible in the sidebar. Dynamic groups cover `topics`, `alternative_to` and project `license` values (`license` param) so every card/page tag type has a working facet filter.
- Search scope has a segmented control «همه | پروژه‌ها | تگ‌ها» synced to URL param `scope`. Projects scope searches `name` (boost 4), `tags` (raw `topics` ids plus their Persian taxonomy labels, boost 2), `alternative_to` (boost 2), `summary` and `description` (boost 1); tags scope filters sidebar tags and highlights/applies them; all does both. Project search normalizes Persian text for indexing and queries (ي→ی, ك→ک, ZWNJ/zero-width → space, Persian/Arabic digits → ASCII) so «جعبه ابزار» and «جعبه‌ابزار» match each other. A query also searches inside the selected facets.
- Seed policy is Iranian-first: only verified Iranian-made, Iranian-contributor or Iranian-purpose projects. Unverifiable candidates go in `docs/seed-candidates.md`; never invent stars, versions, licenses or install commands.
- Contributor Markdown is untrusted: raw HTML/scripts and images are dropped, links are protocol-allowlisted (`http`/`https`/`mailto`), and rendered HTML passes an allowlist sanitizer. Sidecar Markdown is pure content (no frontmatter) and must be paired with `<slug>.yml`; plain text feeds search `description` and JSON-LD, while optional external links live in `links`.
- Optional `links` types are `website | docs | telegram | donate` (at most one each; Telegram must be `https://t.me/...`). Optional `videos` accepts canonical Aparat/YouTube watch URLs only; embed URLs are generated in trusted code and loaded click-to-load with a plain watch link fallback.
- Every page uses the same shared sidebar (same toggle position, persisted open/closed state, mobile drawer, footer theme row) with no duplicated sidebar markup; sidebar catalog rows are real links built through `url-state.ts` helpers and restore the matching filters. Sidebar recents never record any `persian-support` tag, and legacy stored entries from that group are dropped on load.
- Search dialog (`Ctrl+K` / `/`) is an LTR overlay while Persian text uses `dir="auto"`: no magnifier icon and exactly one right-side × button (clears text when present; closes when empty, same as Esc), horizontal left-aligned tabs `همه | پروژه‌ها | تگ‌ها | دسته‌ها | جایگزین‌ها` (default «همه»; تگ‌ها = topics group, دسته‌ها = every other facet group, جایگزین‌ها = alternative_to matches), compact single-line rows with a small icon, and an «اخیر» recent section when the input is empty (up to 5 recent projects in `sudo98-recent-projects`, try/catch guarded, plus existing recent tags). «همه» mixes project and tag/category results, and project rows there carry a small accent-colored icon so they stand out. Footer hints use visible `kbd-key` boxes: Esc/↑↓/Enter on the left, and ← → «تغییر بخش» on the right only when the input is empty. Left/Right arrows change tabs only when the input is empty (otherwise native cursor movement); Tab keeps normal focus order but focus stays trapped inside the dialog. The dialog is taller (`h-128`) and keeps a fixed width and height in every state/tab (capped to the viewport on mobile), only the results area flexes and scrolls, and the footer never changes height. The backdrop is fully transparent with no scroll lock, layout shift, shrink, dim or blur; only the dialog's own 1px border and shadow separate it, and clicking outside closes; on mobile the dialog anchors to the top of the viewport.
- Sidebar «همه دسته‌ها» is a direct BASE_URL-aware link to `/tags` (not the search dialog).
- Brand asset: `public/sudo98.svg` is the single logo source; `public/favicon.svg` is an exact copy and `public/favicon.ico` is rasterized from it (never redraw). Favicon links resolve through `withBase()` on every page (including under `/sudo98/`); the sidebar header shows only the `sudo98` text, tucked closer to the toggle without moving the toggle itself.
- Sidebar nav rows use the `--sidebar-fg` / `text-sidebar-fg` token (bright white in dark themes, readable `--fg` in light themes) for both text and icons across primary nav, Pinned/Recents items, «همه دسته‌ها» and the bottom help button. The sidebar toggle icon, Pinned/Recents section titles and their chevrons stay muted (`text-fg-muted`).
- Mobile drawer backdrops are transparent (never `bg-fg`) and the drawer panel is separated by its border and shadow. The open mobile drawer covers the full viewport width with its close button visible. Below the `lg` breakpoint, clearly horizontal touch swipes (at least 60px) open the drawer left to right and close it right to left; swipes starting inside inputs or actually horizontally scrollable elements (code blocks, tabs) and swipes while the search dialog is open are ignored. Workspace pages without header content render no top header bar, while the portaled sidebar toggle keeps the shared header-row position.
- `/tags` uses an LTR main layout like project pages (names left, counts right, Persian text `dir="auto"`), tidy flat sections with consistent row spacing, and hides zero-count rows/groups.
- Catalog toolbar: the active-filter rail renders only when at least one query/filter chip is active (never an empty bordered row); while present it keeps a fixed height.
- Catalog project cards: LTR card with the project name across the full top row and no badge (Iran/support/badge info stays on the project page only); long names wrap cleanly, Persian summary `dir="auto"` (RTL), and left-aligned tags, stats row and icon links. No install command box or copy button on cards: install methods come from deduped `package_managers` as small tags. Every card tag (topics, Persian support, license, install method) is a real anchor to the matching catalog facet with hover/focus styling, active chip, removal and browser history support; tags sit above the card overlay and never trigger the project link. The whole card opens the project through a stretched title-anchor pseudo-element; website and GitHub remain real external anchors above the overlay with no nested `<a>`.
- `/submit` uses one centered flat column (`max-w-3xl`) with line-separated sections and no outer form box. Persian prose stays RTL and every file path, command and English term is wrapped in `<bdi dir="ltr">`. Draft preview and YAML template are LTR code blocks: the live preview shows only the YAML fields (no Markdown heading, fences or note), while «کپی پیش‌نویس» still copies the full Markdown/YAML draft; Pull Request steps and the template live inside a collapsed `<details>`. Form fields keep their draft/Issue logic and stack in one column on mobile.
- Project detail pages use an LTR layout (only Persian text blocks use `dir="auto"`/`dir="rtl"`) and have no standalone header/theme toggle, breadcrumb, stats row, categories panel, Iran section, or old hero extras (primary badge, language chip, icon link row, footer report link). A compact sticky header shares the sidebar header height and topbar toggle geometry, with all header buttons vertically centered; when the sidebar is collapsed or in drawer mode (<1024px) it shows a `sudo98 /` home link before the truncating project name. Header left = name + accessible `⋯` overflow menu (copy link, open GitHub, report outdated issue only when `PUBLIC_REPO_URL` is set); right = Share button (icon + label) + icon-only About-panel toggle («جزئیات») with `aria-label`/`title`. Share uses `navigator.share` when available and otherwise falls back to copy link + Telegram share; menus close on Esc/outside click and restore focus. Main column order: name, developer (a `User` icon with `aria-label`/`title` «توسعه‌دهنده» plus repo owner parsed from the repo URL), Persian summary, install terminal window, description/videos, related cards (name left, stars right, one-line clamped summary below). The GitHub-style About panel is flat and docked to the right edge at lg+ at full viewport height below the header (16rem wide, sticky, `border-s` only, no radius/shadow/card), moving under main as a flat full-width section below 1024px; sections are separated by 1px lines, and it is open by default with its state persisted in `localStorage` (`sudo98-project-about-open`) and shared with the header toggle. It contains links (website/docs/telegram/donate), tag chips under «تگ‌ها», license linking to its facet, stars, latest release + date, one compact line of short platform names (`Linux · Windows · macOS · Android · iOS · Web`) linking to their facets, needs-support only when true, a short `iran_link` tag (`ایرانی`/`مشارکت ایرانی`/`برای ایرانیان`; `general` and `unknown` stay hidden, and there is no `persian_support` chip), a warning only for `works_in_iran: "no"`, and `alternative_to` only when present; unknown/empty facts stay hidden. Search indexes sidecar Markdown plain text in the existing `description` field at boost 1.
- Install commands are verified from upstream docs/registries only. Each install has `os` (`windows | macos | linux`), optional `label`, optional `tab` (commands sharing a tab key are alternatives in one tab, each keeping its own `#` comment from `label` and its own copy button that copies only that command, never the prompt/comment/other commands), and `script_url` for remote scripts; optional `guide_label`/`guide_url` link to extra docs (e.g. Docker). Vazirmatn's two verified dnf packages (`vazirmatn-vf-fonts`, `vazirmatn-fonts-all`) share one dnf tab with short English `#` comments. The project page renders one LTR mono terminal window with a top bar of three decorative dots + method-only `role=tablist` tabs (OS suffix only when the same manager appears in separate tabs, e.g. `اسکریپت نصب Linux` / `اسکریپت نصب Windows`), a `$` (or `>` for Windows-only) prompt, no extra OS/meta line, visitor-OS preselection (primary first in SSR), and a Persian remote-script warning linking to the script for review.
- `interfaces` accepts `cli | tui | gui | web | library | font`; font projects such as Vazirmatn use `interfaces: [font]`.

## Design System & UI Architecture (Strict)
`src/styles/global.css` is the ONLY source of design tokens. Never edit tokens without asking me.
- **Layout style (Claude-inspired minimal workspace):**
  - NO heavy top navbar/hero banner. Main workspace uses a collapsible, drag-resizable, dockable (left/right) **Sidebar** + a whisper-quiet sticky top search/toolbar + main project grid/list.
  - When the sidebar is collapsed, the reopen button MUST appear on the same physical edge (`left` or `right`) where the sidebar collapsed.
  - Top of sidebar (`sudo98` brand + collapse button) stays `dir="ltr"` so the English brand `sudo98` is never awkwardly mirrored.
  - Bottom of sidebar has a Claude-style popover menu with `Roadmap`, `Sponsors`, `GitHub` (only when `PUBLIC_REPO_URL` is set), `Contributing guide` + accent `+ ثبت` CTA. Do NOT show Settings or Keyboard shortcuts in Phase 1 and never show "coming soon" placeholders for them.
  - Multi-theme support works strictly via `data-theme-preset` (`claude`, `catppuccin`, `onedark`, `github`, `vscode`) + `.dark` class on `<html>` (all defined in `global.css`). NEVER put hex colors in `.astro` or `.tsx` files.
- **Colors & Tokens:**
  - ONLY use semantic tokens (`bg-canvas`, `bg-sidebar`, `bg-surface`, `bg-surface-2`, `bg-surface-hover`, `text-fg`, `text-fg-muted`, `border-border`, `border-border-strong`, `bg-accent`, `text-on-accent`, `text-accent-text`, `bg-accent-soft`, status colors).
  - NEVER raw hex/rgb values, NEVER default Tailwind palette (`slate-*`, `amber-*`), NEVER `dark:` prefix.
- **Typography, Radius & Spacing:**
  - Font sizes ONLY: `text-xs`, `text-sm`, `text-base`, `text-lg`, `text-xl`. Weights ONLY: `font-normal`, `font-light`, `font-bold`. No arbitrary `[13px]` values.
  - `font-light` is ONLY allowed together with `text-lg` or `text-xl` and must always use `text-fg`; never combine it with `text-xs`, `text-sm` or `text-base`. Use it for page/section titles, big stats, empty states and 404. `scripts/check-design.sh` enforces this.
  - Radius ONLY: `rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-full`.
  - Use `dir="auto"` on project names/summaries so mixed Persian/English text renders cleanly; use `dir="ltr"` + `font-mono` (`.code-block`) for install commands, versions, slugs, and `<kbd>` chips.
- **RTL & Interactions:**
  - Use logical utilities (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`, `text-end`) inside RTL containers. Never `ml-/mr-/pl-/pr-/text-left/text-right`.
  - Card links (project title & GitHub icon) MUST be real `<a>` tags so middle-click (scroll wheel) natively opens in a new tab.
  - Keyboard shortcuts MUST match `e.code` (not `e.key`) so they work even on Persian keyboard layouts: `Ctrl+K` (search), `Ctrl+B` (toggle sidebar), `Ctrl+/` (shortcuts modal), `Ctrl+Shift+,` (settings modal), `Ctrl+Shift+L` (light/dark), `V` (single key, grid/list — do NOT use `Ctrl+Shift+V`), `Alt+R` (random), `Esc` (close).
- **Verification:**
  - Always run `pnpm check:design && pnpm astro check && pnpm test && pnpm build` before finishing any step.

## UI Style (Strict)
- **Flat and linear.** Separate areas with 1px lines (`border-border` / `divide-border`), never nested cards.
- **Docked side panels.** Side panels dock full-height at the edge like the sidebar; no floating cards or shadows.
- **One alignment grid.** Keep consistent spacing and alignment across header, content and panels.
- **Secondary actions.** Secondary actions are icon-only with `aria-label` and a tooltip (`title`). Exception: the project header Share action keeps its icon + label (Claude-style).
- **Little text.** Prefer quiet, compact controls and minimal copy; behaviour and density should feel like Claude's UI.
- **Ask first.** Ask before inventing a new UI pattern.

## Workflow
Small steps. Start in Plan mode, show file tree and step list, ask at most 5 questions, and wait for approval. Never invent project data (stars, versions, install commands): unknown stays unknown. Keep code simple and well-commented.









## Phases (build in this order; never start a later phase without asking)
**Phase 1 (MVP):** content schema + seed projects, layout shell (fixed sidebar, mobile drawer), search, faceted filters with counts (URL-synced), grid/list, project page /p/<slug>, /needs-support, /sponsors, /submit, one light/dark toggle (Ctrl+Shift+L), stats script + CI.
**Phase 2:** settings modal, theme presets (CSS already exists), shortcuts modal, sidebar resize + dock left/right, font/density options. Physical left/right is allowed ONLY in src/styles/dock.css; exclude that file in scripts/check-design.sh.
**Phase 3:** Giscus comments, voting, Rust (Axum) API behind src/lib/data-provider.ts.

## Fonts
Self-host Vazirmatn (300/400/700) and JetBrains Mono (400/700) from the existing WOFF2 files in `public/fonts` via `@font-face` in `src/styles/fonts.css`. Do not install font packages and never load fonts from Google or any CDN. `lucide-preact` is the only icon package; use named imports at stroke width ~1.75 with `currentColor`, and inline SVG only for brand icons it lacks.

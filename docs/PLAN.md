# sudo98 — Phase 1 Plan

Single source of truth for the approved Phase 1 scope and decisions. Keep this
file updated after every completed step.

## Objective

Build Phase 1 (MVP) of sudo98: a static, RTL, Persian-first catalog of verified
Iranian open-source projects using Astro (static SSG) + Preact islands +
Tailwind CSS v4 + Zod Content Collections + MiniSearch.

No Phase 2/3 features yet: no settings modal, theme-preset UI, shortcuts modal,
sidebar resize/dock, font/density/contrast options, Giscus comments, voting, or
Rust API.

## Approved Decisions

### Answers and Changes A–F

- **A. Iranian-first seed set.** Only verified Iranian-made, Iranian-contributor,
  or Iranian-purpose projects get YAML files. Fewer than 15 seeds is fine.
  btop, Syncthing, VLC, LibreOffice, Gitea and Uptime Kuma were removed from the
  draft mix. Unverifiable candidates go to `docs/seed-candidates.md`; data is
  never invented.
- **B. Explicit multi-state fields + `iran_link` facet.** `persian_support`
  (`full | partial | none | unknown`), `works_in_iran` (`yes | no | unknown`)
  and `iran_link`
  (`iranian_made | iranian_contributors | serves_iranians | general | unknown`)
  use explicit `unknown` instead of booleans or guesses. Taxonomy has a group
  «ارتباط با ایران» for `iran_link`, with URL param `iran_link`.
- **C. Facets and counts.** Taxonomy is hierarchical and centralized in
  `src/data/taxonomy.yml`; the sidebar shows facet groups with counts, and
  zero-count facets stay visible. The UI is not wired to filtering in Step 2a.
- **D. Search and scope.** Search scope has a segmented control
  «همه | پروژه‌ها | تگ‌ها» synced to URL param `scope`. «پروژه‌ها» searches
  name, summary, description and `alternative_to`; «تگ‌ها» filters and
  highlights sidebar tag labels and applies them; «همه» does both. Queries also
  search inside selected facets. Filtering/search/sorting logic is Step 2b.
- **E. Submission flow.** `/submit` copies a prompt for an AI assistant (repo
  link + `docs/project-template.yml` + allowed values from the real files) to
  produce one YAML file, then opens a prefilled GitHub Issue from pasted YAML
  (copy fallback when env is unset) and explains the YAML PR flow in a
  collapsed `<details>`.
- **F. Shortcuts, footer, roadmap, env.**
  - Remove `Ctrl+Shift+V`; grid/list toggle is single-key `V`. Shortcuts match
    `e.code` (not `e.key`).
  - Sidebar footer popover contains only: Roadmap, Sponsors, GitHub repo,
    Contributing guide, plus accent `+ ثبت` CTA. Settings and Keyboard shortcuts
    are hidden entirely — no "coming soon" placeholders.
  - `/roadmap` reads `src/data/roadmap.yml` (`status: done | doing | next`,
    optional `help_wanted`, optional GitHub issue link) with a short
    `ROADMAP.md`.
  - `PUBLIC_REPO_URL`, `PUBLIC_SITE_URL` and base come from env. When a value is
    unset, dependent links are hidden instead of using fake fallbacks.
  - Keep `dist/` and `node_modules/` in `.gitignore`.

### Fonts

- Self-host Vazirmatn (300/400/700) and JetBrains Mono (400/700) from the
  existing WOFF2 files in `public/fonts`.
- Do not install font npm packages; never load fonts from Google or any CDN.
- `@font-face` declarations live in `src/styles/fonts.css`; preload the regular
  Vazirmatn and JetBrains Mono files.

### Light weight token

- The only approved edit to `src/styles/global.css` is adding
  `--font-weight-light: 300;` inside `@theme`.
- `font-light` is only allowed with `text-lg` or `text-xl`, must always use
  `text-fg`, and is never combined with `text-xs`, `text-sm` or `text-base`.
  Intended for page/section titles, big stats, empty states and the 404 page.
- `scripts/check-design.sh` fails any line combining `font-light` with
  `text-xs|sm|base`.

### Icons

- Use `lucide-preact` named imports only, stroke width ~1.75, `currentColor`.
- Inline SVG only for brand icons missing from `lucide-preact` (currently the
  GitHub mark). No other icon packages.

### Search relevance + Persian normalization

- Indexed fields in `src/lib/search.ts`: `name`, `tags`, `alternative_to`,
  `summary`, `description`. `tags` holds both raw `topics` ids and their Persian
  taxonomy labels (passed from the explorer), so `persian` and «فارسی» both
  match.
- Boost weights: `name: 4`, `tags: 2`, `alternative_to: 2`, `summary: 1`,
  `description: 1` (name highest, tags/alternative_to high, summary lower).
- The custom MiniSearch tokenizer normalizes indexing and queries with the
  shared Persian normalization: ي→ی, ك→ک, zero-width/format characters (ZWNJ
  etc.) → space, Persian/Arabic digits → ASCII, whitespace collapse.
  `normalizePersianChars` stays length-preserving for highlighting, and
  `normalizeSearchText` adds whitespace collapse.
- Tests live in `tests/search.test.ts` (field/boost config, ranking, raw ids +
  Persian labels, ي/ك, digits, ZWNJ vs space) and `tests/url-state.test.ts`.

### Other approved rules

- Prototype `docs/sudo98-preview-v5.html` is a visual reference only: do not
  copy its CSS, JS, colors or pixel sizes. Use semantic tokens and the approved
  type/radius scales from `src/styles/global.css`.
- `src/lib/data-provider.ts` is the single seam for catalog data
  (`getCatalog()`, `getRoadmap()`); a future Rust API can replace it.
- Stats sync (`pnpm sync:stats` → `scripts/sync-stats.mjs`) writes only
  `src/data/stats.json`, never YAML. Token (`GITHUB_TOKEN`/`GH_TOKEN`) is
  optional; if GitHub/network is unavailable, `stats.json` stays empty and the
  script reports it. Never fabricate statistics.
- Verify every step with
  `pnpm check:design && pnpm astro check && pnpm build`.

## Ordered Steps

- [x] **Step 1 — Content foundation (done):** content schema, taxonomy (including
  `iran_link`), verified Iranian-first seed YAML, data provider, catalog JSON
  endpoint, docs/templates (`docs/project-template.yml`,
  `docs/seed-candidates.md`, `CONTRIBUTING.md`, `ROADMAP.md`,
  `public/fonts/README.md`), fonts and preloads, light token, design check
  update, `AGENTS.md` update, and real stats sync script.
- [x] **Step 2a — Layout shell and static cards (done):** `BaseLayout` (RTL,
  theme init without flash, fonts, meta), `ThemeToggle`, static workspace shell
  (collapsible sidebar facet groups and hierarchical subtrees with counts,
  mobile drawer, footer popover with agreed items + `+ ثبت`, sticky top bar
  with visible but unwired search/sort/view/random, sponsor strip), and project
  cards from real data (badges, stats, primary install command with copy
  button, real anchors for title and GitHub). No filtering/search/sorting.
  - Implemented in `src/layouts/BaseLayout.astro`, `src/components/*`
    (`Sidebar`, `SidebarOpenButton`, `Topbar`, `ThemeToggle`,
    `CopyCommandButton`, `ProjectCard`, `SponsorStrip`, `icons/GithubMark`)
    and `src/lib/facets.ts`, `format.ts`, `shell-client.ts`.
  - Sidebar collapsible groups use Preact state; facet rows are intentionally
    non-interactive until Step 2b. Desktop collapse (`Ctrl+B`) and mobile
    drawer share state via `#app-shell` data attributes.
  - Theme initializes from `localStorage` (`sudo98-theme`) or system preference
    before paint; toggle button and `Ctrl+Shift+L` (`e.code`) switch it.
  - Sort select shows `updated | stars | name` because the content schema has
    no "added" date. Controls remain visible but unwired until Step 2b.
  - Sponsor strip renders real `sponsors.yml` entries; with none it shows only
    an honest sponsorship note and link to `/sponsors` (no fake sponsor).
  - Footer menu renders all agreed links in SSR; GitHub repo and Contributing
    guide are omitted when `PUBLIC_REPO_URL` is unset.
- [x] **Step 2b — Interactive catalog (done):** MiniSearch instant search with
  the «همه | پروژه‌ها | تگ‌ها» scope control, clickable sidebar facets (AND
  across groups, OR within a group, parent includes descendants, zero-count
  rows visible but disabled) with live counts (search + all filters except the
  facet's own group), active filter chips with remove/clear-all, sort
  (`updated | stars | name`, unknown stats always last), grid/list switch
  persisted in `localStorage` (`sudo98-view`), random button that scrolls to and
  briefly highlights a random visible card (no `/p/<slug>` navigation yet),
  and a `font-light`/`text-lg` empty state.
  - Filtering, counting, search, sorting, view-model and highlight helpers live
    in `src/lib/filters.ts`, `src/lib/search.ts` and `src/lib/highlight.ts`;
    `src/lib/facets.ts` keeps the pure matching helpers.
  - The home page is one hydrated Preact island (`src/components/explorer/`)
    so sidebar counts, search, facets, chips and cards share one state.
  - Sidebar is composed from small section components:
    `sidebar/SidebarHeader.tsx`, `sidebar/SidebarAllProjects.tsx`,
    `sidebar/SidebarFacets.tsx` (with `FacetGroup.tsx` / `FacetNode.tsx`),
    `sidebar/SidebarFooter.tsx`, wrapped by `Explorer.tsx` → `Sidebar.tsx`.
    Phase 2 Sidebar v2 sections (`SidebarCollections`, `SidebarPinned`,
    `SidebarRecents`) can be inserted between the all-projects row and
    `SidebarFacets` without rewriting the shell.
  - URL sync (`scope` and facet params) and new keyboard shortcuts
    (`V`, `Alt+R`, `Ctrl+K`, `Ctrl+/`) were intentionally deferred to Step 3;
    only the existing `Ctrl+B` (sidebar) and `Ctrl+Shift+L` (theme) remain.
- [x] **Step 3a — URL sync + shortcuts (done):**
  - `src/lib/url-state.ts` now has `parseCatalogUrl`, `serializeCatalogUrl` and
    `buildCatalogHref`. URL params: `q`, `scope` (`all|projects|tags`), `sort`
    (`updated|stars|name`), `view` (`grid|list`), one param per taxonomy group
    (`pkg`, `platform`, `topic`, `persian`, `iran`, `iran_link`, `alt`) and
    `qf` for quick filters. Quick-filter URL values are short aliases
    (`recent` → `updated`, `needs-support` → `help`, `iranian-made` →
    `iranian`, `full-persian` → `persian`); both aliases and canonical ids are
    accepted when parsing. Defaults are omitted; unknown values are ignored
    safely. `hasView` tells the explorer whether `?view=` must override saved
    prefs.
  - Explorer syncs state to the URL with `history.replaceState` while
    typing/filtering, restores it on `popstate`, and applies deep links on first
    load. `buildCatalogHref` is BASE_URL-aware.
  - `src/lib/prefs.ts` stores view (`sudo98-view`), sidebar collapsed
    (`sudo98-sidebar-collapsed`) and sidebar section open/closed
    (`sudo98-sidebar-groups`) with try/catch guards. URL params win over saved
    prefs. Sidebar quick-filter and recents sections are collapsible and persist
    their state. Deep-linked tags are still recorded in «اخیرها».
  - Shortcuts (all matched via `e.code`, Persian-layout safe): `Ctrl+K` and `/`
    focus search, `Ctrl+B` sidebar, `Ctrl+Shift+L` theme (ThemeToggle), `Alt+R`
    and `R` random, `V` grid/list, `Esc` clears/blurs search and closes the
    drawer. Single-key shortcuts are ignored while typing. `Ctrl+Shift+V` is
    gone; `Ctrl+/` is intentionally not added (shortcuts modal is Phase 2).
    The `Ctrl+K` hint moved to the sidebar search row (see below).
  - Tests extended in `tests/url-state.test.ts` for catalog parse/serialize
    round-trips, quick-filter aliases, invalid params, defaults and
    BASE_URL-aware hrefs.
- [x] **Step 3b — Sidebar lite + /tags page (done):**
  - Sidebar replaced the full facet tree with a compact layout built from
    small sections: `SidebarTagSearch` («جست‌وجوی دسته‌ها», shared tags-scope
    label matching + Persian normalization, inline matches, click applies),
    `SidebarQuickFilters` ("main five" with counts), `SidebarRecents`
    («اخیرها» up to 5 tags from `localStorage` key `sudo98-recent-tags`,
    removable, falling back to «پرپروژه‌ترین‌ها» top 5 by count, never random),
    `SidebarAllTagsLink` («نمایش همهٔ دسته‌ها ←» → `/tags`). Footer (راهنما +
    ثبت) unchanged.
  - Quick filters are a typed config in `src/lib/quick-filters.ts`: همه
    پروژه‌ها, تازه آپدیت‌شده (within 14 days by `stats.json` `pushed_at`),
    نیاز به حمایت (`needs_support`), ایرانی‌ساخت (`iran_link =
    iranian_made`), پشتیبانی کامل فارسی (`persian_support = full`). They are
    ANDed, counts include other active quick filters but not their own row, and
    replacing the config with collections later needs no shell rewrite.
  - Active facet and quick-filter chips are rendered inside the sticky top bar
    (`ActiveFilters` moved into `Topbar`) so they stay visible while scrolling.
  - New static `/tags` page (`src/pages/tags.astro` +
    `src/components/tags/TagsBrowser.tsx`, `BaseLayout`, same shell look):
    `text-xl font-light text-fg` title, search box filtering labels with the
    shared normalization, all groups with hierarchy and baseline counts,
    zero-count tags dimmed. Every tag is a real `<a>` built by
    `buildTagHref()` in `src/lib/url-state.ts` (BASE_URL-aware, e.g.
    `/sudo98/?topic=persian`). The home explorer reads facet params on mount
    via `parseFacetParams()` and records those tags as recent.
  - Tests added for quick-filter definitions/matching/counts and the tag-link
    builder/parser plus shared normalization: `tests/quick-filters.test.ts`,
    `tests/url-state.test.ts`; `pnpm test` runs `node --test tests/*.test.ts`
    (Node's built-in runner, no new dependencies; `tests/node-shims.d.ts` gives
    `astro check` minimal typings for `node:test` / `node:assert/strict`).
  - Sidebar v2 backlog items (curated `collections.yml`, pinnable tags,
    update dots) remain unbuilt in the Phase 2 backlog.
- [x] **Step 3c — Claude charcoal palette, plain brand, fixed toggle, single-badge cards (done):**
  - `src/styles/global.css` default light accent/focus tokens and the default
    `.dark` palette move to the Claude charcoal + terracotta set; user theme
    presets (`catppuccin`, `onedark`, `github`, `vscode`) and `.badge-*` classes
    are unchanged.
  - Accent discipline: `accent`/`accent-text` only on `.btn-accent` (`+ ثبت`),
    the `Star` icon and focus/highlight rings (`ring-focus` / `border-focus`).
    Scope pills, view toggles, active quick filters/tag-search rows, all-tags
    link, card-title hover, search highlight marks and sponsor links use
    neutral `surface`/`surface-hover`/`surface-2`/`fg`/`fg-muted` tokens.
  - Brand is plain `sudo98` text (no boxed `$_` badge) on the home sidebar,
    collapsed topbar and `/tags` rail/header.
  - `SidebarHeader` puts the toggle first and matches Topbar's `px-4 py-2.5`
    outer padding, `h-9` row and `h-8 w-8` button box; when collapsed on
    desktop, Topbar shows `PanelLeftOpen` at the same `x/y` followed by the
    compact plain `sudo98` link (`Menu` icon remains on mobile).
  - `SidebarSearchRow` is now `dir="rtl"` so the icon + «جستجو» align on the
    right like the other sidebar rows; the hover/focus-only `Ctrl+K` hint stays
    pinned at the far end via `ms-auto`.
  - `ProjectCard` renders at most one badge via `pickPrimaryBadge()` with
    priority `needs_support` → `iranian_made` → `serves_iranians` →
    `iranian_contributors` → `persian_support=full` → `partial`. Normal badges
    are muted neutral pills (`border-border bg-surface-2 text-fg-muted`);
    only needed-support uses `.badge-help`. Card summary/topics/install/stats
    remain intact, and highlighted cards use `border-focus ring-2 ring-focus`.
- [x] **Search relevance + Persian normalization (done):** `src/lib/search.ts`
  now indexes `name`, `tags`, `alternative_to`, `summary`, `description` with
  boosts `name: 4`, `tags: 2`, `alternative_to: 2`, `summary: 1`,
  `description: 1`. `tags` combines raw `topics` ids with their Persian
  taxonomy labels (the explorer passes `labels.topics`). A custom tokenizer
  normalizes indexing and queries (ي/ك, ZWNJ/zero-width → space, Persian/Arabic
  digits → ASCII) via the shared helpers in `src/lib/url-state.ts`;
  `normalizePersianChars` stays length-preserving for highlighting. Ordered
  results are exposed by `searchProjectResults` (used by `searchProjectSlugs`).
  Tests added in `tests/search.test.ts`; normalization tests extended in
  `tests/url-state.test.ts`.
- [x] **Sidebar search row (done):** `SidebarSearchRow.tsx` sits at the top of
  the sidebar, above «جستجوی دسته‌ها» and the quick filters. `dir="ltr"`, Search
  icon left, «جستجو» label, Ctrl+K `kbd-key` hint pinned to the physical right
  (`ms-auto`) that is `opacity-0` until hover or keyboard focus (no layout
  shift). Clicking calls the explorer's `focusSearch()`; the topbar no longer
  shows an always-visible Ctrl+K badge and uses logical `ps-9 pe-8` padding.
  «+ ثبت» and «جستجوی دسته‌ها» are unchanged.

- [x] **Step 3d — 2-section sidebar + Command Palette (done):**
  - Removed the always-visible topbar search input and the `ScopeControl`
    bar. The sticky topbar now keeps the collapse toggle/brand, end-aligned
    sort/view/random/theme controls, and the active chips — including a clear
    chip for an active `q` query. URL state (`q`, `scope`, facets, quick
    filters, sort, view) still loads and syncs as before.
  - `Sidebar.tsx` rebuilt into exactly two flat sections with no accordions:
    `SidebarPrimaryNav` (6 uniform `h-9` rows with `lucide-preact` icons and
    neutral active pills): جستجو (opens palette on `پروژه‌ها`, hover/focus
    `Ctrl+K` hint), ثبت پروژه (same submit target as before), همه پروژه‌ها
    (reset), برترین‌های فارسی (`persian_support: full` + stars), داغ‌های امروز
    (`recent` quick filter + updated), نیاز به حمایت (`needs-support`).
    `SidebarRecents` («اخیرها») is a flat list of only visited/applied tags
    from `recent-tags.ts` with hover/focus `X` remove and the quiet empty line
    «هنوز دسته‌ای بازدید نکرده‌ای»; its bottom «همه دسته‌ها» row opens the
    palette directly on `دسته‌ها`. Removed `SidebarTagSearch`,
    `SidebarQuickFilters`, `SidebarRecents` fallback («پرپروژه‌ترین‌ها»),
    `SidebarAllTagsLink`, `SidebarSearchRow`, and the duplicate footer
    `.btn-accent` `+ ثبت` CTA/group-open prefs. `SidebarFooter` keeps only the
    quiet راهنما popover.
  - New `CommandPalette.tsx` modal (`Ctrl+K`, `/`, sidebar جستجو, همه دسته‌ها):
    backdrop + centered `bg-surface` panel with input auto-focus, clear and
    close buttons, and four tabs — `پروژه‌ها` (name matches first via the
    shared MiniSearch index), `دسته‌ها` (all taxonomy tags grouped with parent
    labels and baseline counts), `جایگزین‌ها` (`alternative_to` values +
    matching projects), and `همه` (full search over name/tags/alternative/
    summary/description). Rows highlight matches via `highlightParts`;
    choosing a category applies the facet, records it in recent tags and
    closes modal/drawer; choosing a project filters/reveals + highlights its
    card. Keyboard: `↑↓` move, `Enter` select, `Esc` close/restore focus,
    `Tab` cycles tabs while focus stays inside; `e.code` based and scoped so
    global shortcuts stay idle while open. Mid-open shortcuts and hover
    previews/context menus are intentionally absent. Pure helpers live in
    `src/lib/palette.ts` with `tests/palette.test.ts`.
  - Verified `pnpm check:design && pnpm astro check && pnpm test && pnpm build`
    (30 tests pass).

- [x] **Step 3e — sidebar polish: theme menu, left alignment, resize, pins + `...` (done):**
  - `ThemeToggle` left the topbar and now lives as a `role="menuitem"` row in
    the quiet راهنما footer popover (`variant="menu"`), still handling
    `Ctrl+Shift+L`; the compact icon variant stays on `/tags`.
  - All sidebar rows/headings are `dir="ltr"` and left-aligned next to the
    left-edge toggle/brand; mixed Persian/English labels keep `dir="auto"`.
  - Resizable sidebar: `prefs.ts` clamps width to `234–500` (`default 256`,
    invalid → 256), persists it in `localStorage`, and applies it through the
    `--sidebar-width` custom property on the aside. A desktop (`md:`) separator
    on the inner/main-content edge resizes with pointer events (body
    selection disabled only while dragging), keyboard `ArrowLeft`/`ArrowRight`
    (`e.code`, ±16px), and double-click reset; the left-edge toggle never
    moves.
  - `پین‌شده‌ها` (only rendered with ≥1 pinned tag) and `اخیرها` are
    collapsible via heading chevrons persisted in `prefs.ts`. Every tag row
    has a hover/focus/open `...` menu (`پین کردن`/`برداشتن پین`, `کپی لینک`
    with brief check feedback, divider, calm `text-danger` `حذف`). Pinned and
    recent lists never duplicate a tag (`pinned-tags.ts`); Copy link builds
    the absolute filtered URL with `buildCatalogHref` + `window.location.origin`.
  - The `...` popover uses `createPortal` to `document.body` with fixed
    viewport coordinates from the trigger rect (viewport-clamped, flips above
    when needed), so the sidebar scroll container cannot clip it; it closes on
    Escape, outside pointerdown, scroll, resize, or action selection.
  - Tests added in `tests/prefs.test.ts` for width clamp/parse and
    pin/unpin/remove/partition transitions.
  - Verified `pnpm check:design && pnpm astro check && pnpm test && pnpm build`
    (34 tests pass).

- [x] **Step 4 — static project detail pages `/p/<slug>` (done):**
  - `src/pages/p/[slug].astro` builds one static page per project from
    `getCatalog()`: slim top strip (`sudo98`, `بازگشت به کاتالوگ`, theme toggle),
    calm Claude-style hero with one primary badge, real GitHub/homepage links
    and copy-link button, full description, all install commands with manager
    labels + copy buttons, clickable topic/platform/alternative chips via
    `buildTagHref()`, deterministic related projects and a metadata card with
    real stats, taxonomy labels, license, needs-support state and an
    env-gated outdated-entry report link. No links to unbuilt Step 5 routes.
  - `src/lib/project-detail.ts` holds shared badge selection, install ordering,
    tag-link validation and deterministic related-project scoring;
    `ProjectCard` reuses the shared badge helper.
  - `src/lib/json-ld.ts` builds safe `SoftwareSourceCode` JSON-LD (optional
    `license`/`keywords`/`inLanguage`/`url`, `url` only when
    `PUBLIC_SITE_URL` is set) and escapes `<` for inline script injection.
    `BaseLayout` accepts an optional `jsonLd` prop; tests added in
    `tests/json-ld.test.ts` and `tests/project-detail.test.ts`.
  - Command Palette project rows are real `<a href>` anchors under `withBase`,
    and Enter navigates to `/p/<slug>` from `Explorer`; card links were already
    wired. Verified default and `PUBLIC_BASE_PATH=/sudo98` builds.

- [x] **Step 5 — secondary pages, `/tags` directory and compact topbar (done):**
  - Added `PageShell.astro` (slim `sudo98` / `بازگشت به کاتالوگ` strip +
    compact `ThemeToggle`) used by `/needs-support`, `/sponsors`, `/roadmap`,
    `/submit` and `/tags`.
  - `/needs-support` lists real `needs_support` projects with an honest calm
    empty state and links to `/` and `/submit`; `/sponsors` uses
    `getSponsors()` from `data-provider.ts`, states sponsorship never affects
    ranking/sorting/search, shows an honest empty state with zero fake sponsors
    and env-gates the GitHub inquiry link; `/roadmap` groups `getRoadmap()`
    items into انجام‌شده / در حال انجام / بعدی with neutral status pills,
    `.badge-help` for `help_wanted` and optional issue anchors.
  - `/submit` explains both Decision E paths: `SubmitForm.tsx` builds a
    copyable Markdown/YAML draft via pure `src/lib/submit.ts` and a prefilled
    GitHub Issue URL only when `PUBLIC_REPO_URL` is set; the PR path lists
    steps, env-gated template/CONTRIBUTING links and a copyable
    `docs/project-template.yml` snippet. Tests live in `tests/submit.test.ts`.
  - `/tags` redesigned as a calm Claude `Plugins`-style single-column
    directory with one compact search input, hairline group dividers and
    count-aligned real tag anchors (zero-count tags dimmed). The Command
    Palette `دسته‌ها` tab links to `/tags` via `withBase('tags')`.
  - Home `Topbar` is now a slim single-row sticky bar matching `SidebarHeader`
    coordinates (`px-4 py-1.5`, `h-9` row, `h-8 w-8` toggle), with compact
    sort/view/random controls and a chips row rendered only when active.
  - `/p/<slug>` needs-support badge/note now links to `/needs-support`;
    sidebar/footer/sponsor links resolve to the new `/roadmap`, `/sponsors`,
    `/submit` pages. Verified default and `PUBLIC_BASE_PATH=/sudo98` builds.

- [x] **Step 7 — CI + public repository (done):** GitHub Actions
  (`deploy.yml` for GitHub Pages on push to `master`/manual dispatch,
  `sync-stats.yml` weekly/manual that commits only `src/data/stats.json` when
  real non-empty data changes), `README.md`, `src/pages/404.astro`,
  `.env*` + `!.env.example` in `.gitignore`, and Phase 1 release readiness.
  Phase 1 MVP scope is complete; do not start Phase 2/3 without asking.

- [x] **Step 8 — layout + responsive (done):**
  - Shared explorer header geometry (`layout.ts`): header row moved up 4px via
    `pt-0.5 pb-2.5`, brand gap reduced to `gap-1.5`, and the same `h-9` /
    `h-8 w-8` toggle box mirrored in `SidebarHeader` and `Topbar` so the
    toggle stays at the same viewport coordinates open or collapsed.
  - Drawer breakpoint moved to `lg` (1024px); below it the sidebar is a
    full-height fixed drawer with backdrop, at 1024px+ it docks with its
    resize handle. No horizontal page overflow at 360–1600px.
  - Active filters are one 24px horizontal rail (chips truncate, rail scrolls
    internally, clear-all pinned) and render only when a filter is active.
  - Project count moved into a small floating bottom status pill with
    `pb-20 md:pb-24` content clearance; cards use an auto-fill 16.5rem grid
    (1/2/2/3/4 columns at 360/768/1024/1280/1600) with `min-w-0` and truncated
    install commands.

- [x] **Step 9 — project page: Markdown, media, links and info rail (done):**
  - Detail header has no sidebar or `ThemeToggle`; saved theme still applies
    through `BaseLayout`. Ordering in RTL puts `sudo98` (`dir="ltr"`) on the
    physical left and the back link on the right using logical flow only.
  - Optional long descriptions are sidecar `src/content/projects/<slug>.md`
    (no frontmatter), read only through `data-provider.ts`. Raw HTML/scripts
    and images are dropped; links are protocol-allowlisted; HTML is sanitized
    again with `sanitize-html`. Markdown headings demote to `h3`/`h4`, and the
    plain text feeds search (existing `description` boost 1) and JSON-LD.
    Orphan Markdown files fail the build.
  - Schema v2: `homepage` migrated to `links` (`website | docs | telegram |
    donate`, one each, http/https only, Telegram host checked) and optional
    `videos` accepts canonical Aparat/YouTube watch URLs only. Video embed URLs
    are generated in trusted code; Aparat uses the verified official
    `/video/video/embed/videohash/<id>/vt/frame` endpoint. Videos are
    click-to-load islands (`youtube-nocookie.com` for YouTube) with a plain
    watch link fallback.
  - Hero icon row combines GitHub, optional links and copy-link with Persian
    `title`/`aria-label`; categories and tags are separated; info rows hide
    only `unknown`/empty values (negative warnings stay visible, needs-support
    only when true). Markdown prose styles are token-only additions in
    `global.css`; template, `CONTRIBUTING.md`, example, tests and `AGENTS.md`
    updated.

- [x] **Step 10 — shared sidebar, project page redesign and verified install tabs (done):**
  - Shared sidebar shell on every page: `WorkspaceLayout.astro` + `WorkspaceSidebar.tsx` reuse the existing `Sidebar`/`SidebarToggle`/`CommandPalette` with shared `useSidebarVisibility` (persisted `sudo98-sidebar-collapsed`, mobile drawer) and `useSidebarTags` hooks. `/p/<slug>`, `/tags`, `/needs-support`, `/sponsors`, `/submit`, `/roadmap` and 404 all use it; `PageShell.astro` was removed. Sidebar catalog rows are real links built through `catalog-links.ts` + `url-state.ts` helpers and tested with `parseCatalogUrl`; the footer theme row stays available everywhere.
  - Project page order is breadcrumb → name, badges/chips (language when known, license), icon links, summary → one compact stats row (stars, version, last update) → install → description and videos → compact categories/tags → compact Iran-facts strip → related projects. Full content width, no info rail, no repeated stats; unknown/empty rows stay hidden while known warnings and `needs_support` remain. The language chip comes from `stats.json` (`sync-stats.mjs` now records GitHub `language`) and is hidden for font projects.
  - Install schema adds `os`, optional `label`, `script_url` (required for `script`), and paired `guide_label`/`guide_url`. All 10 projects now carry verified commands from upstream READMEs/registries (including Hezar `uv`, Vazirmatn yarn/AUR/dnf, Paqctl Windows client, TheFeed Linux script + Docker README link). `InstallTabs.tsx` renders accessible tabs (`role=tablist/tab/tabpanel`, roving tabindex, `aria-selected`, arrow/Home/End via `e.code`), OS labels, LTR mono terminal box with copy button, visitor-OS preselection with primary first in SSR, Persian remote-script warning + review link, and a client label for Paqctl's Windows script. TheFeed Docker is omitted as a tab and linked to the README instead.
  - Tests added for catalog links, install OS helpers, schema rules and language-chip hiding. Verified `pnpm check:design && pnpm astro check && pnpm test && pnpm build` (77 tests) plus default and `/sudo98` base-path builds.

- [x] **Step 11 — project page redesign: LTR workspace layout and About panel (done):**
  - `/p/<slug>` is now an LTR layout (only Persian text blocks use `dir="auto"`/`dir="rtl"`) with a compact sticky header that matches the shared sidebar header height and toggle geometry. When the sidebar is collapsed or in drawer mode (<1024px), the header shows `sudo98 /` as a home link before the truncating project name. Left side = project name + accessible `⋯` overflow menu (copy link, open GitHub, report outdated issue env-gated by `PUBLIC_REPO_URL`); right side = Share + About-panel toggle. Share uses `navigator.share` when available and otherwise falls back to a copy-link + Telegram popover; menus are keyboard accessible, close on Esc/outside click and restore focus.
  - Main column order: name, developer (repo owner parsed from the repo URL; linked only for GitHub), Persian summary, install tabs, description/videos, related projects (name left, stars right). Removed the breadcrumb, old stat row, categories panel, Iran-facts section, hero extras (primary badge, language chip, icon link row, report link) and `CopyLinkButton`.
  - GitHub-style About panel (`ProjectAbout.tsx`) sits in a 16rem right column at lg+ and moves under the main column below 1024px. It is open by default, persisted in `localStorage` (`sudo98-project-about-open`) and shared across the separately hydrated header/body islands via a window event hook (`useProjectAbout`). It shows website/docs/telegram/donate links, topic chips, license, stars, latest release + date, platforms, needs-support only when true, known `iran_link`/`persian_support` chips (known negatives stay visible), a warning only for `works_in_iran: "no"`, and `alternative_to` only when present; unknown/empty facts stay hidden.
  - Install schema adds optional `tab` to group commands under one tab; `InstallTabs.tsx` splits `groupInstallTabs` into pure `src/lib/install-tabs.ts` and renders grouped commands with individual labels and copy buttons. Vazirmatn's dnf packages now share one dnf tab. Added `font` to `interfaceValues`/`interfaceLabels`, template/docs and `vazirmatn.yml` (`interfaces: [font]`). Tests added for project About/repo owner/report/share helpers, tab grouping and schema metadata; `AGENTS.md`, `CONTRIBUTING.md` and docs updated. Verified `pnpm check:design && pnpm astro check && pnpm test && pnpm build` plus default and `/sudo98` base-path builds.

- [x] **Step 12 — project page polish (done):**
  - Install commands now render in a single LTR terminal window: top bar with three decorative dots and method-only tabs (`role=tablist` roving keyboard navigation), no extra OS/meta line, `$` prompt (or `>` for Windows-only commands), and one copy button per command that copies only that command (no prompt or comment). Method tabs get an OS suffix only when the same manager appears in separate tabs (e.g. `اسکریپت نصب Linux` / `اسکریپت نصب Windows`); grouped `tab` commands stay alternatives in one panel with short `#` comments from `label` (Vazirmatn's dnf comments are English). Remote-script warnings/review links, guide links, SSR primary-first order and visitor-OS preselection remain.
  - Developer row replaces the word «توسعه‌دهنده» with a `User` icon that keeps `aria-label`/`title`. Related cards bring back a one-line clamped summary below the name/stars row (name left, stars right).
  - About panel renames «موضوع‌ها» to «تگ‌ها», drops the `persian_support` chip, and shows `iran_link` as a short tag (`ایرانی` / `مشارکت ایرانی` / `برای ایرانیان`; `general` and `unknown` hidden). Platforms render as one compact line of short names (`Linux · Windows · macOS · Android · iOS · Web`) that still link to their facets; `alternative_to` remains only-when-present.
  - Tests updated for tab grouping/labels and About labels/hidden values. Verified `pnpm check:design && pnpm astro check && pnpm test && pnpm build` plus default and `/sudo98` base-path builds.

- [x] **Step 13 — flat project page (done):**
  - Added the strict **UI Style** section to `AGENTS.md` (flat 1px-lined areas, docked full-height panels, consistent grid, icon-only secondary actions with Share exception, little text, ask before new patterns).
  - About panel is now flat and docked to the right edge at lg+ (`16rem`, sticky, full viewport height below the header, `border-s` only, no radius/shadow/card); sections are divided by 1px lines and the warning note is flattened. Below lg it stacks under main as a flat full-width section.
  - «جزئیات» header toggle is icon-only with `aria-label`/`title`; Share keeps its icon + label. Shared header geometry now centers a 36px row in a symmetric 48px header, so project header buttons are vertically centered and no longer clipped at the top; sidebar toggle coordinates remain shared across headers.
  - Sidebar recents skip the entire `persian-support` group, including facet deep links and legacy stored entries (filtered on parse). Added `tests/recent-tags.test.ts`.

- [x] **Step 14 — Claude-style search dialog (done):**
  - Rebuilt the keyboard search dialog with LTR chrome while Persian text uses `dir="auto"`: no magnifier icon and exactly one right-side X button that clears text or closes when empty (Esc behaves the same). Horizontal tabs are left-aligned; rows are compact single-line with a small unboxed icon.
  - Empty input shows small «اخیر» sections from up to 5 recent projects stored in `sudo98-recent-projects` (try/catch guarded) plus existing recent tags, with safe fallbacks to current suggestions/all tags. Left/Right arrows cycle tabs only when the input is empty and otherwise move the cursor; Tab keeps normal focus order with focus trapped inside the dialog. Footer shows visible `kbd-key` hints: Esc/↑↓/Enter on the left and ← → «تغییر بخش» on the right only while the input is empty.
  - Backdrop is fully transparent with no scroll lock, layout shift/shrink, dim or blur; only the dialog's border and shadow separate it, and clicking outside closes. Added recent-project storage tests and tab-cycling test.

## Phase 2 Backlog (do NOT build now)

Existing Phase 2 scope remains: settings modal, theme-preset UI, shortcuts
modal, sidebar resize + dock left/right, and font/density options.

- **Sidebar v2** — approved backlog item, no code or data files yet:
  1. **Curated collections at the top**, defined in
     `src/data/collections.yml`. A collection is either a list of project slugs
     or a saved filter, and is separate from taxonomy tags. Examples: top
     Iranian/Persian, games, university projects, blog, hot.
  2. **Pinnable tags** stored in `localStorage`, with an "updated since last
     visit" dot. Compare each tag's last-seen timestamp with the relevant
     `stats.json` dates.
  3. **Recents** plus a "view all" page at `/tags`.
  4. When nothing is pinned, fall back to recents first, then the
     most-populated tags. **Never random.**
- **Deferred UI overlays (Phase 2, not built):** filter popovers and hover
  previews. (The Command Palette was built in Step 3d and the sidebar tag
  `...` menu in Step 3e.)

## Progress Log

- **Step 1 — done.** Content contract, taxonomy, 10 verified seeds, real GitHub
  stats (10/10 fetched on 2026-12-20), catalog endpoint, docs/fonts/token/
  design-check updates. Checks passed.
- **Step 2a — done.** BaseLayout, ThemeToggle, static layout shell with
  collapsible facet groups/subtrees and counts, mobile drawer, footer popover
  with env-gated links + `+ ثبت`, sticky top bar (unwired controls), sponsor
  strip, and real-data project cards with copyable primary install command and
  real anchors. Verified `pnpm check:design && pnpm astro check && pnpm build`;
  also checked a `/sudo98` base-path build with `PUBLIC_REPO_URL` set (links and
  fonts rewritten correctly) and rebuilt the default output.
- **Step 2b — done.** Home explorer wired: MiniSearch search + scope control,
  clickable hierarchical facets with live counts and chips, sorting with
  unknown-stats-last, persisted grid/list view, random-card highlight, empty
  state. Refactored the Step 2a shell into the `src/components/explorer/` island
  with small sidebar sections (old `SidebarOpenButton`, `shell-client`,
  `Topbar.astro`, `ProjectCard.astro`, `SponsorStrip.astro` were replaced).
  Pure logic verified with a temporary Node test (facet OR/AND, parent
  descendants, counts excluding own group, label filter/highlight, sort order,
  empty state), then removed. `pnpm check:design && pnpm astro check &&
  pnpm build` pass (0 errors).
- **Step 3b — done.** Sidebar lite (tag search, main five quick filters,
  recents/top tags, `/tags` link) and the static `/tags` page with real tag
  anchors; chips now live in the sticky top bar; shared Persian normalization
  and `buildTagHref`/`parseFacetParams` in `src/lib/url-state.ts`; tests added
  and `pnpm test` wired (`node --test`). Note: Step 3a (full URL sync + new
  shortcuts) was not present in the workspace, so only the minimal URL helper
  and initial facet-param read were added to make `/tags` links work; full URL
  sync and shortcuts remain for Step 3a. Verified `pnpm check:design &&
  pnpm astro check && pnpm test && pnpm build` (11 tests pass) and a `/sudo98`
  base-path build (tag links become `/sudo98/?...`; default output rebuilt).
- **Step 3a — done.** Full URL sync (`q`, `scope`, `sort`, `view`, facet params,
  `qf`) with `replaceState`, `popstate` and deep-link first load; `prefs.ts`
  for view/sidebar/section state with URL-wins precedence; `e.code` shortcuts
  (`Ctrl+K`, `/`, `Ctrl+B`, `Ctrl+Shift+L`, `Alt+R`, `R`, `V`, `Esc`), no
  `Ctrl+Shift+V` and no `Ctrl+/`; `Ctrl+K` hint initially in the search box
  (moved to the sidebar row below); URL tests extended (18 passing). Verified
  `pnpm check:design && pnpm astro check && pnpm test && pnpm build`.
- **Search relevance + Persian normalization — done.** `search.ts` indexes
  `name/tags/alternative_to/summary/description` with boosts 4/2/2/1/1; `tags`
  merges raw `topics` ids and Persian labels; custom tokenizer applies shared
  normalization (ي/ك, ZWNJ → space, Persian digits → ASCII). `tests/search.test.ts`
  added and url-state tests extended (26 passing). `pnpm check:design &&
  pnpm astro check && pnpm test && pnpm build` pass.
- **Sidebar search row — done.** `SidebarSearchRow.tsx` at the top of the
  sidebar (LTR, icon + «جستجو» + hover/focus-only Ctrl+K `kbd-key` hint on the
  far right); topbar badge removed and logical padding `ps-9 pe-8` applied;
  «+ ثبت» and «جستجوی دسته‌ها» unchanged.
- **Step 3c — done.** Claude charcoal dark palette + terracotta accents in
  `global.css`; strict accent discipline applied across the explorer; plain
  `sudo98` brand, toggle-first `SidebarHeader` aligned with collapsed
  `Topbar` `PanelLeftOpen`; RTL `SidebarSearchRow`; single neutral badge per
  card with `.badge-help` reserved for `needs_support`; `/tags` rail/header
  updated to the plain brand. Checks pass.
- **Step 3d — done.** 2-section flat sidebar (primary nav + visited recents),
  topbar search/scope removed, active-query chip, and the Ctrl+K Command
  Palette with four scoped tabs and full keyboard navigation. Obsolete
  sidebar/scope components and group-open prefs removed; 30 tests pass.
- **Step 3e — done.** Theme switched inside the footer راهنما menu; sidebar
  left-aligned (`dir="ltr"`), desktop-resizable (234–500px, persisted via
  `--sidebar-width`), with collapsible پین‌شده‌ها/اخیرها sections and portal
  `...` menus for pin/copy-link/delete. 34 tests pass.
- **Step 4 — done.** Static `/p/<slug>` detail pages with calm layout, real
  install commands, taxonomy chips, deterministic related projects, metadata
  rail, JSON-LD + safe serialization, and Command Palette navigation via real
  anchors. Tests added for JSON-LD and project-detail helpers; default and
  `/sudo98` base builds verified.
- **Step 5 — done.** Secondary pages (`/needs-support`, `/sponsors`,
  `/roadmap`, `/submit`) on shared `PageShell`, Plugins-style `/tags`
  directory, Command Palette link to `/tags`, compact single-row home topbar
  with active-only chips row, `/p/<slug>` support link to `/needs-support`,
  and submit helper tests. Default and `/sudo98` base builds verified; Step 7
  (GitHub Actions + README + public repo + first push) is next.
- **Step 7 — done.** Added GitHub Pages deploy workflow (Node 26, pnpm 12.29.0,
  design/astro/test checks, env from `configure-pages` + `github.repository`),
  weekly/manual stats sync workflow (commits only non-empty `stats.json`),
  minimal `404.astro` on `PageShell`, Persian-first `README.md`, and `.env*`
  gitignore rule with `!.env.example`. Phase 1 MVP is complete; still no
  commits/pushes made.
- **Step 8 — done.** Layout + responsive pass: 4px-higher shared header row,
  tighter `sudo98` gap, fixed toggle geometry, 1024px drawer breakpoint,
  compact single-line filter rail, floating bottom project count with bottom
  clearance, auto-fill card grid, and card overflow hardening. Verified
  360/768/1024/1280/1600 viewports, toggle alignment open/collapsed with the
  filter rail active, drawer open/close, and bottom status clearance. Checks
  pass (50 tests).
- **Step 9 — done.** Project page Markdown sidecars (safe renderer + sanitizer
  + search/JSON-LD plain text), links/videos schema and normalized media,
  click-to-load YouTube/Aparat embeds with plain watch fallback, icon-only link
  row with Persian labels, categories/tags split, filtered info rail, header
  without toggle/sidebar with brand on physical left. Template, contributing
  docs, tests and AGENTS updated; default and base-path builds pass.
- **Step 10 — done.** Shared sidebar on every page (same toggle geometry, persisted collapsed state, mobile drawer, catalog links via url-state helpers, footer theme row), project page reordered to full-width sections with compact stats/Iran-facts strips and no info rail, language chip from `stats.json` hidden for fonts, and accessible verified install tabs with OS labels, visitor-OS preselection, script warnings/review links, Paqctl Windows client label and TheFeed Docker README link. 77 tests pass; default and `/sudo98` base builds verified.
- **Step 11 — done.** Project page redesigned as an LTR workspace layout: compact header (same height as sidebar, `sudo98 /` home link when collapsed/drawer, name + accessible overflow menu, Share with native/fallback, About toggle), main column (name, repo owner, summary, install tabs, description/videos, related projects with name left/stars right) and persisted collapsible GitHub-style About panel on the right (moves under main below 1024px). Removed breadcrumb/stats row/categories/Iran section and old hero extras; added repo owner/report/share/About helpers, grouped install-tab support (Vazirmatn's dnf packages in one tab), `font` interface value and Vazirmatn data fix. Updated docs and tests; checks and default/`/sudo98` base builds verified.
- **Step 12 — done.** Project page polish: one LTR terminal window for install commands (dots + method-only tabs, OS suffix only for duplicate managers in separate tabs, `$`/`>` prompt, per-command copy buttons, grouped dnf `#` comments, kept script warnings/guides), developer user icon with accessible label, About panel `تگ‌ها` label, no `persian_support` chip, short `iran_link` tags with `general`/`unknown` hidden, compact short-name platform links line, related-card one-line summaries. Updated tests/docs; checks and default/`/sudo98` base builds verified.
- **Step 13 — done.** Flat project page: added strict UI Style rules to `AGENTS.md`; About panel flat and docked full-height to the right edge with `border-s` only and line-separated sections; icon-only «جزئیات» toggle while Share keeps icon + label; shared symmetric 48px header geometry vertically centers header buttons; sidebar recents exclude the whole `persian-support` group including legacy stored entries. Tests/docs updated; checks verified.
- **Step 14 — done.** Claude-style search dialog: LTR chrome with `dir="auto"` Persian text, no magnifier, single clear-or-close X, left-aligned horizontal tabs, compact single-line rows, recent projects/tags when empty, kbd footer hints with ← → change-section hint only when empty, arrow tab switching only when input empty, focus trap with normal Tab order, and a fully transparent layout-neutral backdrop (no scroll lock/dim/blur). Added recent-projects storage and tests; checks verified.
- **Step 15 — done.** Dark theme sidebar/canvas colors swapped (sidebar lighter) and softened with AA text contrast; transparent mobile drawer/search backdrops with border + shadow panels; empty-content workspace header bars removed while the sidebar toggle stays at the shared position; mobile search dialog anchored to the top; active-filter rail height reserved and scrollbar gutter stabilized so cards never jump. Checks and browser inspection verified.
- **Step 16 — done.** Sidebar «همه دسته‌ها» now links directly to `/tags`; search dialog tabs reordered to `همه | پروژه‌ها | تگ‌ها (topics) | دسته‌ها (other facets) | جایگزین‌ها` with default «همه», mixed results there and accent-colored project icons, and a taller fixed dialog size (`h-128`) across all tabs/states; `/tags` switched to an LTR directory layout (names left, counts right, Persian `dir="auto"`), tidy flat spacing, and zero-count rows/groups hidden. AGENTS.md updated; checks and browser inspection verified.
- **Step 17 — done.** Regenerated `public/favicon.svg` (exact copy) and `public/favicon.ico` (16/32/48 rasterized) from `public/sudo98.svg`, added the 24px mark next to `sudo98` in the sidebar header via BASE_URL-aware paths without moving the toggle, and verified `/sudo98/` base asset URLs. No dependencies added; checks passed.
- **Step 18 — done.** Removed the sidebar header mark (text-only `sudo98` tucked closer to the shared toggle without moving it); wired `public/sudo98.svg`-derived `favicon.svg`/`favicon.ico` through base-aware `<link>` tags on every page; added the `--sidebar-fg`/`text-sidebar-fg` token so all sidebar nav text and icons (primary nav, Pinned/Recents items, «همه دسته‌ها» and help) are bright white in dark themes and readable in light, keeping the toggle, section titles and chevrons muted; made the mobile drawer full width with its close button visible; and added dependency-free mobile horizontal swipe open/close handlers that ignore short/vertical gestures, inputs, horizontal scrollers and the open search dialog. Added swipe unit tests; checks and browser tests passed.
- **Step 19 — done.** Catalog toolbar active-filter rail now renders only when at least one chip is active (no empty bordered row) while keeping fixed height when present; project cards are LTR with name left + single badge right, wrapping names, RTL summaries, left-aligned tags/stats/icons, deduped install-method tags from `package_managers` replacing the install command box, and a whole-card stretched title anchor with real external icon links and no nested anchors; `/submit` flattened into a centered max-w-3xl line-separated column, unboxed form, RTL prose with every path/command/English term in `<bdi dir="ltr">`, LTR draft/template code blocks, and collapsed `<details>` holding the Pull Request steps and YAML template while keeping fields/draft logic and mobile one-column stacking. Updated docs; checks and browser inspection verified.
- **Step 20 — done.** Removed the card top badge (grid/list) so project names use the full width while badge/Iran info stays on the detail page; added a dynamic `license` taxonomy filter and made every card tag (topics, Persian support, license, deduped install methods) a real above-overlay anchor to the matching catalog facet with hover/focus states, active chip/removal/back-button support; linked the project page license fact to its filter; changed the `/submit` live draft preview to show only YAML fields (no heading/fences/note) while keeping the full Markdown/YAML draft for the copy button and Issue URL. Updated tests/docs; checks verified.
- **Step 21 — done.** Project pages now render the shared About component inline on mobile before related projects, while the header details button opens it as a rounded scrollable floating sheet with a title + X and transparent outside-tap backdrop (Esc/X/outside close, desktop docked behaviour unchanged). Sidebar «اخیرها» now mixes recently visited projects with recent tags newest-first (`sudo98-recent-projects` + `sudo98-recent-order`), ignores stale slugs, uses a project icon distinct from `#`, and clarifies the empty state; «پین‌شده‌ها» includes pinned projects (`sudo98-pinned-projects`) with pinned tags, hides pinned projects from Recents, and adds «پین کردن» / «برداشتن پین» to the project page `⋯` menu with base-aware sidebar links and cross-island refresh events. Added pin/recent/ordering tests; checks verified.
- **Step 22 — done.** Raised the existing font-size tokens in `global.css` (13/16/17/20/28px, body uses base token), updated sidebar item row heights to `h-10` and icons to 20px, and verified desktop/mobile layouts. Rebuilt `/submit` as a centered 3-step Persian flow: optional repo link + big copy-AI-prompt button (prompt includes `docs/project-template.yml` and allowed values read from shared type/taxonomy files), paste-YAML textarea with prefilled Issue link (copy fallback when env unset), and collapsed Pull Request instructions. Removed the old multi-field form/draft helpers and updated tests/docs; checks verified.
- **Step 23 (Stage 1) — done.** Added «با هوش مصنوعی» / «ساخت دستی» tabs on `/submit`; the AI flow is unchanged apart from guarding oversized Issue URLs. Built the visual YAML builder (`src/lib/submit-builder.ts`, `ManualBuilder.tsx`): state → raw object → YAML with empty optionals omitted, validated by the shared `projectSchema` plus taxonomy managers; required fields visible, optional fields collapsed; chips for topics/license/platforms/enums (unknown preselected), add/remove install and link rows, catalog license chips + «مجوز دیگر», Latin-only auto slug, live real `ProjectCard` preview + YAML (stacked on mobile), Persian inline errors, missing-item focus list, normalized duplicate-repo warning, gated copy/download/Issue actions with oversized-URL fallback, and try/catch `localStorage` draft + «پاک کردن». Added `tests/submit-builder.test.ts`; checks, build and desktop/mobile browser inspection passed. Follow-up simplified the builder: only repo/name/summary/topics/install fields stay visible and the rest collapse under «بیشتر»; optional schema fields (`license`, `platforms`, and the three enums) omit empty/unknown values with internal defaults; the taxonomy has no «نامشخص» nodes and unknown/empty facts stay hidden across cards, project pages and filters; pasting a GitHub repo fills only empty name/license/website via the public API with an inline status/failure note; the slug field appears only when a Latin auto-slug is impossible; and YAML is hidden behind «نمایش YAML». Stage 2 (AI YAML import into the builder, «باز کردن در فرم») is intentionally still pending.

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
- **E. Submission flow.** `/submit` supports a prefilled GitHub Issue form and a
  YAML PR flow using `docs/project-template.yml`. Both routes are explained on
  `/submit` and in `CONTRIBUTING.md`.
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
  pnpm build` pass (0 errors). Next: Step 3 (URL sync + shortcuts).

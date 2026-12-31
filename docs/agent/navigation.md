# Sidebar, navigation and catalog UI contract

## Shared sidebar and shell

- Every page uses the same shared sidebar (same toggle position, persisted open/closed state, mobile drawer, footer theme row) with no duplicated sidebar markup.
- Sidebar is collapsible and drag-resizable (234–500 px) on the left; the reopen button stays on the same physical edge where the sidebar collapsed.
- Top of sidebar (`sudo98` brand + collapse button) stays `dir="ltr"`.
- Bottom of sidebar has the Claude-style popover menu with `GitHub` (only when `PUBLIC_REPO_URL` is set), `Contributing guide` and the accent `+ ثبت` CTA, plus a theme row. Do not add Settings or Keyboard shortcuts and never show "coming soon" placeholders.
- Sidebar catalog rows are real links built through `src/lib/catalog-links.ts` + `src/lib/url-state.ts` helpers and restore the matching filters.
- Sidebar «همه دسته‌ها» is a direct BASE_URL-aware link to `/tags` (not the search dialog).
- Workspace pages without header content render no top header bar, while the portaled sidebar toggle keeps the shared header-row position.

## Sidebar colours

- Sidebar nav rows use the `--sidebar-fg` / `text-sidebar-fg` token (bright white in dark themes, readable `--fg` in light themes) for both text and icons across primary nav, Pinned/Recents items, «همه دسته‌ها» and the bottom help button.
- The sidebar toggle icon, Pinned/Recents section titles and their chevrons stay muted (`text-fg-muted`).

## Recents and pins

- Sidebar recents never record any `persian-support` tag; legacy stored entries from that group are dropped on load.
- «اخیرها» mixes recently visited projects with recent tags/categories newest-first (`sudo98-recent-projects` + `sudo98-recent-order`, try/catch guarded), drops slugs that no longer exist in the catalog, links project rows base-aware to `p/<slug>`, uses a distinct project icon (tags keep `#`), and shows the project-or-category empty copy. Visiting any `/tags` directory entry records that tag in `sudo98-recent-tags` + `sudo98-recent-order` and refreshes the sidebar.
- «پین‌شده‌ها» includes pinned projects (`sudo98-pinned-projects`, try/catch guarded) alongside pinned tags (`sudo98-pinned-tags`), never repeats a pinned project in Recents, and the project page `⋯` menu includes «پین کردن» / «برداشتن پین». Pinning tags happens only from sidebar rows' `⋯` menu (Recents or pinned) on desktop and touch; `/tags` has no pin buttons or pin-manager toggle. Existing saved pins keep working. Sidebar/header islands refresh through one shared collections event.

## Sidebar customisation

- Rows are customised from the footer `⋯` help menu's portaled «سایدبار» submenu (accessible label only; no in-panel title, no locked-row or empty-text labels).
- The flat list contains the primary rows (search, submit project, all projects), optional presets and every curated collection from `src/data/collections.yml` (empty collections stay listed muted but render no sidebar link).
- Every row can be hidden/unhidden and reordered with its pointer/keyboard drag handle, including search, submit project and all projects.
- The submenu opens on hover/click/keyboard beside the menu on desktop and as the mobile overlay with a top «بازگشت» row.
- Hidden ids (`sudo98-sidebar-hidden`) and order (`sudo98-sidebar-order`) persist with try/catch; new items default visible and append, legacy stored orders load as saved, and the icon-only bottom reset button («بازنشانی») restores both.
- The `⋯` help trigger/footer and the `sudo98` brand home link always stay, and hiding search never disables `Ctrl+K` or `/`. Menus portal above all page content.

## Command palette

- Shortcut: `Ctrl+K` / `/`. Dialog is an LTR overlay while Persian text uses `dir="auto"`.
- No magnifier icon and exactly one right-side × button (clears text when present; closes when empty, same as Esc).
- Horizontal left-aligned tabs: `همه | پروژه‌ها | تگ‌ها | دسته‌ها | جایگزین‌ها | توسعه‌دهنده‌ها` (default «همه»; تگ‌ها = tags group, دسته‌ها = every other facet group except developers, جایگزین‌ها = alternative_to matches, توسعه‌دهنده‌ها = repository-owner developers).
- Compact single-line rows with a small icon. An «اخیر» recent section appears when the input is empty (up to 5 recent projects in `sudo98-recent-projects`, try/catch guarded, plus existing recent tags and developers).
- «همه» mixes project, developer and tag/category results; project rows there carry a small accent-coloured icon so they stand out.
- The «توسعه‌دهنده‌ها» tab lists developers with name and project count, searches by developer name or GitHub username, shows recent developers when the input is empty and falls back to all developers sorted by project count otherwise. Selecting any developer row applies the `developer` facet, records the developer in sidebar Recents, and navigates to the filtered catalog from workspace pages.
- Queries matching a developer name or GitHub username show a developer row («نمایش همه پروژه‌های <name>») in «همه» and «پروژه‌ها»; selecting it applies the `developer` facet, records the developer in sidebar Recents, and navigates to the filtered catalog from workspace pages. Keyboard arrow/Enter navigation and the active-row index cover every tab including developers.
- Footer hints use visible `kbd-key` boxes: Esc/↑↓/Enter on the left, and ← → «تغییر بخش» on the right only when the input is empty.
- Left/Right arrows change tabs only when the input is empty (otherwise native cursor movement); Tab keeps normal focus order but focus stays trapped inside the dialog.
- Dialog is taller (`h-128`) and keeps a fixed width and height in every state/tab (capped to the viewport on mobile); only the results area flexes and scrolls, and the footer never changes height.
- Backdrop is fully transparent with no scroll lock, layout shift, shrink, dim or blur; only the dialog's own 1px border and shadow separate it, and clicking outside closes. On mobile the dialog anchors to the top of the viewport.

## Mobile drawer

- Backdrops are transparent (never `bg-fg`); the drawer panel is separated by border and shadow. The open drawer covers the full viewport width with its close button visible.
- Below the `lg` breakpoint, clearly horizontal touch swipes (at least 60 px) open the drawer left to right and close it right to left. Swipes starting inside inputs or actually horizontally scrollable elements (code blocks, tabs) and swipes while the search dialog is open are ignored.

## Brand assets

- `public/sudo98.svg` is the single logo source; `public/favicon.svg` is an exact copy and `public/favicon.ico` is rasterised from it (never redraw).
- Favicon links resolve through `withBase()` on every page (including under `/sudo98/`). The sidebar header shows only the `sudo98` text, tucked closer to the toggle without moving the toggle itself.

## `/tags`, toolbar and cards

- `/tags` uses an LTR main layout like project pages (names left, counts right, Persian text `dir="auto"`), reserves enough top space on mobile for the title to clear the shared menu toggle, and renders a compact flat directory with no card backgrounds, watermark art, carousel, dots, or old «بیشتر» toggle. Zero-count entries and empty sections are hidden.
- Directory sections stay in this order with Persian headings: **کاربرد** (synthetic «برنامه‌های گرافیکی» `gui` entry first, then categories), **سیستم** (platforms with Linux always before Windows), **زبان‌ها** (programming languages from GitHub stats, linked with `?language=...` and recorded in sidebar Recents like every other entry), **توسعه‌دهنده‌ها** (repository-owner developer names with project counts, most projects first, linked with `?developer=...` and recorded in sidebar Recents like every other entry), **برنامه‌ها و افزونه‌ها** (Obsidian, VS Code, Browser extension), **تگ‌ها** (other tags, split into the subgroups below and sorted by project count within each), **پکیج‌منیجرها**, **مجوزها**. Main section titles use primary text at the larger section size, with a thin divider between sections. Every section has a keyboard-accessible header button with chevron and total entry count: **کاربرد** and **سیستم** start open, the rest start closed, and open/closed state persists in `sudo98-tags-open-sections` (try/catch guarded, malformed values fall back to defaults).
- Scope chips sit under the search box: **همه** plus one per non-empty section. They wrap on mobile with no horizontal scrolling. The selected scope limits both the visible sections and search target, and its section opens automatically. While a query is active, matching sections open automatically without overwriting the saved open state; toggling headers during a search/scope is temporary, and clearing the query or returning to **همه** restores the previously saved state.
- Each entry is one compact clickable row (small icon, label, project count) in a 2-column grid on mobile/tablet and 4 columns on desktop, with no horizontal scrolling and only a soft hover background. Clicking an entry records it in sidebar Recents so it can be pinned from that sidebar row's `⋯` menu (desktop hover/focus or always-visible touch trigger); the directory itself has no pin buttons or pin-manager toggle. Long labels wrap to two lines below `lg` and truncate on desktop. Section titles and entry labels align left above/beside their icons; Persian text keeps RTL direction inside an LTR wrapper (`<bdi dir="auto">`) while counts stay LTR. Truncated labels expose their full name via `title`. Icons reuse the shared project-badge glyphs/tones (`ProjectBadgeIcon`) and semantic design tokens through `TagVisual`.
- Below `lg`, `/tags` uses slightly tighter page padding/gaps, smaller `text-xs` entry labels, and 40px-minimum rows while keeping desktop unchanged; generic repeated glyphs (plain topics tag, languages, developers, package managers, licenses) are hidden on mobile while meaningful category, system, app and `cli` icons remain.
- Duplicate entries never appear in two sections. Topics hides `gui`, the three moved app tags, and tags that merely repeat a Usage category via the shared `project-badges.ts` duplicate rules (`farsi`, `game`, `library`, `dev-tools`, etc.); the taxonomy and `?tag=...` URLs remain unchanged.
- Topics is split, in this order, into **برنامه‌نویسی**, **شبکه و امنیت**, **متن و هوش مصنوعی**, **زندگی و بهره‌وری**, **سایر**, indented under «تگ‌ها» behind a thin vertical guide line, with left-aligned small muted subgroup titles and extra spacing between groups. The tag-to-group mapping lives only in `src/lib/topic-groups.ts`; unmapped tags fall back to **سایر**, empty groups are hidden, and no tag is truncated or gated behind a «نمایش همه» button. Search filters every section and subgroup, keeps only groups with matches, and finds category-equivalent tags through their category entry. Search normalization uses the shared Persian helpers.
- The «اخیرها» header has a small trash button when history exists (hover/focus on pointer devices, always visible on touch) that opens an inline confirm and clears only recent tags/projects/order, never pinned items.
- Sidebar pinned/recent tag rows resolve labels and icons through the same `src/lib/tag-presentation.ts` + `TagVisual` rules as the `/tags` directory (for example Linux with «لینوکس» and Obsidian with its icon), including old saved `groupId`/`nodeId` pins. Clicking a sidebar row opens the same filtered catalog URL as the matching directory entry.
- Catalog toolbar: one sticky merged header replaces the old two-row toolbar. Left side keeps the shared sidebar toggle, page title (active collection title or «همه پروژه‌ها»), live result count, and active-filter chips; right side keeps sort (including «تازه اضافه‌شده», `sort=added`, newest added first, persisted like other sorts; see dates in `data-and-search.md`), grid/list toggle, and shuffle with Persian «پروژه تصادفی» tooltip. Each chip shows an icon matching its filter (for example the Android glyph for the Android platform, or search/layers/quick-filter icons for synthetic chips) plus a remove button. «پاک کردن همه» appears only when at least two filters/chips are active. Chips wrap instead of horizontally scrolling, and mobile may wrap the header onto a second line. The right-side control group wraps inside the toolbar with `max-w-full` and the sort select carries `min-w-0 max-w-full`, so the sort menu is never clipped at the physical right edge.
- Catalog cards: LTR card with the project name and a quiet «Name · developer» line at the top; long names wrap cleanly, Persian summary `dir="auto"` (RTL), and left-aligned rows, stats row and icon links.
- Any same-path catalog filter links on the home page (developer, badges, category, language, tags and similar) are intercepted for plain primary clicks: the URL is pushed with `history.pushState` and the parsed filter applies in place without a reload, while Ctrl/middle click still opens a new tab and back/forward restores filters via `popstate`. On incoming filtered URLs the boot script marks `data-catalog-pending` and CSS hides `[data-catalog-content]` until hydration applies the URL state, so the unfiltered SSR list never flashes.
- Cards and the project About panel show derived badges from `src/lib/project-badges.ts` on their own row, then the category, language and normal tags below in plain neutral style. Cards no longer show license, Persian-support or install-method chips (they remain on the project page and in filters). List rows flatten badges, category, language, tags and the overflow counter into one compact wrapping metadata row. No badge field is authored in project content.
- Cards and list rows show the GitHub programming language as a small neutral `font-mono` facet chip linking to `?language=...` when known; unknown/blank languages stay hidden, and the `learning-data` category never shows a language label (including the project About panel). The `language` facet itself behaves like other taxonomy groups for URL state, active chips, counts, sidebar and pins.
- When a shown derived badge already communicates the category — Library for `libraries`, Game for `games`, or Terminal for `terminal` (when the CLI badge is shown) — cards and list rows hide the redundant category chip.
- Derived badges cover Linux, Windows, macOS, Android, Web, Terminal, Obsidian, VS Code, Browser extension, Library and Game. Every badge is icon-only with an `aria-label`; OS badges are grouped first. Fixed order keeps Linux before Windows. Libraries and font projects hide OS badges but keep other badges.
- Normal tags already said by a shown badge, category or language are hidden using case-insensitive comparisons (`tagComparisonKey`), as are repeated tags; the language chip is also hidden when it repeats the category id or label (for example Rust shown once). The generic `gui` tag is hidden on catalog cards and list rows only; it stays in data, filters, `/tags` and the project page.
- List rows show «Name · developer» as a wrapping LTR line with the star count pinned to the right end, always put the left-aligned summary on its own line beneath it (text keeps its RTL direction via `bdi dir="auto"`) clamped to two lines, then show one wrapping metadata row with badges, category, language and at most four normal tags (remaining tags collapse into a muted `+N` with their names in the `title`). A stretched title link keeps non-link row space clickable while badge, tag and developer links sit above it.
- Catalog cards and list rows show the developer name beside the project title as «Name · developer» in a small muted `font-mono` style, linked to the matching `?developer=...` facet (`resolveTagHref(..., 'developer', developer)`), or as inert text in `/submit` previews. Long developer names truncate and may wrap below the title on narrow screens; it is not repeated in the metadata row or card footer.
- No install command box, copy button or install-method chips on cards: install methods stay on the project page (install section), in the submit preview data and in filters.
- Every icon-only badge opens one shared portaled popover (label, one-line Persian explanation from `src/lib/project-badges.ts`, and a «دیدن همه» link to the badge's catalog facet). It opens on hover and keyboard focus and on tap for touch (the link inside applies the filter), closes on Escape, outside tap or focus loss, flips above/below and clamps inside the viewport so cards/rows never clip it or push it off screen, and only one popover is open at a time.
- Every card tag (category, language, normal tags) and the title developer link are real anchors to the matching catalog facet with hover/focus styling, active chip, removal and browser history support; badge triggers, tags, developer and icon links sit above the card overlay and never trigger the project link.
- The whole card opens the project through a stretched title-anchor pseudo-element; website and GitHub remain real external anchors above the overlay with no nested `<a>`.

## Keyboard shortcuts

- Shortcuts match `event.code` (layout-independent, Persian-keyboard safe).
- Current bindings: `Ctrl+K` and `/` search, `Ctrl+B` toggle sidebar, `Ctrl+Shift+L` light/dark, `V` grid/list, `Alt+R` and single-key `R` random, `Esc` close/clear.
- Do not add `Ctrl+Shift+V` (view toggle is single-key `V`). Single-key shortcuts never fire while typing.

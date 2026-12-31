# Project detail page contract

## Layout and header

- Project detail pages (`src/pages/p/[slug].astro`) use an LTR layout (only Persian text blocks use `dir="auto"`/`dir="rtl"`).
- No standalone header/theme toggle, breadcrumb, stats row, categories panel, Iran section, or old hero extras (primary badge, language chip, icon link row, footer report link).
- Compact sticky header shares the sidebar header height and topbar toggle geometry, with all header buttons vertically centred. When the sidebar is collapsed or in drawer mode (<1024px), it shows a `sudo98 /` home link before the truncating project name.
- Header left = name + accessible `⋯` overflow menu (copy link, pin/unpin project, open GitHub, report outdated issue only when `PUBLIC_REPO_URL` is set).
- Header right = Share button (icon + label) + icon-only About-panel toggle («جزئیات») with `aria-label`/`title`.
- Share uses `navigator.share` when available and otherwise falls back to copy link + Telegram share. Menus close on Esc/outside click and restore focus.

## Main column

- Order: name, developer (a `User` icon with `aria-label`/`title` «توسعه‌دهنده» plus repo owner parsed from the repo URL; the developer name links to the catalog's `?developer=...` filter, while a separate GitHub/source link opens the repository), Persian summary, install terminal window, description/videos, related cards (name left, stars right, one-line clamped summary below).

## About panel

- One shared `ProjectAbout` component has two variants:
  - At `lg+`: flat and docked to the right edge at full viewport height below the header (16rem wide, sticky, `border-s` only, no radius/shadow/card), toggled by the header button and persisted in `localStorage` (`sudo98-project-about-open`).
  - Below 1024px: no inline About section on the page; About appears only in the rounded, scrollable floating sheet opened from the header details button with a «درباره» title and X button that closes on X, Esc or outside tap with no visible backdrop/overlay. Mobile sheet state starts closed and is not persisted.
- Sections are separated by 1px lines.
- Contents: generic links (website/docs/telegram/donate), derived badges then category and deduped normal tags under «تگ‌ها» (same badge rules and shared component as cards; OS badges stay icon-only, and `gui` remains on this page), license linking to its facet, GitHub programming language under «زبان» linking to its facet when known (hidden for the `learning-data` category), stars, latest release + date, one compact line of short platform names (`Linux · Windows · macOS · Android · iOS · Web`) linking to their facets, needs-support only when true, a short `iran_link` tag (`ایرانی`/`مشارکت ایرانی`/`برای ایرانیان`; `general` and `unknown` stay hidden, and there is no `persian_support` chip), a warning only for `works_in_iran: "no"`, and `alternative_to` only when present.
- Unknown/empty facts stay hidden.
- Store links are rendered in the «نصب» section, not the About panel; generic links stay in About.

## Install commands

- Commands are verified from upstream docs/registries only.
- Each install has `os` (`linux | windows | macos`), optional `label`, optional `tab`, optional `script_url` (required for script installs), and optional paired `guide_label`/`guide_url` (for example Docker docs).
- Commands sharing a `tab` key are alternatives in one tab, each keeping its own `#` comment from `label` and its own copy button that copies only that command — never the prompt, comment or other commands.
- Vazirmatn's two verified dnf packages (`vazirmatn-vf-fonts`, `vazirmatn-fonts-all`) share one dnf tab with short English `#` comments.
- The page renders one LTR mono terminal window with a top bar of three decorative dots + method-only `role=tablist` tabs (OS suffix only when the same manager appears in separate tabs, e.g. `اسکریپت نصب Linux` / `اسکریپت نصب Windows`), a `$` (or `>` for Windows-only) prompt, no extra OS/meta line, visitor-OS preselection (primary first in SSR), and a Persian remote-script warning linking to the script for review.
- The «نصب» section still appears for projects that only have store links, showing icon + store-name buttons opening in a new tab.
- No invented install commands: if unknown, omit installs.

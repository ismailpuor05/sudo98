# Design system and UI rules (strict)

`src/styles/global.css` is the ONLY source of design tokens. Never edit tokens without asking the user.

## Layout style (Claude-inspired minimal workspace)

- No heavy top navbar or hero banner. Main workspace uses a collapsible, drag-resizable, left-docked sidebar + a quiet sticky top search/toolbar + main project grid/list.
- When the sidebar is collapsed, the reopen button must appear on the same physical edge where the sidebar collapsed.
- Top of sidebar (`sudo98` brand + collapse button) stays `dir="ltr"` so the English brand is never mirrored.
- Sidebar footer popover contains `GitHub` (only when `PUBLIC_REPO_URL` is set), `Contributing guide`, accent `+ ثبت` CTA and the footer theme row. Do not show Settings or Keyboard shortcuts and never show "coming soon" placeholders.
- Themes are defined in `global.css` through `data-theme-preset` (`claude`, `catppuccin`, `onedark`, `github`, `vscode`) + `.dark` class on `<html>`. The current UI only toggles `.dark` via `ThemeToggle`; no preset picker exists. Never put hex colours in `.astro` or `.tsx` files.

## Colours and tokens

- Use semantic tokens only: `bg-canvas`, `bg-sidebar`, `bg-surface`, `bg-surface-2`, `bg-surface-hover`, `text-fg`, `text-fg-muted`, `border-border`, `border-border-strong`, `bg-accent`, `text-on-accent`, `text-accent-text`, `bg-accent-soft`, status colours.
- Derived project badges use the `--badge-*` foreground tokens and their `color-mix` soft fills defined in `src/styles/global.css` (light and dark values). They are flat fills with no gradients or shadows; components use the mapped `bg-badge-*-soft` / `text-badge-*` utilities.
- Never use raw hex/rgb values, default Tailwind palette classes (`slate-*`, `amber-*`, etc.), or the `dark:` prefix.
- Hover-only controls use `.hover-reveal` (and `.facet-card-arrow`) so `@media (hover: none)` keeps them visible on touch devices.

## Typography, radius and spacing

- Font sizes only: `text-xs`, `text-sm`, `text-base`, `text-lg`, `text-xl` (tokens are 13/16/17/20/28 px). Weights only: `font-normal`, `font-light`, `font-bold`.
- No arbitrary `[13px]` values. Sidebar item rows use 16px text, 20px icons and comfortable `h-10`-style row height.
- `font-light` is ONLY allowed together with `text-lg` or `text-xl` and must always use `text-fg`; never combine it with `text-xs`, `text-sm` or `text-base`. Use it for page/section titles, big stats, empty states and 404. `scripts/check-design.sh` enforces this.
- Radius only: `rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-full`.
- Use `dir="auto"` on project names/summaries for mixed Persian/English text; use `dir="ltr"` + `font-mono` (`.code-block`) for install commands, versions, slugs and `<kbd>` chips.

## RTL and interactions

- Use logical utilities (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`, `text-end`) inside RTL containers. Never `ml-/mr-/pl-/pr-/text-left/text-right`.
- Card project title and GitHub icon links must be real `<a>` tags so middle-click opens a new tab natively.
- Keyboard shortcuts must match `event.code` (not `e.key`). Current bindings live in `docs/agent/navigation.md`.

## UI style

- Flat and linear: separate areas with 1px lines (`border-border` / `divide-border`), never nested cards.
- Docked side panels: full-height at the edge like the sidebar; no floating cards or shadows.
- One alignment grid across header, content and panels.
- Secondary actions are icon-only with `aria-label` and a tooltip (`title`), exception: the project header Share action keeps icon + label.
- Little text: quiet compact controls and minimal copy.
- Ask before inventing a new UI pattern.

## Fonts

- Self-host Vazirmatn (300/400/700) and JetBrains Mono (400/700) from `public/fonts` via `@font-face` in `src/styles/fonts.css`.
- Do not install font packages and never load fonts from Google or any CDN.
- `lucide-preact` is the only icon package; use named imports at stroke width ~1.75 with `currentColor`. Inline SVG is allowed only for brand icons it lacks.
- `simple-icons` is used for store/platform brand icons with named imports only.

## Verification

Always run `pnpm check:design && pnpm astro check && pnpm test && pnpm build` before finishing any step.

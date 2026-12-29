# Cleanup audit

Prioritized, low-risk cleanup checklist. Behaviour and visuals must not change.
Items marked **Deferred** need a decision or a larger dedicated change.

## Fix list (highest value / lowest risk first)

- [x] **Remove unused component** — `src/components/explorer/HighlightedLabel.tsx` is not imported anywhere. Delete it.
- [x] **Reuse the shared clipboard helper** — `src/components/CopyTextButton.tsx` duplicates clipboard logic and skips the `copyText` fallback in `src/lib/clipboard.ts` used by other copy buttons. Use the shared helper.
- [x] **Delete obsolete prototype and stale plan** — `docs/sudo98-preview-v5.html` (100 KB visual prototype that loads Google Fonts remotely) and `docs/PLAN.md` (54 KB outdated Phase 1 plan) are superseded by the app and current docs. Remove both. Keep `docs/projects-inbox.md` and `docs/project-descriptions.md`.
- [x] **Refresh user-facing docs** — `README.md` lists a non-existent `/needs-support` page, says the palette has four tabs (it has five), and uses outdated Phase 1 wording; `CONTRIBUTING.md` points to a non-existent `topics` taxonomy group and omits current store link types/tags rules; `ROADMAP.md` still marks Sidebar v2 as Next although it is implemented. Update them to match the current code.
- [ ] **Shorten and split `AGENTS.md`** — it is a 92-line wall of long contract paragraphs with outdated Phase 1/2/3 sections and references to a non-existent `src/styles/dock.css`. Keep current rules and a project map in `AGENTS.md`; move detailed UI/data/submit contracts to files under `docs/agent/`. State that the branch is `main`.

## Deferred (do not change now without a decision)

- **Split oversized files** — `src/components/submit/ManualBuilder.tsx` (2,411 lines), `src/lib/submit-builder.ts` (1,490 lines), and `src/components/explorer/CommandPalette.tsx` (741 lines). Explicitly deferred: high regression risk in interactive flows; splitting is a large refactor.
- **Stats sync error handling** — `scripts/sync-stats.mjs` writes `{ generated_at: null, projects: {} }` on catch and overwrites `src/data/stats.json` with partial results when some projects fail. The workflow guards only the zero-project case in `.github/workflows/sync-stats.yml`. Needs a decision on whether to keep/merge previous stats per project.
- **No `packageManager` field** — `.github/workflows/*.yml` pin pnpm `12.29.0` manually because `package.json` has no `packageManager` entry. Adding it affects local tooling; needs a decision.
- **Outdated sidebar footer comment** — `src/components/explorer/sidebar/SidebarFooter.tsx` mentions “Phase 1” / “Phase 2” while theme presets, sidebar resizing, and customization already exist. Comment-only change; handle during the AGENTS/docs pass if convenient.

## Security & privacy notes (listed, not changed)

- **Personal email in public git history** — commits are authored as `mohammad-05 <m05.esmaeilip@gmail.com>`, visible to anyone cloning the public repository. Changing this needs history rewriting and maintainer approval.
- **No CSP / security headers** — the site is static GitHub Pages (`.github/workflows/deploy.yml`) and `src/layouts/BaseLayout.astro` injects inline boot CSS/JS and JSON-LD. Adding a CSP would require hashes/nonces or config and may break first-paint scripts; needs a decision.
- **Direct browser requests to GitHub API** — pasting a GitHub repo URL in the `/submit` builder calls `https://api.github.com/repos/...` from the visitor's browser (`src/lib/submit-builder.ts`), exposing the visitor's IP to GitHub and sharing unauthenticated rate limits. This is visible in `ManualBuilder.tsx`; changing it requires a server/proxy or removing autofill.
- **Local storage holds draft/submission text** — `/submit` keeps the form draft and YAML in `localStorage` (`sudo98-submit-builder`). This is local-only, but shared devices/browser profiles could read it; no clear-on-close behaviour exists.

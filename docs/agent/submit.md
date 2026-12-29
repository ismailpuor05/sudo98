# `/submit` flow contract

- `/submit` uses one centred flat column (`max-w-3xl`) with two flat accessible tabs: «با هوش مصنوعی» and «ساخت دستی».
- State lives in `src/components/submit/` (`SubmitTabs`, `SubmitForm`, `ManualBuilder`) with pure helpers in `src/lib/submit.ts`, `src/lib/submit-builder.ts`, `src/lib/command-detect.ts`.

## «با هوش مصنوعی» tab

- Three-step flow: optional repo input + one big «کپی دستور برای هوش مصنوعی» button built from `docs/project-template.yml` and allowed values read from the real type/taxonomy files, the ChatGPT/DeepSeek instruction, and a YAML textarea.
- The GitHub Issue action is copy-only when `PUBLIC_REPO_URL` is unset. Oversized Issue URLs warn and fall back to copy.
- The prompt tells the AI to use only repository/official-doc facts, write a Persian summary, never invent stars/versions/licenses/installs, treat every field except name/summary/repo/category as optional (omitting unknown optional fields), and follow the real install contract (manager/command/os, one primary at most, `script_url` for script, shared `tab` + short label for alternatives, paired `guide_label`/`guide_url`).
- The prompt also states: at most one link per type (Telegram only `https://t.me/...`, store links https on official domains for `google_play`/`fdroid`/`flathub`/`microsoft_store`/`firefox_addon`/`chrome_extension`/`cafebazaar`/`myket`), only canonical YouTube/Aparat watch URLs for videos, needs_support/support_note/support_url rules, and to ask for the README if it cannot open the link.
- Persian prose stays RTL with paths/commands/English terms in `<bdi dir="ltr">`; Pull Request steps, env-gated links and the template live inside a collapsed `<details>`.
- «باز کردن در فرم» parses pasted YAML client-side with `js-yaml` (stripping outer Markdown code fences), imports installs (including grouped `tab` second commands and labels), store/generic links, videos and all other builder fields, and switches to «ساخت دستی».
- Only unparseable YAML or a non-mapping document stays on the AI tab with a Persian error and line number; schema/taxonomy validation errors still open in the builder with values preserved, inline errors marked touched and collapsed sections opened.
- Unknown top-level/install/link keys are ignored with a non-blocking warning in the builder. Opening over a non-empty existing draft asks for inline confirmation before replacing it.

## «ساخت دستی» builder

- Validates with the same `projectSchema` plus taxonomy package-manager ids; state → raw object emits only chosen values, omitting empty optional fields, `unknown` enums and schema defaults.
- Visible fields: repo link, name, Persian summary, category, tags and one unified «دستور یا لینک را بچسبان» input.
- The paste input detects a package manager from a pasted command (`npm`, `yarn`, `pip`, `uv`, `nuget`, `script`, `cargo`, `go`, `winget`, `pacman`, `aur`/`yay`, `brew`, `apt`, `dnf`) or an official store URL. The detected kind/manager/store is shown and editable; ambiguous input asks the user to choose instead of guessing.
- Added installs render as editable rows with OS, a short `#` comment (`label`), primary flag, optional advanced metadata and «+ دستور دوم» which shares the existing `tab` key so both commands render in one tab with separate copy buttons.
- Added store links render in a «لینک‌های استور» list. Generic links (`website | docs | telegram | donate`) remain in «بیشتر».
- All other fields live inside one collapsed «بیشتر» section: license chips + «مجوز دیگر», platform chips, optional `persian_support`/`works_in_iran`/`iran_link` chips that can be toggled off, interfaces, `alternative_to`, generic links, videos, needs/support.
- Only name, summary, repo, one category and (when applicable) the slug are required; tags are optional.
- Pasting a GitHub repo link triggers a debounced public GitHub API autofill that fills only empty name, license, website link and platforms when explicit platform topics exist, shows which fields were filled, and on failure/rate limit shows a quiet inline note so the user can type values manually.
- Latin names auto-generate the kebab-case slug; the slug field appears only for Persian/mixed or otherwise non-Latin names that cannot be auto-generated.
- Live preview renders the real `ProjectCard` in inert `preview` mode (stacked under the form on mobile); generated YAML stays hidden behind a «نمایش YAML» `<details>` toggle.
- Inline Persian errors and a missing-items list open sections, scroll and focus the field; duplicate repos warn non-blockingly after URL normalization.
- Copy YAML, download `.yml` and the prefilled GitHub Issue stay disabled until valid (Issue only when `PUBLIC_REPO_URL` is set; oversized URLs warn while copy/download remain available).
- Drafts persist in `localStorage` (`sudo98-submit-builder`, try/catch) with «پاک کردن».

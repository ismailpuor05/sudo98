# Self-hosted fonts

These files are served directly from `public/fonts`; nothing is loaded from Google Fonts or a CDN, and no font packages are installed.

| File | Family | Weight |
|---|---|---|
| `Vazirmatn-UI-Light.woff2` | Vazirmatn | 300 |
| `Vazirmatn-UI-Regular.woff2` | Vazirmatn | 400 |
| `Vazirmatn-UI-Bold.woff2` | Vazirmatn | 700 |
| `JetBrainsMono-Regular.woff2` | JetBrains Mono | 400 |
| `JetBrainsMono-Bold.woff2` | JetBrains Mono | 700 |

The `@font-face` declarations live in `src/styles/fonts.css`. Keep URLs pointing at these exact filenames; do not add new font packages or remote sources.

Licenses: Vazirmatn is SIL Open Font License 1.1 (https://github.com/rastikerdar/vazirmatn); JetBrains Mono is SIL Open Font License 1.1 (https://github.com/JetBrains/JetBrainsMono).

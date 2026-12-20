#!/usr/bin/env bash
set -e
files=$(find src -type f \( -name '*.astro' -o -name '*.tsx' -o -name '*.ts' -o -name '*.html' -o -name '*.css' \) ! -path 'src/styles/global.css' 2>/dev/null || true)

if [ -z "$files" ]; then
  echo "✅ design check passed (no source files yet)"
  exit 0
fi

fail=0
check() {
  if echo "$files" | xargs grep -nE "$2" 2>/dev/null; then
    echo "❌ $1"
    fail=1
  fi
}

check "raw hex color (use tokens in global.css)" '#[0-9a-fA-F]{3,8}\b'
check "arbitrary value like [13px] (use scale)" '\[[0-9.]+(px|rem|em|%)\]'
check "dark: prefix (tokens switch automatically)" '\bdark:'
check "physical direction (use ms-/me-/ps-/pe-/start/end)" '\b(ml|mr|pl|pr|left|right|rounded-l|rounded-r|border-l|border-r)-[0-9a-z\[]|\btext-(left|right)\b'
check "default Tailwind palette color" '\b(text|bg|border|ring|fill|stroke)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|pink|rose)-[0-9]+'
check "font-light with text-xs/sm/base (use text-lg or text-xl, always text-fg)" '\bfont-light\b.*\btext-(xs|sm|base)\b|\btext-(xs|sm|base)\b.*\bfont-light\b'

[ $fail -eq 0 ] && echo "✅ design check passed"
exit $fail

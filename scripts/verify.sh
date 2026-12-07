#!/bin/sh
# Structural verifiers for INVARIANTS.md. Runs every group, then exits 1 if any group failed.
set -u
cd "$(dirname "$0")/.." || exit 1
[ -d src ] || { echo "FAIL: src/ missing"; exit 1; }
fail=0
check() { # $1 = message; $2 = shell pipeline that prints violations
  out=$(sh -c "$2")
  if [ -n "$out" ]; then echo "FAIL: $1"; echo "$out"; fail=1; fi
}
code='grep -rnE --include=*.ts --include=*.tsx'
nocomment='grep -vE ":[0-9]+:[[:space:]]*(//|\*|/\*)"'

# I1: sections and components declare no string literals longer than 2 words outside content/.
check "copy literal outside src/content/ (I1)" \
  "grep -rnE --include=*.ts --include=*.tsx \"[\\\"'\\\`][A-Z][a-z]+ [a-z]+ [a-z]+\" src/sections src/components | grep -v '^src/components/ui/' | $nocomment | grep -v 'throw new Error'"
# I2: only src/shader/ touches GPU APIs or imports shader internals.
check "GPU API outside src/shader/ (I2)" \
  "$code 'navigator(\.|\[.)gpu|getContext[[:space:]]*\(.(webgpu|webgl)|OffscreenCanvas' src | grep -v '^src/shader/' | $nocomment"
check "shader library or shader internals used outside src/shader/ (I2)" \
  "$code '@paper-design/shaders|from \"[./]*shader/fields' src | grep -v '^src/shader/' | grep -v 'import type'"
# I3: animation loops only in shader/interactions/components; a reduced-motion block exists in CSS.
check "animation loop outside allowed modules (I3)" \
  "$code 'requestAnimationFrame|setInterval|\.animate\(' src | grep -vE '^src/(shader|interactions|components)/' | $nocomment"
check "no prefers-reduced-motion block in base.css (I3)" \
  "grep -q 'prefers-reduced-motion' src/styles/base.css || echo src/styles/base.css"
# I4: raw colors only in tokens.css (properties only, so id selectors do not match).
check "raw color outside tokens.css (I4)" \
  "grep -rnE --include=*.css ':[^;{]*(#[0-9a-fA-F]{3,8}\b|\b(rgba?|hsla?|oklch|oklab|lab|lch|color)\()' src/styles | grep -v '^src/styles/tokens.css' | grep -v 'color-mix' | $nocomment"
check "raw color in a utility class outside tokens.css (I4)" \
  "$code '\\[[^]\"'\\''[:space:]]*(#[0-9a-fA-F]{3,8}\\b|\\b(rgba?|hsla?|oklch|oklab|lab|lch|color)\\()' src | grep -v '^src/components/ui/' | $nocomment"
# I4: a color and a type role must not share a name, or text-<name> sets the color instead of the size.
check "theme color and text role share a name (I4)" \
  "t=src/styles/tokens.css; for n in \$(sed -nE 's/^[[:space:]]*--text-([a-z0-9-]+):.*/\\1/p' \$t); do grep -qE \"^[[:space:]]*--color-\$n:\" \$t && echo \$n; done"
# Design system: type and corners come only from the theme roles (text-display…text-label, rounded-card/inner/
# pill/badge), never from one-off arbitrary values. rounded-[inherit] is allowed: an overlay copies its card's corner.
check "arbitrary type or radius value in a utility class (design system)" \
  "$code '(text|leading|tracking|rounded)-\\[' src | grep -v 'rounded-\\[inherit\\]' | grep -v '^src/components/ui/' | $nocomment"
# I5: only CaseDrawer.tsx imports the Drawer from components/ui/drawer; nothing calls showModal.
check "Drawer imported outside src/sections/case/CaseDrawer.tsx (I5)" \
  "$code 'ui/drawer(\\.tsx)?\"' src | grep -v '^src/sections/case/CaseDrawer.tsx' | grep -v '^src/components/ui/' | $nocomment"
check "showModal used (I5)" \
  "$code 'showModal\\(' src | $nocomment"
# I10: no monospace type anywhere.
check "monospace font used (I10)" \
  "grep -rniE 'monospace|plex mono|ui-monospace|font-family:[^;]*mono' src/styles src/sections src/components"
# I8: no HTML parsing of content, and no dangerouslySetInnerHTML anywhere (the vendored ui/ files included).
check "HTML parsing API used (I8)" \
  "$code 'innerHTML|outerHTML|insertAdjacentHTML|DOMParser|createContextualFragment|setHTMLUnsafe|document\\.write|srcdoc' src | $nocomment"
check "dangerouslySetInnerHTML used (I8)" \
  "$code 'dangerouslySetInnerHTML' src | $nocomment"
# AccentToken names exist as --tint-* tokens.
check "AccentToken without a --tint-* token" \
  "for t in \$(sed -nE 's/^export type AccentToken = (.*);/\\1/p' src/content/types.ts | tr -d '\\\" ' | tr '|' ' '); do grep -q -e \"--tint-\$t:\" src/styles/tokens.css || echo \$t; done"
# Design system: every class merge uses the brand-aware cn, so brand sizes and radii survive a merge.
check "cn imported from the package outside src/lib/utils.ts (design system)" \
  "grep -rnE --include=*.ts --include=*.tsx 'from \"cn(/[a-z]+)?\"' src | grep -v '^src/lib/utils.ts:'"
exit $fail

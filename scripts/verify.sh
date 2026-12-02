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
code='grep -rnE --include=*.ts'
nocomment='grep -vE ":[0-9]+:[[:space:]]*(//|\*|/\*)"'

# I1: sections and components declare no string literals longer than 2 words outside content/.
check "copy literal outside src/content/ (I1)" \
  "grep -rnE --include=*.ts \"[\\\"'\\\`][A-Z][a-z]+ [a-z]+ [a-z]+\" src/sections src/components | $nocomment | grep -v 'throw new Error'"
# I2: only src/shader/ touches GPU APIs or imports shader internals.
check "GPU API outside src/shader/ (I2)" \
  "$code 'navigator(\.|\[.)gpu|getContext[[:space:]]*\(.(webgpu|webgl)|OffscreenCanvas' src | grep -vE '^src/(shader|scene)/' | $nocomment"
check "shader internals imported outside src/shader/ (I2)" \
  "$code 'shader/(webgpu|webgl|backend)' src | grep -v '^src/shader/'"
# I3: animation loops only in shader/interactions/components; a reduced-motion block exists in CSS.
check "animation loop outside allowed modules (I3)" \
  "$code 'requestAnimationFrame|setInterval|\.animate\(' src | grep -vE '^src/(shader|scene|interactions|components)/' | $nocomment"
check "no prefers-reduced-motion block in base.css (I3)" \
  "grep -q 'prefers-reduced-motion' src/styles/base.css || echo src/styles/base.css"
# I4: raw colors only in tokens.css (properties only, so id selectors do not match).
check "raw color outside tokens.css (I4)" \
  "grep -rnE --include=*.css ':[^;{]*(#[0-9a-fA-F]{3,8}\b|\b(rgba?|hsla?|oklch|oklab|lab|lch|color)\()' src/styles | grep -v '^src/styles/tokens.css' | grep -v 'color-mix' | $nocomment"
# I5: only CaseDialog shows or closes a dialog.
check "showModal/dialog close outside caseDialog.ts (I5)" \
  "$code 'showModal\(|dialog[A-Za-z]*\.close\(' src | grep -v '^src/components/caseDialog.ts'"
# I8: no HTML parsing of content.
check "HTML parsing API used (I8)" \
  "$code 'innerHTML|outerHTML|insertAdjacentHTML|DOMParser|createContextualFragment|setHTMLUnsafe|document\.write|srcdoc' src | $nocomment"
# AccentToken names exist as --tint-* tokens.
check "AccentToken without a --tint-* token" \
  "for t in \$(sed -nE 's/^export type AccentToken = (.*);/\\1/p' src/content/types.ts | tr -d '\\\" ' | tr '|' ' '); do grep -q -e \"--tint-\$t:\" src/styles/tokens.css || echo \$t; done"
exit $fail

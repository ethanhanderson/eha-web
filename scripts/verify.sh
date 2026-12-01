#!/bin/sh
# Structural verifiers for INVARIANTS.md. Exit 1 on the first violation group.
fail=0
check() { # $1 = message, rest = command that prints violations
  msg=$1; shift
  out=$("$@")
  if [ -n "$out" ]; then echo "FAIL: $msg"; echo "$out"; fail=1; fi
}
# I2: only src/shader/ touches GPU APIs.
check "GPU API used outside src/shader/ (I2)" sh -c "grep -rnE 'navigator\.gpu|getContext\(' src --include=*.ts | grep -v '^src/shader/'"
# I3: animation loops only in src/shader/ and src/interactions/.
check "requestAnimationFrame outside shader/interactions (I3)" sh -c "grep -rn 'requestAnimationFrame' src --include=*.ts | grep -vE '^src/(shader|interactions)/'"
# I4: raw colors only in tokens.css.
check "raw color outside tokens.css (I4)" sh -c "grep -rnE '#[0-9a-fA-F]{3,8}\b|rgba?\(|oklch\(' src/styles --include=*.css | grep -v '^src/styles/tokens.css'"
# I8: no HTML parsing of content.
check "innerHTML/insertAdjacentHTML used (I8)" sh -c "grep -rnE 'innerHTML|outerHTML|insertAdjacentHTML' src --include=*.ts"
# I1: section and component files hold no copy; they read it from src/content/.
check "content import missing in a section (I1)" sh -c "for f in src/sections/intro.ts src/sections/work.ts src/sections/about.ts src/sections/contact.ts src/sections/header.ts; do grep -q 'content/' \$f || echo \$f; done"
exit $fail

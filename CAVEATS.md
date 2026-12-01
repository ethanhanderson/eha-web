# CAVEATS

- C1 — I1 is only partly checked: the verifier flags 3-word capitalized literals in sections/components, not shorter copy. Waits for a lint rule if copy drift shows up.
- C2 — I7 (no invented facts) is prose only; it needs a human read of `caseStudies.ts` against the worksheet.
- C3 — Case-study shots are placeholders until the framed captures land in `public/shots/`.
- C4 — Layout and motion tokens in `tokens.css` are provisional until the reference-site study is done.
- C5 — Unused-parameter errors in `vp check` are expected while bodies are stubs.
- C6 — `ui.availability` ("Open to junior roles, January 2027") is my wording; Ethan has not confirmed it.
- C7 — `scripts/verify.sh` fails the I3 CSS check until `base.css` gets its reduced-motion block in the build stage.

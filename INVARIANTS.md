# INVARIANTS

## I1 — Copy lives in content
Every visible string comes from `src/content/`; sections and components hold no copy except fixed UI labels (e.g. "Close").
Participants: all `render*` functions, `renderCaseBody`
Enforced by: `scripts/verify.sh` (each section imports from `content/`); otherwise prose only (see CAVEATS C1)

## I2 — Only the shader module touches the GPU
Only files in `src/shader/` call `navigator.gpu` or `getContext(`. `mountShader` is the only export used outside it.
Participants: `mountShader`, `createWebGPURenderer`, `createWebGLRenderer`
Enforced by: `scripts/verify.sh`

## I3 — Motion respects the user
WHEN `prefers-reduced-motion: reduce` THE SITE SHALL run no looping or pointer-driven animation: the shader draws one still frame, tilt is off, reveals show at once. CSS transitions above `--dur-fast` are disabled in the same media query.
Participants: `mountShader`, `initTilt`, `initReveal`, `base.css`
Enforced by: `scripts/verify.sh` (rAF only in shader/interactions); e2e test with reduced-motion emulation (planned)

## I4 — Tokens are the only raw values
No raw color (`#hex`, `rgb(`, `oklch(`) appears in CSS outside `src/styles/tokens.css`; components read semantic tokens.
Participants: `src/styles/*.css`
Enforced by: `scripts/verify.sh`

## I5 — One modal case dialog
At most one `<dialog>` is open. Only `CaseDialog` opens or closes it. While open, page scroll is locked and the dialog body scrolls; on close, focus returns to the card that opened it and the hash is cleared.
Participants: `CaseDialog.open`, `CaseDialog.close`, `lockScroll`
Enforced by: `test/caseDialog.test.ts`; e2e test (planned)

## I6 — Case ids are unique and routable
Each `CaseStudy.id` is unique and matches `^[a-z0-9-]+$`; each study has at least one `DeviceShot` with alt text and size; each card's `data-case-id` is a known id.
Participants: `caseStudies`, `renderWork`, `CaseDialog`
Enforced by: `test/content.test.ts`; `CaseDialog.open` throws on an unknown id

## I7 — No invented facts
Case-study text and numbers come from the worksheet or the repos (source pack). No usage metrics that were not observed.
Participants: `src/content/caseStudies.ts`
Enforced by: prose only (see CAVEATS C2)

## I8 — Text is never parsed as HTML
No `innerHTML`, `outerHTML`, or `insertAdjacentHTML` in `src/`; `h()` sets strings as Text nodes.
Participants: `h`, `svg`, all renderers
Enforced by: `scripts/verify.sh`; `test/dom.test.ts`

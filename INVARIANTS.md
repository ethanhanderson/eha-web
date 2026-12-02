# INVARIANTS

## I1 — Copy lives in content

Every visible string comes from `src/content/` (`profile`, `caseStudies`, `ui`). Sections and components hold no copy.
Participants: all `render*` functions, `renderCaseBody`, `CaseDialog`
Enforced by: `scripts/verify.sh` (no 3-word capitalized string literals in sections/components); partial (CAVEATS C1)

## I2 — Only the shader module touches the GPU

Only files in `src/shader/` call `navigator.gpu` or `getContext(`. `mountShader` is the only export used outside it.
Participants: `mountShader`, `createWebGPURenderer`, `createWebGLRenderer`
Enforced by: `scripts/verify.sh`

## I3 — Motion respects the user

WHEN `prefers-reduced-motion: reduce` is on, at load or when it changes at runtime, THE SITE SHALL run no looping or pointer-driven animation: the shader draws one still frame, reveals show at once, the dialog opens and closes without a transition, smooth scroll is off. The animated field also has a visible pause control (WCAG 2.2.2). CSS transitions above `--dur-fast` and all keyframe animations are disabled in the same media query.
Participants: `mountShader`, `initReveal`, `initScrollSpy`, `initCopy`, `CaseDialog`, `base.css`
Enforced by: `scripts/verify.sh` (loops only in shader/interactions/components; a reduced-motion block exists); manual browser check (CAVEATS C8)

## I4 — Tokens are the only raw values

No raw color (`#hex`, `rgb(`, `oklch(`) appears in CSS outside `src/styles/tokens.css`; components read semantic tokens.
Participants: `src/styles/*.css`
Enforced by: `scripts/verify.sh`

## I5 — One modal case dialog

One `CaseDialog` instance and one `<dialog>` exist. Only `CaseDialog` calls `showModal`/`close`. While open, page scroll is locked (one lock handle) and only `.case-dialog__body` scrolls; Esc, backdrop, the close button, and the Back button all close it the same way; on close, focus returns to the plus button of the card whose part was shown, and the hash (`#work/<study>/<part>`) is removed without a scroll jump.
Participants: `CaseDialog.open`, `CaseDialog.close`, `CaseDialog.bind`, `lockScroll`
Enforced by: `scripts/verify.sh` (no showModal/close elsewhere); `test/caseDialog.test.ts`; manual browser check of hash, Esc, focus, scroll lock (CAVEATS C8)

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

## I9 — Works at phone width

At a 390px viewport, no element causes horizontal page scroll, the header fits on one row, every device frame scales to the column (`max-width: 100%; height: auto`), and the dialog fits inside `100dvh` with safe-area padding.
Participants: `base.css`, section CSS, `renderDevice`, `CaseDialog`
Enforced by: manual browser check at 390x844, `scrollWidth == clientWidth` (CAVEATS C8)

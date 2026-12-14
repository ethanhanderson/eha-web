# INVARIANTS

## I1 — Copy lives in content

Every visible string comes from `src/content/ui.ts`. Sections and components hold no copy.
Participants: `renderHero`, `main.ts`
Enforced by: `scripts/verify.sh` (no 3-word capitalized string literals in sections/components); partial (CAVEATS C1)

## I2 — Only the scene touches the GPU

Only files in `src/scene/` call `navigator.gpu` or `getContext(` for WebGL or WebGPU. `mountDesert` is the only export
used outside it.
Participants: `mountDesert`
Enforced by: `scripts/verify.sh`

## I3 — Motion respects the user

WHEN `prefers-reduced-motion: reduce` is on, THE SITE SHALL run no looping animation: the scene draws still frames, the
card expands and collapses without a transition, and the load entrance is skipped. The scene has a visible pause control
(WCAG 2.2.2). CSS transitions other than opacity and all keyframe animations are disabled in the same media query.
Participants: `mountDesert`, `initSceneMenu`, `initEnter`, `base.css`
Enforced by: `scripts/verify.sh` (loops only in scene/interactions/components; a reduced-motion block exists); manual
browser check (CAVEATS C8)

## I4 — Tokens are the only raw values

No raw color (`#hex`, `rgb(`, `oklch(`) appears in CSS outside `src/styles/tokens.css`; components read semantic tokens.
Participants: `src/styles/*.css`
Enforced by: `scripts/verify.sh`

## I8 — Text is never parsed as HTML

No `innerHTML`, `outerHTML`, or `insertAdjacentHTML` in `src/`; `h()` sets strings as Text nodes.
Participants: `h`, `svg`, `renderHero`
Enforced by: `scripts/verify.sh`; `test/dom.test.ts`

## I9 — One viewport at every width

At 1280, 834, 390, and 375 px wide, the page does not scroll in either direction, the card stays inside the viewport,
and the expanded card fits inside `100dvh` with safe-area padding.
Participants: `base.css`, `hero.css`
Enforced by: manual browser check, `scrollWidth == clientWidth` and `scrollHeight == clientHeight` (CAVEATS C8)

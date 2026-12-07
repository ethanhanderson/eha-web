# INVARIANTS

## I1 — Copy lives in content

Every visible string comes from `src/content/` (`profile`, `caseStudies`, `ui`). Sections and components hold no copy.
Participants: all section and component functions (`Bento`, `CaseBody`, `CaseDrawer`, ...)
Enforced by: `scripts/verify.sh` (no 3-word capitalized string literals in sections/components; vendored `src/components/ui/` excluded); partial (CAVEATS C1)

## I2 — Only the shader module touches the GPU

Only files in `src/shader/` import `@paper-design/shaders`, call `getContext(`, or import shader values. `mountFields` is the only runtime export used outside it (sections may `import type { FieldName }`).
Participants: `mountFields`, `FIELDS`
Enforced by: `scripts/verify.sh`

## I3 — Motion respects the user

WHEN `prefers-reduced-motion: reduce` is on, at load or when it changes at runtime, THE SITE SHALL run no looping or pointer-driven animation: every shader field draws its designed still frame (speed 0), the statement pills stop on their first icon, the place chip stays on the location (a static time chip shows beside it from 640px), the load entrance (per-kind, `[data-enter="<kind>"]`) is skipped, the drawer opens and closes without movement, smooth scroll is off. There is no on-page pause control (Ethan's decision, 2026-12-02): the device's reduced-motion setting decides, and fields and pills also stop while off screen or while the tab is hidden (see CAVEATS C19). CSS transitions above `--dur-fast` and all keyframe animations are disabled in the same media query.
Participants: `mountFields`, `initPills`, `initPlace`, `initEnter`, `CaseDrawer`, `base.css`
Enforced by: `scripts/verify.sh` (loops only in shader/interactions/components; a reduced-motion block exists); manual browser check (CAVEATS C8)

## I4 — Tokens are the only raw values

No raw color (`#hex`, `rgb(`, `oklch(`) appears outside `src/styles/tokens.css`: not in CSS, and not as an arbitrary value in a utility class (`bg-[#…]`, `[--x:rgb(…)]`). Templates use theme utilities (`bg-cobalt`, `text-muted`). No theme color shares a name with a text role, so `text-<role>` always sets the size.
Participants: `src/styles/*.css`, the class strings in `src/sections/` and `src/components/`
Enforced by: `scripts/verify.sh`

## I5 — One modal case drawer

`CaseDrawer` (`src/sections/case/CaseDrawer.tsx`) is the only importer of the shadcn `Drawer` (`components/ui/drawer`), and nothing calls `showModal`. `useCaseRoute` drives it from the `#work/<id>` hash. While it is open, Base UI locks page scroll, makes the page behind inert, and starts focus on the drawer title. Esc, the backdrop, the swipe, the close button, and a hash change away all close it through `onClose`. On close the hash is removed and focus returns to the button that opened it. Each study's page shows each fact, the role, and the platform once, and every study uses the same layout.
Participants: `CaseDrawer`, `useCaseRoute`, `CaseBody`
Enforced by: `scripts/verify.sh` (Drawer imported only by `CaseDrawer.tsx`; no `showModal(`); `test/caseDrawer.test.ts` (route, dialog, title, close; scroll lock, inert, and focus return need a real browser and are not covered)

## I6 — Content ids are unique and every bento tile points at real content

Each `CaseStudy.id` is unique and matches `^[a-z0-9-]+$`; each study has a cover `DeviceShot` and 4 to 6 `FeatureView`s (a framed shot, a zoom, and a window inside the image), each with alt text, and no photos of people; `TILES` (all `GROUPS`) shows every study and skill group exactly once, one photo card, shader fields on fewer than half the cards, and every desktop row of each group sums to 6 columns.
Participants: `caseStudies`, `interests`, `TILES`, `Bento`
Enforced by: `test/content.test.ts`, `test/bento.test.ts`; `Bento` throws on an unknown id

## I7 — No invented facts

Case-study text and numbers come from the worksheet or the repos (source pack). No usage metrics that were not observed.
Participants: `src/content/caseStudies.ts`
Enforced by: prose only (see CAVEATS C2)

## I8 — Text is never parsed as HTML

No `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `DOMParser`, or `dangerouslySetInnerHTML` in `src/` (the vendored `components/ui/` included). React renders strings as text, and `Icon` builds icons from data.
Participants: `Icon`, all components
Enforced by: `scripts/verify.sh`

## I9 — Works at phone width

At a 375px viewport, no element causes horizontal page scroll, every card spans the column, and every device frame scales to the card (`max-width: 100%; height: auto`).
Participants: `base.css`, `Bento` (grid classes), `DeviceFrame`
Enforced by: manual browser check at 375x812, `scrollWidth == clientWidth` (CAVEATS C8)

## I10 — Sans only

All type is Inter; no monospace face or `monospace` family anywhere.
Participants: `src/styles/*.css`, `package.json` (no mono font package)
Enforced by: `scripts/verify.sh`

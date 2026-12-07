# REPO_MAP

Ethan Anderson's personal portfolio for GIT 413 (due 2026-12-02). A fixed-width designer portfolio that presents his
identity (AI-assisted web development that is built, reviewed, and tested) and three case studies.
Stack (branch `shadcn-base`): Vite+ (`vp`), React 19, TypeScript, Tailwind CSS v4, shadcn/ui (style base-rhea, preset `b1auPisUq`) on Base UI (`@base-ui/react`). Brand values stay `@theme` variables; shadcn's semantic variables map onto them in `tokens.css`.
Dev server: `vp dev` listens on this Mac's Tailscale address, port 5421 on this branch (`vite.config.ts` reads it from `TAILNET_HOST` or `tailscale ip -4`), so it opens at `http://<tailnet-ip>:5421/` or `http://<magicdns-name>:5421/` from any device on the tailnet. The `localhost-mirror` plugin in `vite.config.ts` also listens on 127.0.0.1 and ::1 and passes each connection (HMR included) to the tailnet server, so `http://localhost:5421/` works on this Mac; the server never binds 0.0.0.0, so the LAN cannot reach it. Without Tailscale, Vite binds 127.0.0.1 only. `vp preview` uses the same settings.

## Branch `shadcn-base` (React + shadcn/ui port, 2026-12-04)

Same page and design as `shader-poster`, rebuilt as React components on shadcn/ui + Base UI. Decisions: Vite, not
Next.js (one static page; the toolchain, tailnet dev server, and tests carry over); the existing content, icon data,
shader mount, Motion helpers, and `init*` interactions stay and run on React-rendered markup through
`useInteraction`, so their tested behavior does not change; the drawer, the copy feedback, and the photo carousel
move to shadcn components (Drawer on Base UI, Sonner, Carousel).

- **app** — `src/main.tsx` (renders `App` into `#app`), `src/app/App.tsx` — `App`: Hero, Contact, Bento, colophon, CaseDrawer via `useCaseRoute`; TooltipProvider + Toaster at the root. `CaseDrawer` loads with the page (a lazy chunk saved only ~19 kB gzip for two extra load paths; not worth it).
- **hooks** — `src/hooks/` — `useFinePointer()` (hover-capable pointer), `usePhotoAutoplay(api, root): PhotoAutoplay` (`PHOTO_MS`, `autoplayRuns(holds)`; Motion timer that fills the current dot and loops the photos; held by pause, reduced motion, off screen, hidden tab, mouse hover, keyboard focus), `useInteraction(ref, init)`, `useCaseRoute(ids): CaseRoute` (`#work/<id>`), `useCopyEmail(email, ui): { copy, state }` (Sonner toast).
- **components** — `src/components/` — `icons/Icon.tsx` — `Icon`, `GlassIcon`, `SkillMark`, `SocialMark`; `IconHint` (tooltip for an icon-only button; fine pointers only; text from content; used by the photo pause button, the project `+` buttons, and the drawer close button); `DeviceFrame`; `ProgressiveBlur` (stacked, masked backdrop blurs; decorative); `ShaderField` (mounts `mountFields` on its own element).
- **components/ui** — `src/components/ui/` — shadcn registry files (base-rhea), owned here: `button` (brand variants `round`, `float`, `quiet`, `accent`), `card` (`variant=\"brand\"` + `tone` + `fill`, `render` for li/section), `badge` (`chip`, `tag`, `glyph` + `tone`), `item` (`fact` + `tone`), `separator`, `scroll-area` (`viewportClassName`, `scrollbars`), `drawer` (no popup text size, so the sheet inherits the page type), `tooltip` (pill, no arrow), `sonner` (pill toast), `carousel`. `src/lib/utils.ts` — brand-aware `cn` (knows the text, radius, shadow and spacing role names); every file imports it (verify.sh).
- **sections** — `src/sections/hero/` — `Hero`, `Monogram`, `PlaceChip`; `src/sections/Contact.tsx` — `Contact`; `src/sections/bento/` — `layout.ts` (`Surface`, `Placement`, `Tile`, `BentoGroup`, `COLUMNS`, `GROUPS`, `TILES`), `Bento.tsx`, `cards.tsx` — `StatementCard`, `FieldCard`, `ProjectCard`, `SkillsCard`; `PhotosCard.tsx` — `PhotosCard`, `photoLabel` (a grid item of its own: the photo card with the caption on a progressive blur, then a dot pill and a pause button under the card); `src/sections/case/` — `CaseDrawer`, `CaseBody.tsx` — `CaseBody`, `FeatureCard`, `HERO_FIELD`, `FEATURE_ASPECT`.
- **kept as is** — `src/content/`, `src/icons/`, `src/shader/`, `src/lib/motion.ts`, `src/interactions/*` (run through `useInteraction`), `src/sections/styles.ts` (`ACCENT`, `ICON` only; `--muted` became `--card-muted-foreground`, `--accent` became `--primary`).
- **tests** — `test/` (happy-dom; React `createRoot` inside `act`, helper `test/render.ts`): `bento.test.ts` (layout data, `<Bento>` headings 01-03, open button), `caseDrawer.test.ts` (`useCaseRoute`, `<CaseDrawer>`, `<CaseBody>`), `app.test.ts` (`<App>`: the drawer opens from a deep link and from a button), `content.test.ts`, `photosCard.test.ts` (`autoplayRuns`, dots, pause toggle, dot pick), `hooks/useCopyEmail.test.ts`, `interactions/{clock,place}.test.ts` (`place` mounts `<PlaceChip>`).

Data flow (React): content -> App -> sections : props (Profile, CaseStudy[], InterestGroup[], PhotoSet, UiCopy);
Bento -> App : onOpenStudy(id); App -> CaseDrawer : openId, onClose; sections -> interactions : root element (useInteraction);
ShaderField -> shader : its element (mountFields).

## Branch `shader-poster` (design variant, 2026-12-02)

Branched from `bento-desert`. Everything follows the brand toolkit poster (see `DESIGN.md`): a text-only hero
(monogram, place chip, stacked wordmark, bio), the contact card, then bento groups that stack top to bottom: the
statement (animated icon pills) beside a Paper mesh-gradient shader card, the case studies (plus button opens a
bottom drawer with shots, text, and stat cards), the skills (tools set in large type with inline badges), and
the photos. Inter only; Nucleo icons; Motion.

## Capabilities (the `shader-poster` vanilla layout, kept for reference; the old modules named here are gone on `shadcn-base`)

- **content** — `src/content/` — all copy and data, typed (I1, I6, I7).
  - `types.ts` — `Profile`, `CaseStudy`, `DeviceShot`, `DeviceKind`, `ProjectStatus`, `AccentToken`, `ExternalLink`, `UiCopy`, `StatementPart`, `StatementPill`, `InterestGroup`, `SkillItem`, `Photo`, `PhotoSet`
  - `profile.ts` — `profile`; `caseStudies.ts` — `caseStudies`; `interests.ts` — `interests`, `photoSet`; `ui.ts` — `ui`
- **lib** — `src/lib/` — `dom.ts` (`h`, `svg`, `Child`), `motion.ts` (`prefersReducedMotion`, `onMotionChange`, `Cleanup`), `scrollLock.ts` (`lockScroll`)
- **icons** — `src/icons/` — generated data: `nucleo.ts` (`NUCLEO`, `NucleoName`; Nucleo UI 18px outline, keeps the caret icons), `logos.ts` (`LOGOS`, `LogoName`; simple-icons, CC0), `glass.ts` (`GLASS`, `GlassName`; Nucleo Glass 24px colored, generated by `scripts/gen-glass.py`), `social.ts` (`SOCIAL`, `SocialName`; Nucleo social-media marks for the contact links)
- **shader** — `src/shader/` — Paper shader fields (I2).
  - `fields.ts` — `FieldName`, `ShaderToken`, `FieldSpec`, `FIELDS`, `isFieldName`
  - `mount.ts` — `mountFields(root): Cleanup` (only runtime entry; one `ShaderMount` per `[data-field]`; follows reduced motion; ShaderMount stops off screen and in hidden tabs; recolor on scheme change)
- **sections** — `src/sections/` — pure DOM builders, no listeners.
  - `ids.ts` — `SECTION_IDS`; `parts.ts` — `ICON`, `icon(name, cls?)`, `glassIcon(name, cls?)`; `styles.ts` — shared class lists (`CARD`, `CARD_TONE`, `ROUND_BUTTON`, `OUTLINE_LINK`, `TAG`, `GROUP_HEADING`, `ACCENT`)
  - `hero.ts` — `renderHero(profile, ui)`; `network.ts` — `renderNetwork(profile, ui)`
  - `bento.ts` — `Surface`, `Placement`, `Tile`, `BentoGroup`, `GROUPS`, `TILES`, `renderBento(studies, groups, photos, ui): HTMLElement[]`
  - `cards.ts` — `statementCard(ui)`, `fieldCard(field)`, `projectCard(study, surface, ui)`, `skillsCard(group)`, `photosCard(set, ui)`
- **components** — `src/components/` — `deviceFrame.ts` (`renderDevice(shot, opts)`), `caseDrawer.ts` (`class CaseDrawer { constructor(host, studies, ui, { mountFields }); open(id, trigger?); close(); openId; bind(root) }`, `renderCaseBody(study, ui)` (one template for every study), `HERO_FIELD`)
- **interactions** — `src/interactions/` — each `init*(root): Cleanup`: `clock.ts` (`initClock`), `copyEmail.ts` (`initCopy`), `enter.ts` (`initEnter`, Motion; one entrance per `data-enter` kind), `photos.ts` (`initPhotos`), `pills.ts` (`initPills`, Motion), `place.ts` (`initPlace`, Motion; the hero's place chip turns between location and time), `pop.ts` (the shared pop: `swap`, `popTo`, `rest`, `TURN_MS`, `EASE_POP`), `text.ts` (`swapText`, `setText`; whole-text scale-and-fade swap)
- **styles** — `src/styles/` — `index.css` (entry: Tailwind, font, then the three files), `tokens.css` (`@theme` brand variables and semantic colors; only raw values, I4), `base.css` (`@custom-variant dark`, `@layer base`), `custom.css` (the few rules utilities cannot express, keyed by data attributes)
- **app** — `src/main.ts` — composition root: render sections, init interactions, mount fields, create the drawer.
- **assets** — `public/shots/<case-id>/` (the framed cover, with bezels and OS desktops baked in by `git413-assets/scripts/compose_os.py`); the drawer's feature row looks into these framed screens at a larger scale (`FeatureView`), so there are no separate crops, `public/photos/`

## Data flow

- content -> sections : Profile, readonly CaseStudy[], readonly InterestGroup[], PhotoSet, UiCopy
- sections -> components : DeviceShot (project cards call renderDevice)
- sections -> shader : FieldName (type only, in `data-field`)
- sections -> app : HTMLElement
- app -> shader : HTMLElement root (mountFields reads `[data-field]`)
- app -> components : document.body, readonly CaseStudy[], UiCopy (CaseDrawer); root (bind: `[data-case-open]` clicks, `#work/<id>`)
- shader -> styles : reads `--shader-*` tokens with getComputedStyle
- app -> interactions : HTMLElement root
- lib -> all : helpers (no edges back into lib)
  No cycles.

## Tests

- `src/content/` — `test/content.test.ts`
- `src/sections/bento/`, `src/shader/fields.ts` — `test/bento.test.ts`
- `src/hooks/useCaseRoute.ts`, `src/sections/case/` — `test/caseDrawer.test.ts`
- `src/hooks/useCopyEmail.ts` — `test/hooks/useCopyEmail.test.ts`
- `src/hooks/usePhotoAutoplay.ts`, `src/sections/bento/PhotosCard.tsx` — `test/photosCard.test.ts` (the timer itself, hover and off-screen holds checked in a browser)
- `src/interactions/clock.ts` — `test/interactions/clock.test.ts`
- `src/interactions/place.ts` — `test/interactions/place.test.ts` (mounts `<PlaceChip>`; the 14s / 2 min cadence and pause-resume; Motion stubbed)
- `src/shader/mount.ts`, `src/interactions/pills.ts` — no unit test (needs WebGL); checked by hand in a browser (CAVEATS C8)
- verifiers — `scripts/verify.sh` (I1, I2, I3, I4, I5, I8, I10, accent tokens), run by `vp run verify`; `vp lint` complexity ≤ 10 (erosion)

## External contracts

- none (static site, no API)

## Structural constraints

- Vite+ toolchain (`vp dev/check/test/build`) — reason: Ethan asked for it. Verifier: `package.json` scripts.
- Vanilla TypeScript, no UI framework — reason: a static one-page site needs none. Verifier: `package.json` dependencies (fonts, motion, shaders).
- Shader code only in `src/shader/` — reason: one place owns fallback and reduced motion. Verifier: `scripts/verify.sh`.
- Raw colors only in `tokens.css` — reason: the brand palette is locked. Verifier: `scripts/verify.sh` (CSS, and arbitrary values in utility classes).
- Utility-first Tailwind; no `@apply`, no component selectors outside `custom.css` — reason: Ethan asked for Tailwind's fundamentals (2026-12-03). Verifier: `scripts/verify.sh` I4 checks; DESIGN.md section 1.

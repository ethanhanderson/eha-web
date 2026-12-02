# REPO_MAP

Ethan Anderson's personal portfolio for GIT 413 (due 2026-12-02). A fixed-width, minimal designer portfolio that
presents his identity (AI-assisted web development that is built, reviewed, and tested) and three case studies.
Layout and motion come from the reference sites (anishfn.ink, hamzaalabou.com, danield.design); type and color come
from his locked brand toolkit (Space Grotesk, Inter, IBM Plex Mono; Palette A).
Stack: Vite+ (`vp`), vanilla TypeScript, plain CSS with custom-property tokens. No UI framework.

## Branch `bento-desert` (design variant, skeleton proposed 2026-12-01)

No header. Hero card (three.js desert, `src/scene/`) with the poster monogram, a time and location chip, the scene
menu, and the name and bio under a progressive blur; a networking card; then the work section (each case study an
eyebrow, headline, and lead, then a gallery of cards with designed visuals, captions, and plus buttons that open
CaseDialog on one part of the study) and a skills bento with photo highlights. Sans only (Inter); icons are Nucleo. Reuses `content`, `lib`, `CaseDialog`, `renderDevice`, `initCopy`, `initClock`.

- `src/scene/` — photoreal Monument Valley: `cycle.ts` (pure clock, sun path, rare weather), `site.ts` (real lat/lon), `heightmap.ts` + `terrain*.ts` (baked AWS Terrain Tiles in `public/scene/`, built by `scripts/bake-terrain.mjs`), `atmosphere.ts` (Takram), `clouds.ts` (Takram, high tier), `plants*.ts` + `variant.ts` (per-visit seed and biome), `film.ts` (grade, halation, grain), `quality.ts` (tiers), `control.ts` (`scene:control` / `scene:state`, types in `src/lib/sceneEvents.ts`)
- `src/scene/desert.ts` — `mountDesert(host): Cleanup` (only entry to `src/scene/`; dispatches `scene:frame`)
- `src/sections/hero.ts` — `renderHero(profile, ui)` (monogram paths, chip, scene menu markup); `network.ts` — `renderNetwork(profile, ui)`; `work.ts` — `renderWork(studies, ui)` (uses `cases.ts` — `renderCases`); `skills.ts` — `renderSkills(groups, photos, ui)`
- `src/interactions/sceneMenu.ts` — `initSceneMenu(root)` (Motion open/close, overrides via `controlScene`); `photos.ts` — `initPhotos(root)`; `gallery.ts` — `initGalleries(root)` (case study carousels, eased glide plus CSS snap)
- `src/content/interests.ts` — `interests: InterestGroup[]` (skills with `logo` or `icon`), `photoSet: PhotoSet` (`public/photos/`, from Ethan's Lightroom library)
- `src/icons/` — generated data: `nucleo.ts` (`NUCLEO`, `NucleoName`; Nucleo UI 18px outline) and `logos.ts` (`LOGOS`, `LogoName`; simple-icons, CC0)
- Data flow: content -> hero/network/bento; icons -> sections; app -> scene : HTMLElement host; scene -> ambient : scene:frame; menu <-> scene : scene:control / scene:state
- Tests: `test/cycle.test.ts`, `test/desert.test.ts`

## Capabilities

- **content** — `src/content/` — all copy and case-study data, typed (I1, I6, I7).
  - `types.ts` — `Profile`, `CaseStudy`, `DeviceShot`, `DeviceKind`, `ProjectStatus`, `EvidenceStep`, `AccentToken`, `ExternalLink`, `UiCopy`
  - `profile.ts` — `profile: Profile`
  - `caseStudies.ts` — `caseStudies: readonly CaseStudy[]`
  - `ui.ts` — `ui: UiCopy` (nav, headings, steps, button labels)
- **lib** — `src/lib/` — shared helpers with no page knowledge.
  - `dom.ts` — `h(tag, attrs, ...children)`, `svg(tag, attrs, ...children)`, `Child`
  - `motion.ts` — `prefersReducedMotion()`, `onMotionChange(cb)`, `Cleanup`
  - `scrollLock.ts` — `lockScroll(): () => void`
- **sections** — `src/sections/` — one render function per page section; pure DOM builders, no listeners.
  - `ids.ts` — `SECTION_IDS`, `SectionId`
  - `parts.ts` — `sectionLabel(text, count?, id?)`, `icon(name, cls?)` (Nucleo, from `src/icons/nucleo.ts`)
  - `header.ts` — `renderHeader(profile, ui)`
  - `intro.ts` — `renderIntro(profile, ui)`
  - `work.ts` — `renderWork(studies, ui)`
  - `process.ts` — `renderProcess(ui)` (the `[data-shader]` host, then the three steps as text)
  - `about.ts` — `renderAbout(profile, ui)` (prose only)
  - `contact.ts` — `renderContact(profile, ui)`
- **components** — `src/components/` — reusable pieces with their own state.
  - `deviceFrame.ts` — `renderDevice(shot, opts)`
  - `caseDialog.ts` — `DialogState`, `class CaseDialog { constructor(host, studies, ui); open(id, trigger?); close(); openId; bind(root) }`, `renderCaseBody(study, ui)`
- **shader** — `src/shader/` — the WebGPU field and its fallbacks (I2).
  - `backend.ts` — `ShaderBackend`, `ShaderCaps`, `FieldUniforms`, `FieldRenderer` (with `onLost`), `backendOrder(caps)`
  - `webgpu.ts` — `createWebGPURenderer(canvas)`; `field.wgsl`
  - `webgl.ts` — `createWebGLRenderer(canvas)`; `field.glsl`
  - `mount.ts` — `mountShader(host): Cleanup` (only public entry; creates its own canvas; wires the host's `button[data-shader-toggle]` pause control)
- **interactions** — `src/interactions/` — small behaviors, each `init*(root): Cleanup` (I3).
  - `clock.ts` — `initClock(root, timeZone)`
  - `copyEmail.ts` — `initCopy(root)`
  - `reveal.ts` — `initReveal(root)` (load entrance for above-the-fold content only)
  - `scrollSpy.ts` — `initScrollSpy(root)`
- **styles** — `src/styles/` — `tokens.css` (only raw values, I4), `base.css`, one CSS file per section/component.
- **app** — `src/main.ts` — composition root: render sections, create `CaseDialog`, mount shader, init interactions.
- **assets** — `public/shots/<case-id>/` — pre-composited device-frame images (bezels from Apple Design Resources).

## Shared types

- `Profile`, `CaseStudy`, `DeviceShot` — `src/content/types.ts`
- `Cleanup` — `src/lib/motion.ts`; every `init*` and `mountShader` return it.
- `FieldRenderer` — `src/shader/backend.ts`; both GPU backends implement it.

## Data flow

- content -> sections : Profile, readonly CaseStudy[]
- content -> components : CaseStudy, DeviceShot
- sections -> components : DeviceShot (work cards call renderDevice)
- sections -> app : HTMLElement
- app -> components : HTMLElement root, readonly CaseStudy[] (CaseDialog)
- app -> shader : HTMLElement host
- shader.mount -> shader.webgpu | shader.webgl : HTMLCanvasElement -> FieldRenderer | null (tried in backendOrder)
- app -> interactions : HTMLElement root
- lib -> all : helpers (no edges back into lib)
  No cycles.

## Tests

- `src/content/` — `test/content.test.ts`
- `src/lib/dom.ts` — `test/dom.test.ts`
- `src/shader/backend.ts` — `test/backend.test.ts`
- `src/components/caseDialog.ts` — `test/caseDialog.test.ts`
- `src/shader/mount.ts` — `test/mount.test.ts`
- `src/interactions/*` — `test/interactions/{clock,copyEmail,reveal,scrollSpy}.test.ts`
- whole page (render, dialog open/close/scroll, shader backend, 390px layout) — `test/e2e/site.e2e.mjs` (not written; checked by hand with agent-browser at 1280px and 390px, see CAVEATS C8)
- verifiers — `scripts/verify.sh` (I1, I2, I3, I4, I5, I8, accent tokens), run by `vp run verify`; `vp lint` complexity ≤ 10 (erosion)

## External contracts

- none (static site, no API)

## Structural constraints

- Vite+ toolchain (`vp dev/check/test/build`) — reason: Ethan asked for it. Verifier: `package.json` scripts and `vite.config.ts`.
- Vanilla TypeScript, no UI framework — reason: the template default; a static one-page site needs no framework. Verifier: `package.json` dependencies (fonts only).
- GPU code only in `src/shader/` — reason: one place owns fallback and pause logic. Verifier: `scripts/verify.sh`.
- Raw colors only in `tokens.css` — reason: the brand palette is locked. Verifier: `scripts/verify.sh`.

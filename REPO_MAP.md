# REPO_MAP

Branch `bento-desert` of Ethan Anderson's site (github.com/ethanhanderson/eha-web). The published portfolio lives on
`main`. This branch is one page only: a photoreal Monument Valley desert scene in a card centered in the viewport, the
controls for that scene, and an ambient glow that washes the page in the scene's current light (the adaptive
background), in light and dark.
Stack: Vite+ (`vp`), vanilla TypeScript, three.js with Takram atmosphere and clouds, Motion, plain CSS with
custom-property tokens. No UI framework.

## Capabilities

- **scene** — `src/scene/` — the desert. `desert.ts` exports `mountDesert(host): Cleanup`, the only entry to the
  module; it dispatches `scene:frame` after each render and falls back to `data-scene="static"`.
  `cycle.ts` (pure clock, sun path, rare weather), `site.ts` (real lat/lon), `heightmap.ts` + `terrain*.ts` (baked AWS
  Terrain Tiles in `public/scene/`, built by `scripts/bake-terrain.mjs`), `atmosphere.ts` and `clouds.ts` (Takram),
  `plants*.ts` + `variant.ts` (per-visit seed and biome), `film.ts` (grade, halation, grain), `quality.ts` (adaptive
  quality tiers), `control.ts` (`scene:control` / `scene:state`).
- **sections** — `src/sections/hero.ts` — `renderHero(ui)`: the section with a visually hidden `h1`, the `[data-scene]`
  card, its maximize button, and the preview panel (time and weather cards, pause, minimize). `parts.ts` — `icon()`.
- **components** — `src/components/ambient.ts` — `mountAmbient(container, scene)`: a tiny canvas that copies each
  `scene:frame`, blurred and fixed behind the card so it fills the page.
- **interactions** — `src/interactions/sceneMenu.ts` — `initSceneMenu(root)`: the Motion FLIP into a near-full-viewport
  card, picks sent with `controlScene`, Escape and minimize release every override. `enter.ts` — `initEnter(root)`.
- **lib** — `src/lib/` — `dom.ts` (`h`, `svg`), `motion.ts` (reduced-motion helpers), `sceneEvents.ts` (event names
  and `SceneControl` / `SceneState` types shared by the page and the scene).
- **content** — `src/content/` — `ui.ts` (all copy, typed by `types.ts`, I1).
- **icons** — `src/icons/nucleo.ts` — generated Nucleo UI 18px outline icons.
- **styles** — `src/styles/` — `tokens.css` (only raw values, I4), `base.css` (reset, page frame), `hero.css`.
- **app** — `src/main.ts` — composition root: renders the card and the terrain credit, then wires the menu, the glow,
  and the lazily loaded scene.
- **assets** — `public/scene/` (terrain, stars, preset previews, ATTRIBUTION.md), `public/favicon.*`,
  `public/apple-touch-icon.png` (brand monogram).

## Data flow

content -> hero; app -> scene : HTMLElement host; scene -> ambient : `scene:frame`; menu <-> scene :
`scene:control` / `scene:state`.

## Layout

`main` is a grid that centers `.hero`. `.hero` holds the card's resting box: 16:10 on landscape screens, 4:5 on
portrait screens, as large as the viewport allows. While the card is expanded it is `position: fixed`, and `.hero`
keeps the resting box so the card can animate back into it.

## Tests

`test/cycle.test.ts`, `test/desert.test.ts` (scene), `test/hero.test.ts` (card markup), `test/dom.test.ts` (I8).
Checks: `vp check`, `vp test`, `sh scripts/verify.sh`, `vp build`.

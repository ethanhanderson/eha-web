# DESIGN — shader-poster

Source: `04-Final-Exports/03-Brand-Toolkit-Poster-Ethan-Anderson-11x17.pdf` (OneDrive git413 folder).
The poster is itself a bento: rounded cards on paper, a few saturated color fields, big type, small pill tags.
The site copies that system at the 628px column. Tokens live in `src/styles/tokens.css` (I4) as Tailwind theme
variables; sections 1 and 2 below say how.

## 1. Tailwind foundations

The site follows Tailwind CSS v4 (4.3.5, `@tailwindcss/vite`) at its core. These are the rules, each with its doc.

1. **Utility-first.** Every element is styled with utility classes in the markup: the TypeScript templates in
   `src/sections/` and `src/components/`. There are no hand-written component selectors.
   ([Styling with utility classes](https://tailwindcss.com/docs/styling-with-utility-classes))
2. **Reuse through code, not CSS.** Repeated elements are rendered once in a loop or a template function
   (`ProjectCard`, `FeatureCard`, `Pill`). Shared looks are shadcn components with brand variants in
   `src/components/ui/`: `Card variant="brand"` (with `tone` and `fill`), `Button` (`round`, `float`, `quiet`,
   `accent`), `Badge` (`chip`, `tag`, `glyph`), `Item variant="fact"`, `Separator`, `ScrollArea`. A brand variant
   carries its whole look, so the registry base (radius, ring focus, text size) never mixes in. The remaining shared
   lists (`ACCENT`, `ICON`) are constants in `src/sections/styles.ts`. There is no `@apply`.
   ([Managing duplication](https://tailwindcss.com/docs/styling-with-utility-classes#managing-duplication))
3. **Complete class names.** Variants pick from full-string maps (cva variants such as Card `tone`, `SPAN[span]`, `STAGE_CAP[device]`).
   Class names are never built from pieces, so Tailwind's scanner finds every one.
   ([Detecting classes in source files](https://tailwindcss.com/docs/detecting-classes-in-source-files))
4. **Brand values are theme variables.** Each brand value is a `@theme` variable in `src/styles/tokens.css`, which
   makes its utility (`--color-cobalt` → `bg-cobalt`, `--text-title` → `text-title`). Tailwind's defaults that the
   brand does not use are cleared with `initial`, so `bg-red-500` or `rounded-lg` does not exist here.
   ([Theme variables](https://tailwindcss.com/docs/theme))
5. **`@theme inline` for values that resolve on the element.** Semantic colors (`--color-surface`,
   `--color-muted`), the card corner and inset (`--radius-card`, `--spacing-card`), and the statement size read a
   CSS variable that a card or the dark scheme can change. `inline` makes the utility use that variable where it is
   applied, not once at `:root`. ([Referencing other variables](https://tailwindcss.com/docs/theme#referencing-other-variables))
6. **Built-in variants.** Mobile-first breakpoints (`xs:`, `sm:`, `md:`, and `max-sm:`), state (`hover:`,
   `enabled:`, `disabled:`, `focus-visible:`), data attributes (`data-current:`, `data-open:backdrop:`),
   `group-data-*`, `pointer-coarse:`, and container queries (`@container`, `cqi`).
   ([Responsive design](https://tailwindcss.com/docs/responsive-design),
   [Hover, focus, and other states](https://tailwindcss.com/docs/hover-focus-and-other-states))
7. **`@custom-variant` for dark mode.** `dark:` matches the tokens' dark block: the system scheme decides, and
   `data-theme="light"` opts out. Colors flip through the semantic tokens, so the markup needs no `dark:` today.
   ([Dark mode](https://tailwindcss.com/docs/dark-mode))
8. **`@layer base` for element defaults** on top of Preflight (`src/styles/base.css`): the page colors, body type,
   focus ring, selection, text wrapping, and the reduced-motion override.
   ([Preflight](https://tailwindcss.com/docs/preflight),
   [Adding base styles](https://tailwindcss.com/docs/adding-custom-styles#adding-base-styles))
9. **Custom CSS only where utilities cannot do it**, in `src/styles/custom.css`, each rule with its reason in a
   comment. There is no `@utility`: no pattern needed one.
   ([Adding custom styles](https://tailwindcss.com/docs/adding-custom-styles),
   [Functions and directives](https://tailwindcss.com/docs/functions-and-directives))
10. **One set of classes for type, corners, and layout.** Every text element uses a type role (`text-display` …
    `text-label`), every corner a radius role (`rounded-card`, `rounded-inner`, `rounded-pill`, `rounded-badge`),
    and cards share `Card variant="brand"`, `p-card`, `gap-tile`, and the 12-column grid. `scripts/verify.sh` rejects arbitrary
    type and radius values (`text-[…]`, `rounded-[…]`), so a one-off size cannot come back. Class merges use the
    brand-aware `cn` in `src/lib/utils.ts`, which knows these role names (verify.sh requires it).
11. **Behavior hooks are data attributes** (`data-statement`, `data-face`, `data-drawer`, `data-feature`), never
    classes, so a style change cannot break the scripts or the tests.

### Intentional exceptions

| Where                | What                                                               | Why utilities cannot do it                                                                                                               |
| -------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `custom.css`         | `.enter-pending [data-enter]` and its fallback keyframes           | A hold that one class on `<html>` releases for every entering element, with a CSS-only timeout if the script fails.                      |
| `custom.css`         | `[data-field]` fallback backgrounds and the canvas fade            | Several layered gradients per field, and a state on the canvas child that the shader script adds.                                        |
| `custom.css`         | `[data-mask="corner"]`                                             | A radial `mask-image` keyed to the text corner.                                                                                          |
| `custom.css`         | `[data-face]` icon colors (`--nc-*`)                               | The Nucleo Glass SVGs read their colors from custom properties on an ancestor.                                                           |
| `tokens.css` `:root` | `--card-radius`, `--card-pad`, `--caption-size`, one step at 40rem | Several theme variables share them; one media step replaces an `sm:` variant on every card and caption.                                  |
| `tokens.css` `:root` | semantic colors and their dark block                               | Values that flip with the scheme; `@theme inline` variables read them.                                                                   |
| verifiers            | `scripts/verify.sh` I4                                             | No raw color in a utility class (`bg-[#…]`), and no color that shares a name with a text role (`--color-stat` made `text-stat` a color). |

Breakpoints are min-width, so at exactly 480px and 640px the layout takes the wider form; the old CSS switched one
pixel later.

## 2. Brand system

Source: the brand identity toolkit poster (Palette A, Inter, the poster's cards and pills) and the stationery
system (the pill badges and outlined buttons). Values marked "site" were set for the web and measured here.

### Color

| Brand token             | Value             | Theme variable                                 | Utilities                      | Use                            |
| ----------------------- | ----------------- | ---------------------------------------------- | ------------------------------ | ------------------------------ |
| Paper                   | #F4F3EF           | `--color-paper`                                | `bg-paper`, `text-paper`       | page (light)                   |
| Paper 2 (site)          | #ECEAE4           | `--color-paper-2`                              | `bg-paper-2`                   | sunken wells, stage tints      |
| Charcoal                | #20252B           | `--color-charcoal`                             | `bg-charcoal`, `text-charcoal` | ink; the dark card             |
| Charcoal 2 (site)       | #2A3037           | `--color-charcoal-2`                           | —                              | the charcoal card in dark mode |
| Graphite / Stone (site) | #5C636B / #6A6F76 | `--color-graphite`, `--color-stone`            | via `text-muted`, `text-faint` | secondary and faint text       |
| Cobalt                  | #2454C6           | `--color-cobalt`                               | `bg-cobalt`, `text-cobalt`     | primary field, links, focus    |
| Cobalt deep / bright    | #1A3D96 / #4A78E8 | `--color-cobalt-deep`, `--color-cobalt-bright` | shader, dark accent            | mesh depth; accent on dark     |
| Seafoam                 | #B8D6CC           | `--color-seafoam`                              | `bg-seafoam`                   | secondary field                |
| Violet                  | #6554A4           | `--color-violet`                               | `bg-violet`                    | secondary field                |
| Cyan                    | #75CCD6           | `--color-cyan`                                 | shader, dark focus             | glow accent                    |
| Amber                   | #C18A32           | `--color-amber`                                | stage tint                     | status accent                  |
| White / Black (site)    | #FFFFFF / #0D1014 | `--color-white`, `--color-black`               | `bg-white`, scrim              | raised card; dark page         |

Semantic colors (`@theme inline`, flip in dark mode): `bg`, `raised`, `sunken`, `fg`, `muted`, `page-muted`,
`faint`, `line`, `line-strong`, `accent`, `accent-fg`, `focus`, `scrim`, `surface`, `on-surface`, `stage`,
`stat-fill`, `on-stat`. A card sets `--surface` and `--on-surface` through its `tone` variant, so `bg-surface` and
`text-on-surface` follow it. Secondary text mixes 76% of the text color into the fill (92% on cobalt and violet),
5:1 or more on every card in both schemes. Shader colors stay plain `--shader-*` tokens, because the shader script
parses hex only.

### Type (Inter Variable with the opsz axis; sans only)

| Role                    | Size                                                    | Line height / tracking / weight | Theme variable → utility              |
| ----------------------- | ------------------------------------------------------- | ------------------------------- | ------------------------------------- |
| Display (hero name)     | 40 → 64px, ≤ 7.5svh                                     | 0.96 / −0.02em / 650            | `--text-display` → `text-display`     |
| Headline (drawer title) | 26 → 44px                                               | 1.05 / −0.035em / 600           | `--text-headline` → `text-headline`   |
| Statement               | from the card width (`7.5cqi`, 22–30px); skills 20–26px | 1.3 / −0.03em / 600             | `--text-statement` → `text-statement` |
| Title (case card)       | 20px, 28px from sm                                      | 1.15 / −0.03em / 600            | `text-title-sm sm:text-title`         |
| Stat                    | 44px; 32px in a four-card row                           | 1 / −0.04em / 600               | `text-stat`, `text-stat-sm`           |
| Heading / Subtitle      | 18 → 20px / 17 → 19px                                   | 1.25 / −0.015em / 600, 500      | `text-heading`, `text-subtitle`       |
| Body                    | 16 → 17px                                               | 1.55 / −0.011em / 400           | `text-body`                           |
| Caption                 | 15px on phones, 13px from sm                            | 1.5 / 0 / 400                   | `text-caption`                        |
| Chip (place chip)       | 15px                                                    | 1.25 / 0 / 400                  | `--text-chip` → `text-chip`           |
| Label                   | 12px                                                    | 1.25 / 0 / 400                  | `text-label`                          |

Weights: `font-regular` 400, `font-medium` 500, `font-semibold` 600. Font features `cv11`, `ss01`, `ss03` are the
default.

### Shape, space, and size

| Brand value                | Value                               | Theme variable → utility                                                        |
| -------------------------- | ----------------------------------- | ------------------------------------------------------------------------------- |
| Card corner                | 22px, 28px from sm                  | `--radius-card` → `rounded-card`                                                |
| Inner corner (inset 8px)   | card − 8px                          | `--radius-inner` → `rounded-inner`                                              |
| Pill                       | full                                | `--radius-pill` → `rounded-pill`                                                |
| Statement badge            | 0.5em (scales with its type)        | `--radius-badge` → `rounded-badge`                                              |
| Card inset (poster margin) | 20px, 28px from sm (statement 22px) | `--spacing-card` → `p-card`, `top-card`                                         |
| Bento gutter               | 12px                                | `--spacing-tile` → `gap-tile`                                                   |
| Before a card group        | 16 → 32px, ≤ 2.5svh                 | `--spacing-group`                                                               |
| Page top / hero spaces     | svh clamps                          | `--spacing-page`, `--spacing-hero`, `--spacing-hero-name`, `--spacing-hero-end` |
| Page side padding          | 24px                                | `--spacing-gutter` → `px-gutter`                                                |
| Page column                | 628px                               | `--container-column` → `max-w-column`                                           |
| Case study column          | 960px                               | `--container-drawer`                                                            |
| Bio measure                | 34rem                               | `--container-measure` → `max-w-measure`                                         |
| Breakpoints                | 480 / 640 / 768px                   | `--breakpoint-xs`, `-sm`, `-md` → `xs:`, `sm:`, `md:`                           |
| Easing                     | out, icon                           | `--ease-out`, `--ease-icon` → `ease-out`, `ease-icon`                           |
| Shadows                    | ring, ring-strong, lift, sheet      | `shadow-ring`, `shadow-ring-strong`, `shadow-lift`, `shadow-sheet`              |

Spacing otherwise uses Tailwind's 4px scale (`--spacing: 0.25rem`): `p-5`, `gap-3`, `mt-12`.

## 3. Layout and components

The type, color, and space values are in section 2. The notes below cover how the pieces are put together.

- One family: Inter Variable (sans only; no monospace — I10). Hero: three levels, see "Hero type" below.
- Groups stack top to bottom: intro (statement 8 of 12 cols, two thirds, + shader card 4 of 12, the last third; stacked on phones), then "Selected
  work", "Tools I build with", and "Outside" (photos), each under a visible heading. See "Sections" below. One
  column under 640px.

## Card anatomy

- Statement and skills cards: words in large type with inline badges; a small label (lead or group title).
- Skills: four cards in a 2 x 2 grid from 640px (stacked on phones): Front end (white), Back end (cobalt), Mobile
  (violet), and AI agents (charcoal: Claude Code, Codex, Cursor, OpenCode, Rex, Paper, pen.dev; Ethan, 2026-12-03).
  Marks are in the text color: simple-icons for Claude, Cursor, and OpenCode, the makers' own marks for Rex and
  Paper, and Nucleo icons for Codex (no free mark) and pen.dev (its mark is an image).
- Project cards: one template for all three (no status badge). Desktop: full width, 480px tall; the name on one
  line (32px, 600); the summary in a fixed three-line box 13.5rem wide; the white plus button bottom left; the first
  shot in a fixed art box over the bottom-right corner (82% x 76% of the card, 5% and 7% past the edges), fitted and
  anchored to the bottom, so the MacBook shows about 513px wide and 85–90% of each device is visible. Phones: 496px
  tall; the name on one line at 20px; the plus in the top-right corner beside it; the summary in a fixed four-line
  box; the art box across the lower two thirds (112% x 66%), so the MacBook shows about 364px wide. Only the surface
  differs: Sunday Manager seafoam, Church Presenter violet with the grain shader, Pickleball charcoal with the
  dither shader. No hover motion.
- Case study drawer (Ethan, 2026-12-03): a sheet that spans most of the viewport (16px side margin, up to 1760px)
  at a fixed height, with its content on one fixed 960px column (`--container-drawer`). Every study uses one
  template; only the shader, the accent, and the content differ (`renderCaseBody`):
  1. Hero card: full column width, 17–30rem tall, the study's shader behind the cover device, which is centered,
     starts 12% from the top, and bleeds off the bottom edge. Sunday Manager gets the seafoam `meadow` mesh,
     Church Presenter the violet `grain` field, Pickleball the `dither` field (`HERO_FIELD`).
  2. The one-line summary at the subtitle size, then the objective, process, and results; each heading sits in a
     160px left column on desktop.
  3. Features (Ethan, 2026-12-03, after Apple's MacBook Pro product shots): a row of large cards, each a close look
     at part of a framed screen. Wide screens get 16:10 cards up to 52rem wide (86% of the row), the iPhone 4:5
     cards up to 20rem, so the next card peeks at the row's edge. Every app's interface renders at one scale: about
     0.58 CSS px per app point (or Windows logical pixel) at 1280px, measured from the rendered frame width, the
     screen's share of the frame, and the app's native width (MacBook 1512pt, display 1920 logical px at 200%,
     iPhone 402pt). That gives the MacBook 1.35x the card's width, the display 1.416x, and the iPhone 0.819x,
     centered, cut off at the top or the bottom. A bezel corner shows on every wide card while the device runs off
     the other edges; the corners rotate. On phones the wide cards shrink with the screen while the iPhone card
     keeps most of its width, so there the iPhone interface is larger (0.53 against 0.21). Each `FeatureView`
     gives the shot, the zoom, and the window's top-left corner as fractions of the image; a content test keeps
     every window inside its image for its card's shape (`FEATURE_ASPECT`). The framed screens are 3860px
     (MacBook), 3600px (display), and 1350px (iPhone) wide, so the text stays sharp at 2x.
  4. Info: small cards in one wrapping row: the one fact a reviewer cares about (in the accent fill), the role, and
     the platform; then the stack as tags and the links. Commit, file, and test-suite counts, the year, and the
     status are not shown.
     No photos of people: the hand-held iPad mockup was removed, with the framed shots no longer used.

## Elements

- Statement badges: icon-only poster pills with colored Nucleo Glass icons that pop to the next color and icon;
  see "Statement badges" below.
- Place chip (Ethan, 2026-12-03): one chip at the right of the monogram row that turns from the location
  (seafoam, a cobalt Glass map marker, "Phoenix, AZ") to the live time (cobalt, a Glass sun from 6 AM to 6 PM or a
  moon, "1:09 PM MST") and back: the location for 14s from load, then the time for 2 minutes, and again
  (`PLACE_MS`, `TIME_MS`). A turn that would start within 150ms of a statement badge pop waits, so the two never
  start on the same frame; a pause (tab hidden, chip off screen) keeps the time left in the spell. In one turn the fill
  crossfades (0.4s), the icon pops (the badges' pop, `src/interactions/pop.ts`), and the text changes in place as
  a whole (`src/interactions/text.ts`): the old text scales to 0.92 and fades out (0.16s), then the new text scales
  back from 0.92 and fades in (0.3s). No sliding and no blur. The chip width eases from the old text to the new one
  with the same curve and duration as the fade-in, starting on the frame the new text starts to appear and ending
  on the frame it finishes (measured, growing and shrinking). The row is right-aligned, so only the chip's left
  edge moves, and no text is cut. A new minute while the time shows
  changes only the text and width the same way. The chip is 36px tall like the monogram, with one line of 15px
  regular text (`text-chip`). Screen readers read one fixed line, "Phoenix, AZ, local time 1:09 PM MST", which is
  not live. Reduced motion: no turns; the chip stays on the location, and a static time chip sits beside it from
  640px.
- Round buttons: 40px circles at 10% of the card text color (photo pause/play, drawer close); white plus discs on project cards.
- Photos: the photos fill their own card; the caption sits on them in white (paper) over a progressive blur
  (6 backdrop-blur layers, 0.5 to 16px, masked in bands toward the bottom) and a charcoal tint that keeps it at AA on
  the brightest photo, with or without backdrop-filter. The dots and the pause button sit centered under the card,
  on the page, one tile gap below it.
- Photo dots: a 40px pill at 10% of the page ink, one 6px dot per photo; the current dot stretches to 28px and fills at 80%
  as its 5 s timer runs, then hands the track to the next dot (width morph, 300 ms). The photos loop and run by
  themselves; a dot click goes to that photo. The pause button swaps its label (Pause photos / Play photos) rather than
  using aria-pressed, so the name always says what a press does.
- Outline buttons: 1.5px cobalt ring, cobalt text, fill on hover (X, GitHub) — the poster's "Message" button.
- Contact card: one row at every width. From 640px: the email, "Copy email", then "X ↗" and "GitHub ↗" pills.
  Under 640px (Ethan's choice, 2026-12-03): the email at 15px, then 40px icon buttons for copy, X, and GitHub
  (Nucleo social-media marks); each keeps its label as screen-reader text, and coarse pointers get a 44px touch
  area. The email never truncates from 360px up.

## Shaders (`@paper-design/shaders` 0.0.82, `src/shader/`)

| Field    | Shader                  | Where                       | Colors                                                            |
| -------- | ----------------------- | --------------------------- | ----------------------------------------------------------------- |
| `hero`   | mesh gradient           | hero card                   | cobalt-deep, cobalt, violet, cyan (+ cobalt scrim under the text) |
| `dither` | dithering, sphere, 4x4  | Pickleball card stage       | violet dots on charcoal (the poster's phone card)                 |
| `grain`  | grain gradient, corners | Church Presenter card stage | paper, cyan, cobalt on seafoam                                    |

Fields on project cards fade out (mask) toward the text corner, so text always sits on a solid fill. Speeds are
low (0.18–0.25). There is no pause button: the device's reduced-motion setting decides (a fixed designed frame, and
still pills), live when it changes. Shaders and pills also stop while off screen and while the tab is hidden.

## Motion (motion.dev)

On load, only what is in the first screen enters, in document order 60ms apart (about 1.1s in all), each by
what it is: the monogram pops from its centre; the place chip slides in from the right edge it sits on; the name
rises line by line through each line's edge (mask reveal); the role and bio fade up 8px; cards rise 28px; the
statement reveals word by word in reading order, each pill popping in after its word; the shader field fills its
card from the bottom up. Reduced motion shows everything at once. The statement pills swap icons every
3.6s (staggered 0.9s per pill) and the team dots drift ±0.06em over 2.4s. The drawer slides up in 0.5s and down in
0.34s, both on the iOS sheet curve (0.32, 0.72, 0, 1). The sheet has a fixed height, so loading images never
resize it mid-slide (that resize, plus a spring overshoot, caused the first opening jump). The dialog uses
`overflow: clip`, because Safari's showModal() focus step scrolled the (hidden) dialog while the sheet was still
below the viewport, which lifted the sheet mid-slide and snapped it down at the end. Under reduced motion it fades in 0.2s instead. Buttons press to 0.94–0.96. Nothing moves on hover.

## Device mockups

The Mac and Windows shots sit on real desktops, built by `git413-assets/scripts/compose_os.py`:

- Sunday Manager (MacBook Pro bezel): macOS Sonoma default wallpaper (Apple, from `/System/Library/Desktop
Pictures/Sonoma.heic` on the Mac), a drawn macOS menu bar split around the notch, and a drawn Safari-style window.
- Church Presenter (Studio Display bezel): Windows 11 Bloom wallpaper (Microsoft press image,
  https://news.microsoft.com/wp-content/uploads/prod/sites/620/2021/09/Windows-11-Bloom-Screensaver-Dark.jpg,
  from https://news.microsoft.com/windows11-general-availability/) and a drawn Windows 11 taskbar. The audience
  output shot stays full screen, as a real second-screen output is.
- Bezels: Apple Design Resources. Full source list: `git413-assets/os-sources/SOURCES.md`.

## Zoom and scroll

Sizes are in rem, so browser zoom scales everything; at 200% (a 640px-wide viewport) the page and the drawer have no
horizontal overflow. The drawer locks page scroll with `overflow: hidden` on <html> only; `scrollbar-gutter: stable`
keeps the layout from shifting, and closing restores the exact scroll position. The drawer body scrolls on its own
with `overscroll-behavior: contain`. Nothing intercepts wheel or touch events. Cards use `overflow: clip`, so focus
or scrollIntoView can never slide a card's content sideways.

## Hero type

Three levels that differ in size, weight, and color together, not size alone, grouped by proximity.

| Level                    | Size (375 → 1280px)                                     | Weight | Leading | Tracking | Color                 |
| ------------------------ | ------------------------------------------------------- | ------ | ------- | -------- | --------------------- |
| Name (h1, display)       | `clamp(3.5rem, 2.1rem + 6vw, 6rem)`, 56 → 96px          | 650    | 0.96    | −0.02em  | full ink              |
| Role (secondary heading) | `clamp(1.25rem, 1.05rem + 0.8vw, 1.5rem)`, 20 → 24px    | 500    | 1.25    | −0.015em | full ink              |
| Bio (body)               | `clamp(1.0625rem, 1rem + 0.28vw, 1.1875rem)`, 17 → 19px | 400    | 1.55    | −0.011em | muted, 5.5:1 on paper |

- Spacing: 12–20px under the name (`--hero-name-gap`, by viewport height), 12px between role and bio, so the role
  and bio read as one unit. Sizes were scaled down on 2026-12-03 (Ethan) so "Selected work" peeks in on common
  screens; the relative hierarchy is unchanged.
- Measure: the bio is capped at 34rem, about 55–62 characters per line.
- Wrapping: `text-wrap: balance` on the name and role, `pretty` on the bio.
- Optical size: the font import is Inter's `opsz` build, so large sizes use the Display cut automatically
  (`font-optical-sizing: auto`); still one family.

Sources:

- Butterick, _Practical Typography_ — line length 45–90 characters
  (https://practicaltypography.com/line-length.html); body leading 120–145% of the point size.
- Rasmus Andersson, Inter "Dynamic metrics" — tracking = −0.0223 + 0.185 · e^(−0.1745 · size px) em, so about
  −0.011em at 18px, −0.015em at 22px, −0.022em at 96px (https://rsms.me/inter/dynmetrics/). The name keeps the brand
  toolkit's −0.02em.
- Wathan and Schoger, _Refactoring UI_ — build hierarchy with weight and color as well as size; de-emphasize
  secondary text with color rather than shrinking it further; use fewer, more distinct sizes.
- Material 3 type scale — display / headline / body roles with their own size, line height, and tracking.
- The `better-typography` skill — display leading about 1.1 (tighter here, for a two-word lockup without
  descenders), body 1.5–1.6, headings ≥ 24px take −0.01 to −0.02em, weight ≥ 400 below 18px.

## Sections

Spacing follows proximity: space between groups is clearly larger than space inside a group, and a heading sits
closer to the cards it names than to the cards above it.

| Space                                            | Value                                      |
| ------------------------------------------------ | ------------------------------------------ |
| Between cards in a group                         | 12px (`--tile-gap`)                        |
| Heading to its cards                             | 16px                                       |
| Before each group (and contact bar to statement) | 32px at 375 → 40px at 1280 (`--group-gap`) |

Headings, poster style: a muted two-digit index ("01", "02", "03", hidden from screen readers), the title at the
hero's secondary size (20–24px) but heading weight 600, then a hairline to the column's right edge. The index
starts at the cards' inner text edge; `text-box: trim-both cap alphabetic` makes the measured spacing the
visible spacing.

Considered and not chosen: one continuous bento with no headings, where each card carries a small kicker
("Case study", "Tools · Front end", "Photos"). Prototyped 2026-12-02. Rejected because the kickers bring back the
eyebrow line Ethan removed from case cards, and without breaks the work, tools, and photos blur into one run.

Sources:

- Gestalt proximity, as applied in _Refactoring UI_ (Wathan and Schoger): "more space between groups than
  within them"; avoid ambiguous spacing where a heading is equidistant to the content above and below.
- Butterick, _Practical Typography_, "Headings": space above a heading should exceed the space below it, so the
  heading binds to its own text.
- Material 3 layout spacing: a 4/8px base with larger steps between sections than between related items.

## Statement badges

The positioning statement ("AI-assisted web development for collaborative teams.", brand toolkit) takes the left
two thirds of its row (8 of 12 columns, 415px at the 628px column), beside the shader card (the last third, 4
columns, 201px, same height, 12px gap); on phones (under 640px) both stack full width, statement first. It wraps naturally with `text-wrap:
balance` and keeps each icon-only badge with the word it relates to (a run never breaks inside). "for" and
"collaborative" are separate runs, so the balanced lines are "AI-assisted ⬭ web / development ⬭ for /
collaborative ⬭ teams." (about 76/77/91% on desktop, 80/81/95% on phones); with "for collaborative" as one run, the middle
line was "development ⬭" alone (68/58/91%). Its size comes from the card's own width
(`clamp(1.375rem, 7.75cqi, 2rem)`: 32px on desktop, 24–26px on phones), so the longest line fills 91–97% of
the card's inner width at 1440, 1280, 834, 640, 390, 375, and 360px. Between 481 and 639px the 32px cap holds and
the lines fill less (69–97%).

Each badge is a pill (1.75em x 1em) that stacks one face per option: a poster fill with a colored Nucleo Glass icon
(24px, from the Nucleo MCP) recolored through `--nc-*` properties. Each badge starts on its own fill and steps
through cobalt → seafoam → violet:

| Badge               | Icons, in order                            |
| ------------------- | ------------------------------------------ |
| after "AI-assisted" | sparkle, magic-wand-sparkle, badge-sparkle |
| after "development" | code-editor, window, rect-layout-grid      |
| before "teams."     | users, team, user-msg                      |

Icon colors on each fill, all 3:1 or more: cyan 3.6 / seafoam 4.3 on cobalt; cobalt 4.3 / cobalt-deep 6.3 on
seafoam; cyan 3.4 / seafoam 4.0 on violet.

Motion, after the pop of graphicalui.com's hero badges (Ethan's recording): one badge changes every 1.8s, in reading
order. The whole pill pops as a unit: the current face shrinks to 60% and fades (0.2s) while the next face, in the
next color with its icon, pops in from 60% with a small overshoot (0.45s). The icon never moves on its own. The
swap is transform and opacity only, so line boxes and line breaks never change.

Alignment: a badge is 1em tall inside a 1.3 line height and sits with its center on the capitals' center (measured
offset 0.1px at 1280, 834, 375, and 360px), so lines with badges are as tall as lines without them.

Screen readers get the plain sentence; reduced motion shows the first face and never swaps; swaps stop off screen
and in hidden tabs. The icons are generated into `src/icons/glass.ts` by `scripts/gen-glass.py`.

## Above the fold

Goal (Ethan, 2026-12-03): show as much of the page as possible from the top, in the current order; at least the
"Selected work" heading and the top of the first case study card. The whole top scales down together, and
vertical spacing follows the viewport height:

- Name 40–64px (`--text-display`, capped at 7.5svh), role 17–19px, bio 16–17px; monogram and place chip 36px.
- `--spacing-page` 8–16px (1.5svh), `--spacing-hero` 32–144px (`56svh − 21.5rem`, so it grows fast with the screen height: 32px on 667px-tall phones,
  104px at 1280×800, 144px from 900px tall; Ethan asked for a large gap under the monogram row, 2026-12-03), `--spacing-hero-name` 8–16px (1.25svh),
  8px from the role to the bio, `--spacing-hero-end` 12–20px (1.5svh).
- Contact card 58px tall at every width (one row); statement card inset 20px (16px on phones), statement type
  `clamp(1.375rem, 7.5cqi, 1.875rem)` (30px desktop, 24–26px phones, 3 lines), lead 12px under it; the shader
  card matches the statement's height (8rem minimum, a 2.5rem band on phones).
- `--spacing-intro` 24–64px (`10svh − 2rem`: 48px at 1280×800) from the contact card to the statement row; `--spacing-group` 16–32px (capped at
  2.5svh) before the other groups; heading to cards 12px; case study cards 400px (416px on phones);
  skills type 20–26px.

Phones (Ethan, 2026-12-04): the hero gap is 24–40px (`--hero-gap`, 5svh), the contact card to the statement
18–48px (`--intro-gap`, about 25% less than before), and the shader band 72–128px (`--field-band`, 30svh − 8rem;
raised on 2026-12-04). The first case study card shows +82 at 390×844 and +35 at 360×740; on the shortest phones
it now starts just below the fold (−8 at 375×667, −15 at 390×664), which Ethan accepted for the taller band.

Gap between the viewport bottom and the top of the first case study card (negative = still below the fold), on
2026-12-03: at the start of the day, after each pass, and now. The heading and the card top now show on every screen
measured, including an iPhone in Safari with both toolbars (390×664).

| Screen    | Start | First pass | Compact | One-row contact | More hero space | Large hero gap | Lower first row (now) |
| --------- | ----- | ---------- | ------- | --------------- | --------------- | -------------- | --------------------- |
| 1920×1080 | +314  | +359       | +413    | +413            | +373            | +283           | +259                  |
| 1440×900  | +149  | +203       | +253    | +253            | +217            | +118           | +96                   |
| 1536×864  | +119  | +172       | +222    | +222            | +187            | +91            | +71                   |
| 1280×800  | +75   | +125       | +173    | +173            | +141            | +77            | +61                   |
| 1366×768  | +54   | +102       | +149    | +149            | +118            | +70            | +56                   |
| 1280×720  | +22   | +69        | +113    | +113            | +84             | +61            | +49                   |
| 834×1194  | +456  | +482       | +538    | +538            | +501            | +413           | +389                  |
| 390×844   | +51   | +117       | +154    | +204            | +170            | +84            | +65                   |
| 360×740   | −34   | +39        | +70     | +120            | +90             | +57            | +45                   |
| 375×667   | −105  | −30        | 0       | +50             | +24             | +25            | +17                   |
| 390×664   | —     | −38        | −7      | +43             | +17             | +18            | +10                   |

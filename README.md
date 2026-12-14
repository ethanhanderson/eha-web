# eha-web: desert scene (branch `bento-desert`)

A single page: a photoreal Monument Valley desert, rendered live with three.js, in a card centered in the viewport.
The scene follows the real time of day at the site and has rare weather. The maximize button opens the card to nearly
full screen, with preview cards that set the time (sunrise, noon, sunset, night) and the weather (clear, clouds, rain,
dust), and a pause button. Escape or the minimize button closes it and resets the scene. A blurred copy of each frame
fills the page behind the card, so the background takes on the scene's light in light and dark mode.

The published portfolio is on `main`. See `REPO_MAP.md` for the code layout.

```bash
vp install
vp dev
```

Checks: `vp check`, `vp test`, `sh scripts/verify.sh`, `vp build`.

# public/scene

Static data the hero scene (`src/scene/`) loads at runtime. Regenerate the terrain with
`node scripts/bake-terrain.mjs` (it downloads Terrarium tiles into a temp folder).

| File                 | What                                                                             | Encoding                           |
| -------------------- | -------------------------------------------------------------------------------- | ---------------------------------- |
| `terrain.json`       | World origin (lat/lon) and the rectangle, size and height encoding of each level | JSON                               |
| `terrain-detail.png` | Buttes cluster, 880x500, ~5 m per sample (z15)                                   | RGB PNG, h = base + (R*256+G)*step |
| `terrain-near.png`   | Basin, 768x1024, ~15.6 m (z13)                                                   | same                               |
| `terrain-mid.png`    | Plateau, 512x512, ~94 m (z11)                                                    | same                               |
| `terrain-far.png`    | To the horizon incl. the Abajo Mountains, 384x384, ~625 m (z9)                   | same                               |
| `stars.bin`          | Bright-star catalog for the night sky                                            | `@takram/three-atmosphere` format  |

Sources and licenses: see `ATTRIBUTION.md`.

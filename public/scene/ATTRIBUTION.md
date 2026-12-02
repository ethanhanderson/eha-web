# Scene data and credits

## Terrain (terrain-*.png, terrain.json)

Real elevation of Monument Valley (Navajo Nation, Arizona/Utah), baked by `scripts/bake-terrain.mjs` from the
AWS Open Data "Terrain Tiles" (Terrarium encoding, https://registry.opendata.aws/terrain-tiles/), served from
`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png` (zoom 9 to 15). Only the resampled
heightmaps are committed, not the source tiles.

Required attribution (from https://github.com/tilezen/joerd/blob/master/docs/attribution.md, the parts that
apply to this area):

- United States 3DEP (formerly NED) and global GMTED2010 and SRTM terrain data courtesy of the
  U.S. Geological Survey.

Suggested visible credit line for the site: "Terrain: USGS 3DEP, GMTED2010 and SRTM via AWS Terrain Tiles."

## Stars (stars.bin)

Bright-star catalog data from `@takram/three-atmosphere` (MIT License, Copyright (c) takram design engineering),
copied from the npm package so the page does not depend on a third-party CDN at runtime.

## Libraries generating the sky and clouds at runtime

- `@takram/three-atmosphere`, `@takram/three-clouds`, `@takram/three-geospatial` (MIT): Eric Bruneton's
  precomputed atmospheric scattering, volumetric clouds and geodesy helpers. The scattering tables and cloud
  noise textures are generated on the GPU; nothing is downloaded from GitHub.
- `postprocessing` (Zlib): the effect composer, SMAA, AgX tone mapping and the bloom chain used for halation.

## Plants

All plant models are generated in code (`src/scene/plantModels.ts`); no third-party model files are used.

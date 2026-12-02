// Ground material for the real-elevation terrain: a Lambert material (sun, moon, sky probe and shadows from
// three.js lights) whose albedo and normal come from the heightmap, not from the mesh. Per-pixel normals from
// a baked normal texture keep the cliffs crisp even where a low tier uses a coarse mesh; a small procedural
// detail layer keeps surfaces from looking smooth through a long lens.
// Albedo follows the geology of Monument Valley: red sand flats, de Chelly sandstone cliffs with dark desert
// varnish streaks, banded Organ Rock shale talus at the butte bases, and a pale cap rock on the summits.
import { MeshLambertMaterial, type Texture, Uniform, Vector2, Vector4 } from "three";

/** Uniforms every terrain level shares, written once per frame by the terrain. */
export interface TerrainUniforms {
  /** 0..1 strength of drifting cloud shadows. */
  uCloud: Uniform<number>;
  /** Cloud shadow drift (m), so shadows slide across the basin with the wind. */
  uCloudOffset: Uniform<Vector2>;
  /** Per-visit look: -1..1 cool-pink to warm-orange rock, 0.4..1 cliff varnish, 0..1 scrub speckle. */
  uTint: Uniform<number>;
  uVarnish: Uniform<number>;
  uScrub: Uniform<number>;
  /** Biome cover (see plants.ts coverTexture): texture, world rectangle and the mean used outside it. */
  uCover: Uniform<Texture | null>;
  uCoverRect: Uniform<Vector4>;
  uCoverMean: Uniform<Vector4>;
}

export function terrainUniforms(): TerrainUniforms {
  return {
    uCloud: new Uniform(0),
    uCloudOffset: new Uniform(new Vector2()),
    uTint: new Uniform(0),
    uVarnish: new Uniform(0.7),
    uScrub: new Uniform(0.5),
    uCover: new Uniform(null),
    uCoverRect: new Uniform(new Vector4(0, 0, 1, 1)),
    uCoverMean: new Uniform(new Vector4()),
  };
}

const VERT_PARS = /* glsl */ `
varying vec3 vWorldPos;
varying vec2 vTerrainUv;
`;

const VERT_MAIN = /* glsl */ `
#include <project_vertex>
vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
vTerrainUv = uv;
`;

const FRAG_PARS = /* glsl */ `
uniform sampler2D uNormalMap;
uniform float uCloud;
uniform vec2 uCloudOffset;
uniform float uTint;
uniform float uVarnish;
uniform float uScrub;
uniform sampler2D uCover;
uniform vec4 uCoverRect;
uniform vec4 uCoverMean;
varying vec3 vWorldPos;
varying vec2 vTerrainUv;

float tHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float tNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(tHash(i), tHash(i + vec2(1.0, 0.0)), u.x),
             mix(tHash(i + vec2(0.0, 1.0)), tHash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float tFbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * tNoise(p);
    p = p * 2.03 + 17.1;
    a *= 0.5;
  }
  return v;
}

vec3 srgb(vec3 c) { return pow(c / 255.0, vec3(2.2)); }

// Albedo from height, slope and noise. n is the world normal; slope 0 is flat, 1 is vertical.
// Width of one screen pixel on the ground (m), so detail finer than a pixel fades out instead of aliasing.
float footprint() {
  return max(length(fwidth(vWorldPos)), 0.05);
}

// Fades a noise layer of feature size s (m) to 0 once it gets smaller than about two pixels.
float lod(float s, float px) {
  return smoothstep(1.5 * px, 4.0 * px, s);
}

// Plant cover at a ground point: r junipers, g shrubs, b cacti and yucca, a riparian trees.
vec4 coverAt(vec2 xz) {
  vec2 uv = (xz - uCoverRect.xy) / uCoverRect.zw;
  if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return uCoverMean;
  return texture2D(uCover, uv);
}

// Paints the biome into the ground where its plants are too small to see one by one: canopy colors mixed in
// by cover, broken up by a stipple of single crowns that fades to the average once crowns are sub-pixel.
vec3 withCover(vec3 c, vec3 p, float slope, float px) {
  vec4 cov = coverAt(p.xz) * (1.0 - smoothstep(0.35, 0.7, slope));
  float near = lod(5.0, px);
  float st = tNoise(p.xz / 5.0);
  vec4 k = mix(cov, step(vec4(st), cov), near * 0.7);
  c = mix(c, srgb(vec3(112.0, 114.0, 90.0)), k.g * 0.8);
  c = mix(c, srgb(vec3(128.0, 134.0, 92.0)), k.b * 0.8);
  c = mix(c, srgb(vec3(150.0, 124.0, 58.0)), k.a);
  return mix(c, srgb(vec3(38.0, 46.0, 30.0)), k.r);
}

vec3 terrainAlbedo(vec3 p, vec3 n, float cavity, float px) {
  float slope = 1.0 - n.y;
  float patchy = tFbm(p.xz / 220.0);
  float mid = tNoise(p.xz / 35.0);
  float fine = tNoise(p.xz / 6.0);
  vec3 sand = mix(srgb(vec3(190.0, 98.0, 50.0)), srgb(vec3(210.0, 128.0, 74.0)), patchy);
  // Washes and dry channels collect paler, coarser sand; low ridges keep the darker red soil.
  sand = mix(sand, srgb(vec3(214.0, 150.0, 102.0)), smoothstep(0.75, 0.35, cavity) * 0.45);
  // Scrub (blackbrush, sage) as dark speckle on the flats, thicker along the drainages.
  float scrubBase = mid * 0.55 + patchy * 0.35 + (1.0 - cavity) * 0.25;
  // Denser growth on lush visits: more ground reads as speckled scrub.
  float scrub = smoothstep(0.74 - 0.14 * uScrub, 0.92 - 0.1 * uScrub, scrubBase + (fine - 0.5) * 0.35 * lod(6.0, px));
  scrub *= 1.0 - smoothstep(0.05, 0.2, slope);
  sand = mix(sand, srgb(vec3(80.0, 74.0, 54.0)), scrub * (0.1 + 0.5 * uScrub));
  sand *= 0.9 + 0.2 * mix(0.5, fine, lod(6.0, px)) + 0.08 * (mid - 0.5);
  // Organ Rock shale: banded red-brown talus with grey-green layers.
  float band = sin(p.y * 0.21 + tNoise(p.xz / 60.0) * 3.0) * 0.5 + 0.5;
  vec3 talus = mix(srgb(vec3(156.0, 80.0, 54.0)), srgb(vec3(132.0, 108.0, 88.0)), band * 0.55);
  // de Chelly sandstone walls with vertical desert varnish streaks.
  vec2 wall = vec2(dot(p.xz, normalize(vec2(-n.z, n.x) + 1e-4)), p.y);
  float varnish = smoothstep(0.45, 0.85, tNoise(vec2(wall.x / 9.0, wall.y / 110.0)) * 0.75 + tNoise(wall / 4.0) * 0.25);
  vec3 cliff = mix(srgb(vec3(182.0, 84.0, 42.0)), srgb(vec3(92.0, 46.0, 34.0)), varnish * uVarnish);
  cliff *= 0.9 + 0.2 * tNoise(vec2(wall.x / 30.0, wall.y / 2.5));
  vec3 c = mix(sand, talus, smoothstep(0.12, 0.3, slope));
  c = mix(c, cliff, smoothstep(0.42, 0.62, slope));
  // Pale Shinarump cap rock on the flat summits of the buttes and mesas.
  float cap = smoothstep(1840.0, 1880.0, p.y) * (1.0 - smoothstep(0.1, 0.3, slope));
  c = mix(c, srgb(vec3(168.0, 140.0, 112.0)), cap * 0.6);
  c = withCover(c, p, slope, px);
  // Per-visit tint: a little more orange or a little more pink, as the light and the season shift it.
  return c * (vec3(1.0) + vec3(0.04, 0.02, -0.05) * uTint);
}

vec2 noiseGrad(vec2 q) {
  const float e = 0.3;
  return vec2(tNoise(q + vec2(e, 0.0)) - tNoise(q - vec2(e, 0.0)), tNoise(q + vec2(0.0, e)) - tNoise(q - vec2(0.0, e))) / (2.0 * e);
}

// Procedural relief below the DEM's resolution: gullies, fluting and hummocks at 70, 22 and 7 m, each layer
// fading out where it would be smaller than a couple of pixels. The camera never moves, so nothing shimmers.
vec3 terrainNormal(float px) {
  vec3 n = normalize(texture2D(uNormalMap, vTerrainUv).xyz * 2.0 - 1.0);
  vec2 p = vWorldPos.xz;
  vec2 g = noiseGrad(p / 70.0) * 0.32 * lod(70.0, px);
  g += noiseGrad(p / 22.0 + 7.0) * 0.26 * lod(22.0, px);
  g += noiseGrad(p / 7.0 + 3.0) * 0.2 * lod(7.0, px);
  return normalize(n + vec3(g.x, 0.0, g.y) * 0.6);
}

float cloudShade(vec3 p) {
  float c = tFbm((p.xz + uCloudOffset) / 2600.0);
  return 1.0 - uCloud * smoothstep(0.42, 0.62, c) * 0.85;
}
`;

const FRAG_ALBEDO = /* glsl */ `
float terrainPx = footprint();
vec4 terrainTex = texture2D(uNormalMap, vTerrainUv);
vec3 terrainN = terrainNormal(terrainPx);
vec4 diffuseColor = vec4(terrainAlbedo(vWorldPos, terrainN, terrainTex.a, terrainPx), opacity);
`;

const FRAG_NORMAL = /* glsl */ `
float faceDirection = 1.0;
vec3 normal = normalize((viewMatrix * vec4(terrainN, 0.0)).xyz);
vec3 nonPerturbedNormal = normal;
`;

const FRAG_LIGHT_END = /* glsl */ `
#include <lights_fragment_end>
reflectedLight.directDiffuse *= cloudShade(vWorldPos);
// Cavity: the alpha of the normal texture darkens creases and cliff bases a little for the sky light.
reflectedLight.indirectDiffuse *= mix(0.55, 1.0, terrainTex.a);
`;

/** A Lambert material for one terrain level. `normalMap` is that level's baked normal + cavity texture. */
export function terrainMaterial(normalMap: Texture, shared: TerrainUniforms): MeshLambertMaterial {
  const material = new MeshLambertMaterial();
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, { uNormalMap: { value: normalMap } });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${VERT_PARS}`)
      .replace("#include <project_vertex>", VERT_MAIN);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${FRAG_PARS}`)
      .replace("vec4 diffuseColor = vec4( diffuse, opacity );", FRAG_ALBEDO)
      .replace("#include <normal_fragment_begin>", FRAG_NORMAL)
      .replace("#include <lights_fragment_end>", FRAG_LIGHT_END);
  };
  // Every level shares one program; only the normal map uniform differs.
  material.customProgramCacheKey = () => "terrain";
  return material;
}

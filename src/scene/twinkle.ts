// Atmospheric scintillation for the catalog stars, patched into @takram/three-atmosphere's StarsMaterial.
// Real twinkling comes from turbulent air cells crossing the line of sight: brightness flickers a few times a
// second, much more near the horizon (more air), and low stars also flash color because the air splits their
// light slightly by wavelength. Each star gets its own phase from its vertex index, so no two pulse together.
import type { StarsMaterial } from "@takram/three-atmosphere";
import { Uniform } from "three";

const DECLARATIONS = /* glsl */ `
uniform float twinkleTime;
uniform float twinkleAmount;
float twHash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
// Sum of incommensurate sines: smooth, never repeating within a visit, cheap in a vertex shader.
float twWave(float t, float p) {
  return sin(t * 7.3 + p * 6.28) * 0.5 + sin(t * 11.1 + p * 17.0) * 0.3 + sin(t * 17.9 + p * 29.0) * 0.2;
}
`;

const APPLY = /* glsl */ `
  {
    vec3 twDir = normalize((matrixWorld * vec4(position, 1.0)).xyz);
    // Airmass grows toward the horizon; stars high overhead barely twinkle.
    float twLow = 1.0 - smoothstep(0.05, 0.6, twDir.y);
    float twAmp = twinkleAmount * mix(0.12, 0.55, twLow);
    float twP = twHash(float(gl_VertexID) + 0.5);
    float twT = twinkleTime * (0.8 + 0.5 * twP);
    vec3 twRgb = vec3(twWave(twT, twP), twWave(twT + 0.37 * twLow, twP + 0.11), twWave(twT + 0.71 * twLow, twP + 0.23));
    vColor *= max(vec3(0.0), 1.0 + twAmp * twRgb);
    // Daylight-balanced film renders most stars near white: keep a hint of each star's catalog tint (hot stars
    // bluish, cool ones amber) and offset the warm highlight grade, so the field does not read pink.
    float twL = dot(vColor, vec3(0.2126, 0.7152, 0.0722));
    vColor = mix(vec3(twL), vColor, 0.55) * vec3(0.94, 1.0, 1.1);
  }
`;

/** Adds twinkling and round star shapes to `material`. Returns the uniforms to drive: real seconds, and 0..1 strength (0 = still). */
export function addTwinkle(material: StarsMaterial): {
  time: Uniform<number>;
  amount: Uniform<number>;
} {
  const time = new Uniform(0);
  const amount = new Uniform(1);
  material.uniforms.twinkleTime = time;
  material.uniforms.twinkleAmount = amount;
  material.vertexShader = material.vertexShader
    .replace("void main() {", `${DECLARATIONS}\nvoid main() {`)
    .replace("gl_PointSize = pointSize;", `${APPLY}\n  gl_PointSize = pointSize;`);
  // GL points rasterize as squares. Shape each one as a soft round spot (a near-Gaussian like a star on film),
  // discarding the corners; the peak gain keeps the total light about the same as the old square.
  material.fragmentShader = material.fragmentShader.replace(
    "radiance += transmittance * vColor;",
    `vec2 twUv = gl_PointCoord * 2.0 - 1.0;
  float twR2 = dot(twUv, twUv);
  if (twR2 > 1.0) discard;
  radiance += transmittance * vColor * exp(-twR2 * 3.5) * 2.6;`,
  );
  material.needsUpdate = true;
  return { time, amount };
}

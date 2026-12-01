#version 300 es
// Field shader (GLSL ES 3.0 fallback). Each function mirrors one in field.wgsl, so keep the two in step.
// Integer hashes keep the noise identical on both backends (fract(sin) differs between GPUs).
precision highp float;
precision highp int;

uniform vec2 resolution;
uniform vec2 pointer;
uniform float time;
uniform float progress;
uniform float dpr;

out vec4 outColor;

const vec3 INK = vec3(0.051, 0.063, 0.078);      // #0d1014
const vec3 CHARCOAL = vec3(0.125, 0.145, 0.169); // #20252B
const vec3 COBALT = vec3(0.141, 0.329, 0.776);   // #2454C6
const vec3 VIOLET = vec3(0.396, 0.329, 0.643);   // #6554A4
const vec3 CYAN = vec3(0.459, 0.800, 0.839);     // #75CCD6
const vec3 SEAFOAM = vec3(0.722, 0.839, 0.800);  // #B8D6CC
const vec3 AMBER = vec3(0.757, 0.541, 0.196);    // #C18A32

uint pcg(uint v) {
  uint s = v * 747796405u + 2891336453u;
  uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return (w >> 22u) ^ w;
}

float hash2(uvec2 p) {
  return float(pcg(p.x + pcg(p.y))) / 4294967295.0;
}

// Value noise. The offset keeps lattice coordinates positive, so the int-to-uint cast is the same everywhere.
float noise(vec2 x) {
  vec2 i = floor(x);
  vec2 f = x - i;
  uvec2 c = uvec2(ivec2(i) + 4096);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = hash2(c);
  float b = hash2(c + uvec2(1u, 0u));
  float d = hash2(c + uvec2(0u, 1u));
  float e = hash2(c + uvec2(1u, 1u));
  return mix(mix(a, b, u.x), mix(d, e, u.x), u.y);
}

float fbm(vec2 x) {
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 3; i++) {
    v += amp * noise(x);
    // Rotate each octave so the lattice axes do not line up.
    x = vec2(0.8 * x.x - 0.6 * x.y, 0.6 * x.x + 0.8 * x.y) * 2.03 + vec2(17.1, 9.7);
    amp *= 0.5;
  }
  return v;
}

// Ordered-dither threshold from the 8x8 Bayer matrix, built from the bits of the cell index.
float bayer8(uvec2 c) {
  uint v = 0u;
  for (uint i = 0u; i < 3u; i++) {
    uint bx = (c.x >> i) & 1u;
    uint by = (c.y >> i) & 1u;
    v = v * 4u + ((bx ^ by) * 2u + by);
  }
  return (float(v) + 0.5) / 64.0;
}

struct Field {
  vec3 color;
  float lum;
};

// One soft light: a Gaussian of radius set by `k`, moving on a slow Lissajous path.
float light(vec2 uv, vec2 c, float k) {
  vec2 d = uv - c;
  return exp(-dot(d, d) * k);
}

Field field(vec2 uv0) {
  float t = time * 0.25;
  vec2 pu = (pointer - 0.5) * vec2(resolution.x / resolution.y, 1.0);
  vec2 d = uv0 - pu;
  float pull = exp(-dot(d, d) * 6.0);
  // The pointer bends the flow around it: a small twist plus a soft lens pull.
  vec2 uv = uv0 - (vec2(-d.y, d.x) * 0.35 + d * 0.25) * pull;

  // Domain warp: the lights and the bands are read through a slowly drifting noise field.
  vec2 p = uv * 1.3 + vec2(3.1, 7.4);
  float s = time * 0.03;
  vec2 q = vec2(fbm(p + vec2(0.0, s)), fbm(p + vec2(5.2, 1.3) - s));
  float f = fbm(p + 2.0 * q + vec2(s * 0.5, 0.0));
  vec2 w = uv + (q - 0.5) * 0.7;

  float lc = light(w, vec2(-0.32 + 0.22 * sin(t * 0.7), 0.08 + 0.2 * cos(t * 0.5)), 5.5);
  float ly = light(w, vec2(0.42 + 0.2 * cos(t * 0.6 + 1.0), -0.18 + 0.22 * sin(t * 0.8 + 2.0)), 8.0);
  float lv = light(w, vec2(0.08 + 0.34 * sin(t * 0.4 + 4.0), 0.32 + 0.14 * cos(t * 0.9)), 7.0);
  float la = light(w, vec2(0.22 + 0.3 * sin(t * 0.33 + 2.0), 0.05 + 0.25 * cos(t * 0.45 + 5.0)), 40.0);

  // Scroll progress moves the balance from cobalt and cyan toward violet and amber.
  float wc = 1.0 - 0.35 * progress;
  float wy = 0.9 * (1.0 - 0.85 * progress);
  float wv = 0.3 + 1.5 * progress;
  vec3 sum = COBALT * lc * wc + CYAN * ly * wy + VIOLET * lv * wv;
  float total = lc * wc + ly * wy + lv * wv;
  vec3 col = sum / max(total, 1e-4);

  // Flow bands: soft ridges that follow the warped field, so the light reads as moving currents.
  float band = 0.5 + 0.5 * sin(f * 30.0 + w.y * 5.0 - time * 0.08);
  float band2 = band * band;
  float energy = 1.0 - exp(-total * 1.35);
  float vig = 0.3 + 0.7 * smoothstep(1.2, 0.15, length(uv0 * vec2(0.75, 1.0)));
  float lum = (pow(energy, 1.5) * (0.45 + 0.75 * band2) + pull * 0.05) * vig;

  // Seafoam and amber are highlights on the band crests only, so they never wash out the base hues.
  col = mix(col, SEAFOAM, smoothstep(0.55, 0.95, lum) * band2 * 0.35);
  // A sharp mask keeps amber pure: a soft mix with cobalt would turn grey.
  float amber = smoothstep(0.26, 0.52, la * band2 * band2 * (0.4 + 0.6 * progress));
  col = mix(col, AMBER, clamp(amber, 0.0, 1.0));
  lum = max(lum, amber * 0.6);
  return Field(col, clamp(lum, 0.0, 1.0));
}

void main() {
  // Use a top-left origin so the pixel grid and `pointer` match the WGSL version.
  vec2 px = vec2(gl_FragCoord.x, resolution.y - gl_FragCoord.y);
  vec2 uv = (px - 0.5 * resolution) / resolution.y;
  float cell = max(3.0, floor(4.0 * dpr + 0.5));
  vec2 id = floor(px / cell);

  // The dots read the full field at the cell center, so a whole dot turns on or off together.
  // The glow reads the same field per pixel, so it stays smooth across cells.
  vec2 center = (id + 0.5) * cell;
  Field dots = field((center - 0.5 * resolution) / resolution.y);
  Field back = field(uv);
  // The small offset leaves the darkest areas empty instead of sprinkled with single dots.
  float on = step(bayer8(uvec2(id)), dots.lum * 1.1 - 0.035);

  // Each lit cell is a square dot with a soft edge and a gutter, so the grid reads as a lit screen.
  vec2 l = px - center;
  float box = max(abs(l.x), abs(l.y)) - cell * 0.37;
  float mask = clamp(0.5 - box, 0.0, 1.0);

  float lift = smoothstep(-0.7, 0.9, -uv.y);
  vec3 base = mix(INK, CHARCOAL, 0.2 + lift * 0.4);
  // Glow rises faster than linear, so the bright cores look lit from inside and the edges fall to dark.
  vec3 glow = back.color * (back.lum * 0.15 + back.lum * back.lum * 0.6);
  vec3 lit = dots.color * (0.7 + 0.55 * dots.lum);
  vec3 col = mix(base + glow, lit, on * mask);

  // Film grain changes 24 times a second; the frame index keeps it static in a still frame.
  uint frame = uint(floor(time * 24.0));
  float g = hash2(uvec2(px) + uvec2(frame * 7919u, 0u)) - 0.5;
  col += g * 0.03;
  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}

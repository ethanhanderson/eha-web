// Field shader (WGSL). Each function mirrors one in field.glsl, so keep the two in step.
// Uniform names match FieldUniforms in backend.ts; `dpr` is internal and sets the dither cell size.

struct Uniforms {
  resolution: vec2f,
  pointer: vec2f,
  time: f32,
  progress: f32,
  dpr: f32,
  pad: f32,
};

@group(0) @binding(0) var<uniform> u: Uniforms;

const INK = vec3f(0.051, 0.063, 0.078);      // #0d1014
const CHARCOAL = vec3f(0.125, 0.145, 0.169); // #20252B
const COBALT = vec3f(0.141, 0.329, 0.776);   // #2454C6
const VIOLET = vec3f(0.396, 0.329, 0.643);   // #6554A4
const CYAN = vec3f(0.459, 0.800, 0.839);     // #75CCD6
const SEAFOAM = vec3f(0.722, 0.839, 0.800);  // #B8D6CC
const AMBER = vec3f(0.757, 0.541, 0.196);    // #C18A32

// One triangle that covers the whole canvas, so no vertex buffer is needed.
@vertex
fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return vec4f(p * 2.0 - 1.0, 0.0, 1.0);
}

fn pcg(v: u32) -> u32 {
  let s = v * 747796405u + 2891336453u;
  let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return (w >> 22u) ^ w;
}

fn hash2(p: vec2u) -> f32 {
  return f32(pcg(p.x + pcg(p.y))) / 4294967295.0;
}

// Value noise. The offset keeps lattice coordinates positive, so the int-to-uint cast is the same everywhere.
fn noise(x: vec2f) -> f32 {
  let i = floor(x);
  let f = x - i;
  let c = vec2u(vec2i(i) + 4096);
  let w = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  let a = hash2(c);
  let b = hash2(c + vec2u(1u, 0u));
  let d = hash2(c + vec2u(0u, 1u));
  let e = hash2(c + vec2u(1u, 1u));
  return mix(mix(a, b, w.x), mix(d, e, w.x), w.y);
}

fn fbm(x0: vec2f) -> f32 {
  var x = x0;
  var v = 0.0;
  var amp = 0.5;
  for (var i = 0; i < 3; i++) {
    v += amp * noise(x);
    // Rotate each octave so the lattice axes do not line up.
    x = vec2f(0.8 * x.x - 0.6 * x.y, 0.6 * x.x + 0.8 * x.y) * 2.03 + vec2f(17.1, 9.7);
    amp *= 0.5;
  }
  return v;
}

// Ordered-dither threshold from the 8x8 Bayer matrix, built from the bits of the cell index.
fn bayer8(c: vec2u) -> f32 {
  var v = 0u;
  for (var i = 0u; i < 3u; i++) {
    let bx = (c.x >> i) & 1u;
    let by = (c.y >> i) & 1u;
    v = v * 4u + ((bx ^ by) * 2u + by);
  }
  return (f32(v) + 0.5) / 64.0;
}

struct Field {
  color: vec3f,
  lum: f32,
};

// One soft light: a Gaussian of radius set by `k`, moving on a slow Lissajous path.
fn light(uv: vec2f, c: vec2f, k: f32) -> f32 {
  let d = uv - c;
  return exp(-dot(d, d) * k);
}

fn field(uv0: vec2f) -> Field {
  let t = u.time * 0.25;
  let pu = (u.pointer - 0.5) * vec2f(u.resolution.x / u.resolution.y, 1.0);
  let d = uv0 - pu;
  let pull = exp(-dot(d, d) * 6.0);
  // The pointer bends the flow around it: a small twist plus a soft lens pull.
  let uv = uv0 - (vec2f(-d.y, d.x) * 0.35 + d * 0.25) * pull;

  // Domain warp: the lights and the bands are read through a slowly drifting noise field.
  let p = uv * 1.3 + vec2f(3.1, 7.4);
  let s = u.time * 0.03;
  let q = vec2f(fbm(p + vec2f(0.0, s)), fbm(p + vec2f(5.2, 1.3) - s));
  let f = fbm(p + 2.0 * q + vec2f(s * 0.5, 0.0));
  let w = uv + (q - 0.5) * 0.7;

  let lc = light(w, vec2f(-0.32 + 0.22 * sin(t * 0.7), 0.08 + 0.2 * cos(t * 0.5)), 5.5);
  let ly = light(w, vec2f(0.42 + 0.2 * cos(t * 0.6 + 1.0), -0.18 + 0.22 * sin(t * 0.8 + 2.0)), 8.0);
  let lv = light(w, vec2f(0.08 + 0.34 * sin(t * 0.4 + 4.0), 0.32 + 0.14 * cos(t * 0.9)), 7.0);
  let la = light(w, vec2f(0.22 + 0.3 * sin(t * 0.33 + 2.0), 0.05 + 0.25 * cos(t * 0.45 + 5.0)), 40.0);

  // Scroll progress moves the balance from cobalt and cyan toward violet and amber.
  let wc = 1.0 - 0.35 * u.progress;
  let wy = 0.9 * (1.0 - 0.85 * u.progress);
  let wv = 0.3 + 1.5 * u.progress;
  let sum = COBALT * lc * wc + CYAN * ly * wy + VIOLET * lv * wv;
  let total = lc * wc + ly * wy + lv * wv;
  var col = sum / max(total, 1e-4);

  // Flow bands: soft ridges that follow the warped field, so the light reads as moving currents.
  let band = 0.5 + 0.5 * sin(f * 30.0 + w.y * 5.0 - u.time * 0.08);
  let band2 = band * band;
  let energy = 1.0 - exp(-total * 1.35);
  let vig = 0.3 + 0.7 * smoothstep(1.2, 0.15, length(uv0 * vec2f(0.75, 1.0)));
  var lum = (pow(energy, 1.5) * (0.45 + 0.75 * band2) + pull * 0.05) * vig;

  // Seafoam and amber are highlights on the band crests only, so they never wash out the base hues.
  col = mix(col, SEAFOAM, smoothstep(0.55, 0.95, lum) * band2 * 0.35);
  // A sharp mask keeps amber pure: a soft mix with cobalt would turn grey.
  let amber = smoothstep(0.26, 0.52, la * band2 * band2 * (0.4 + 0.6 * u.progress));
  col = mix(col, AMBER, clamp(amber, 0.0, 1.0));
  lum = max(lum, amber * 0.6);
  return Field(col, clamp(lum, 0.0, 1.0));
}

@fragment
fn fs(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  // WebGPU already uses a top-left origin; field.glsl flips y to match.
  let px = pos.xy;
  let uv = (px - 0.5 * u.resolution) / u.resolution.y;
  let cell = max(3.0, floor(4.0 * u.dpr + 0.5));
  let id = floor(px / cell);

  // The dots read the full field at the cell center, so a whole dot turns on or off together.
  // The glow reads the same field per pixel, so it stays smooth across cells.
  let center = (id + 0.5) * cell;
  let dots = field((center - 0.5 * u.resolution) / u.resolution.y);
  let back = field(uv);
  // The small offset leaves the darkest areas empty instead of sprinkled with single dots.
  let on = step(bayer8(vec2u(id)), dots.lum * 1.1 - 0.035);

  // Each lit cell is a square dot with a soft edge and a gutter, so the grid reads as a lit screen.
  let l = px - center;
  let box = max(abs(l.x), abs(l.y)) - cell * 0.37;
  let mask = clamp(0.5 - box, 0.0, 1.0);

  let lift = smoothstep(-0.7, 0.9, -uv.y);
  let base = mix(INK, CHARCOAL, 0.2 + lift * 0.4);
  // Glow rises faster than linear, so the bright cores look lit from inside and the edges fall to dark.
  let glow = back.color * (back.lum * 0.15 + back.lum * back.lum * 0.6);
  let lit = dots.color * (0.7 + 0.55 * dots.lum);
  var col = mix(base + glow, lit, on * mask);

  // Film grain changes 24 times a second; the frame index keeps it static in a still frame.
  let frame = u32(floor(u.time * 24.0));
  let g = hash2(vec2u(px) + vec2u(frame * 7919u, 0u)) - 0.5;
  col += g * 0.03;
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}

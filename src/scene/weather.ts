// Cheap weather that every tier can afford, as one depth-aware post effect that runs after the clouds and the
// aerial perspective and before tone mapping:
//   - a distant rain shaft: a streaked curtain under the cloud base that thins toward the ground (virga),
//     hidden behind any terrain nearer than it. It is drawn here, not as a mesh, so the clouds' overlay
//     cannot paint over it.
//   - a dust haze that thickens with distance;
//   - where volumetric clouds are off, a thin drifting cloud deck in the sky;
//   - a faint night-sky glow.
// Its colors come from the current sun and sky light, so weather is lit like everything else, day or night.
import { Effect, EffectAttribute } from "postprocessing";
import { Color, Matrix4, type PerspectiveCamera, Uniform, Vector2, Vector3 } from "three";

/** Rain shaft size (m): width of the curtain and height from the ground to the cloud base. */
const SHAFT_WIDTH = 1700;
const SHAFT_HEIGHT = 2600;

const WEATHER_FRAG = /* glsl */ `
uniform float dust;
uniform float deck;
uniform vec3 dustColor;
uniform vec3 deckLit;
uniform vec3 deckShade;
uniform vec3 glow;
uniform float rain;
uniform vec3 rainColor;
uniform vec3 shaftBase;
uniform vec2 shaftSize;
uniform float time;
uniform vec2 drift;
uniform mat4 inverseProjection;
uniform mat4 cameraWorld;

float wHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float wNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(wHash(i), wHash(i + vec2(1.0, 0.0)), u.x), mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float wFbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * wNoise(p); p = p * 2.1 + 13.7; a *= 0.5; }
  return v;
}
// fbm that drops each octave once it is finer than a pixel (fw = noise units per pixel), so a grazing sky
// plane fades to its average instead of aliasing into horizontal streaks. Octaves at their average still count.
float wFbmAA(vec2 p, float fw) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    float keep = 1.0 - smoothstep(0.25, 0.6, fw);
    v += a * mix(0.5, wNoise(p), keep);
    p = p * 2.1 + 13.7;
    fw *= 2.1;
    a *= 0.5;
  }
  return v;
}

vec3 deckOver(vec3 c, vec3 dir) {
  // A cloud deck 4.5 km above the camera, seen from below. The +0.12 bends the plane down like the Earth's
  // curvature, so the deck does not run off to infinity at the horizon (that stretch is what read as streaks).
  vec2 p = dir.xz / (max(dir.y, 0.0) + 0.12) * 4500.0 + drift;
  // Keep noise coordinates small: large values lose float precision in the hash and band.
  vec2 q = mod(p, 2400.0 * 97.0);
  float px = length(fwidth(p));
  float d = smoothstep(0.45, 0.75, wFbmAA(q / 2400.0, px / 2400.0)) * deck;
  vec3 cloud = mix(deckShade, deckLit, wFbmAA(q / 900.0 + 3.0, px / 900.0));
  // Near the horizon the deck reads as an even overcast band, like distant cloud seen edge-on.
  float fade = smoothstep(0.0, 0.12, dir.y);
  vec3 band = mix(deckShade, deckLit, 0.5);
  return mix(c, mix(band, cloud, fade), min(1.0, d * fade + deck * 0.35 * (1.0 - fade)));
}


// The curtain stands on a vertical plane through shaftBase, facing the camera. Returns its opacity along this ray.
float shaftAlpha(vec3 origin, vec3 dir, float sceneDist) {
  vec2 n = normalize(shaftBase.xz - origin.xz);
  float t = dot(shaftBase.xz - origin.xz, n) / max(dot(dir.xz, n), 1e-4);
  if (t <= 0.0 || t > sceneDist) return 0.0;
  vec3 p = origin + dir * t;
  float u = dot(p.xz - shaftBase.xz, vec2(-n.y, n.x)) / shaftSize.x + 0.5;
  float v = (p.y - shaftBase.y) / shaftSize.y;
  if (u < 0.0 || u > 1.0 || v < 0.0 || v > 1.0) return 0.0;
  // Soft, slightly slanted streaks that drift down slowly; smooth noise, so no hard columns.
  float x = u * 26.0 + v * 3.0;
  float streaks = 0.7 + 0.3 * wNoise(vec2(x, v * 1.5 - time * 0.03)) + 0.15 * (wNoise(vec2(x * 3.1, v * 4.0 - time * 0.05)) - 0.5);
  // Dense under the cloud base, a little thinner toward the ground (virga), soft at the top.
  float vertical = (0.6 + 0.4 * smoothstep(0.0, 0.5, v)) * (1.0 - smoothstep(0.85, 1.0, v));
  float sides = pow(max(sin(3.14159 * u), 0.0), 0.8) * (0.85 + 0.15 * sin(v * 7.0 + u * 5.0));
  return rain * 0.9 * vertical * sides * streaks;
}

void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  vec3 c = inputColor.rgb;
  bool sky = depth >= 0.9999999;
  vec4 view = inverseProjection * vec4(uv * 2.0 - 1.0, 1.0, 1.0);
  vec3 viewDir = normalize(view.xyz / view.w);
  vec3 dir = normalize((cameraWorld * vec4(viewDir, 0.0)).xyz);
  // Night sky glow (airglow, scattered moonlight, far towns), which the clear-sky model leaves black.
  if (sky) c += glow * (0.3 + 0.7 * pow(1.0 - clamp(dir.y, 0.0, 1.0), 4.0));
  // Evaluated for every pixel (uniform control flow), so fwidth inside it is defined at the horizon edge.
  vec3 decked = deckOver(c, dir);
  if (deck > 0.0 && sky && dir.y > -0.02) c = decked;
  float dist = sky ? 1e7 : getViewZ(depth) / min(viewDir.z, -1e-3);
  if (rain > 0.0) c = mix(c, rainColor, shaftAlpha(cameraWorld[3].xyz, dir, dist));
  if (dust > 0.0) {
    float k = 1.0 - exp(-dist * 0.00011 * dust);
    c = mix(c, dustColor, k * (sky ? 0.85 : 1.0));
  }
  outputColor = vec4(c, inputColor.a);
}`;

const scratch = new Color();

/** Suspended dust is the color of the red sand it came from. */
const DUST_ALBEDO = new Color(0.62, 0.4, 0.26);

export interface WeatherState {
  /** 0..1 dust haze strength. */
  dust: number;
  /** 0..1 cloud deck strength (0 where volumetric clouds draw instead). */
  deck: number;
  /** Radiance of a white, level surface from the sun and moon, and from the sky. */
  direct: Color;
  sky: Color;
  /** Night sky glow radiance added to the sky. */
  glow: Color;
  /** 0..1 rain shaft strength, and real seconds (the streaks fall slowly). */
  rain: number;
  t: number;
  /** Wind drift of the deck (m). */
  driftX: number;
  driftZ: number;
}

export class WeatherEffect extends Effect {
  private readonly camera: PerspectiveCamera;

  /** `shaftBase` is the ground point under the rain shaft (world space). */
  constructor(camera: PerspectiveCamera, shaftBase: Vector3) {
    super("WeatherEffect", WEATHER_FRAG, {
      attributes: EffectAttribute.DEPTH,
      uniforms: new Map<string, Uniform>([
        ["dust", new Uniform(0)],
        ["deck", new Uniform(0)],
        ["dustColor", new Uniform(new Color())],
        ["deckLit", new Uniform(new Color())],
        ["deckShade", new Uniform(new Color())],
        ["glow", new Uniform(new Color())],
        ["rain", new Uniform(0)],
        ["rainColor", new Uniform(new Color())],
        ["shaftBase", new Uniform(new Vector3())],
        ["shaftSize", new Uniform(new Vector2(SHAFT_WIDTH, SHAFT_HEIGHT))],
        ["time", new Uniform(0)],
        ["drift", new Uniform(new Vector2())],
        ["inverseProjection", new Uniform(new Matrix4())],
        ["cameraWorld", new Uniform(new Matrix4())],
      ]),
    });
    this.camera = camera;
    this.u<Vector3>("shaftBase").value.copy(shaftBase);
  }

  private u<T>(name: string): Uniform<T> {
    return this.uniforms.get(name) as Uniform<T>;
  }

  /** Writes this frame's weather. Colors follow the current light, so weather is lit like everything else. */
  set(w: WeatherState): void {
    this.u<number>("dust").value = w.dust;
    this.u<number>("deck").value = w.deck;
    const dust = this.u<Color>("dustColor")
      .value.copy(w.sky)
      .add(scratch.copy(w.direct).multiplyScalar(0.6));
    dust.multiply(DUST_ALBEDO);
    this.u<Color>("deckLit")
      .value.copy(w.sky)
      .multiplyScalar(0.9)
      .add(scratch.copy(w.direct).multiplyScalar(0.35));
    this.u<Color>("deckShade").value.copy(w.sky).multiplyScalar(0.55);
    this.u<Vector2>("drift").value.set(w.driftX, w.driftZ);
    this.u<Color>("glow").value.copy(w.glow);
    this.u<number>("rain").value = w.rain;
    this.u<number>("time").value = w.t;
    // Rain under a storm cloud reads darker than the sky behind it.
    this.u<Color>("rainColor")
      .value.copy(w.sky)
      .multiplyScalar(0.5)
      .add(scratch.copy(w.direct).multiplyScalar(0.06));
  }

  /** Called by the effect pass before each render. */
  override update(): void {
    this.u<Matrix4>("inverseProjection").value.copy(this.camera.projectionMatrixInverse);
    this.u<Matrix4>("cameraWorld").value.copy(this.camera.matrixWorld);
  }
}

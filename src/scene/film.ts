// Film look, as pmndrs postprocessing effects that run after the aerial perspective, around one AgX tone map:
//   HalationEffect  (scene-referred, before tone mapping): the red-orange glow real film shows around bright
//                   highlights, from light scattering back through the film base. Thresholded and blurred by
//                   the library's bloom chain, then tinted, so only the sun and its glare bloom.
//   FilmGradeEffect (display-referred, after tone mapping): a gentle film-emulation grade (S-curve, lifted
//                   blacks, cool shadows, warm highlights), a soft vignette and fine luminance grain.
import { BlendFunction, BloomEffect, Effect } from "postprocessing";
import { Uniform, Vector3 } from "three";

const HALATION_FRAG = /* glsl */ `
#ifdef FRAMEBUFFER_PRECISION_HIGH
uniform mediump sampler2D map;
#else
uniform lowp sampler2D map;
#endif
uniform float intensity;
uniform vec3 tint;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  // Film halation is warm whatever the source color: weigh the glow by luminance, then tint it.
  float l = dot(texture2D(map, uv).rgb, vec3(0.2126, 0.7152, 0.0722));
  outputColor = vec4(tint * l * intensity, 1.0);
}`;

/** Scene radiance (after exposure) where halation starts; only the sun disk and hot glare pass. */
const HALATION_THRESHOLD = 3;

export class HalationEffect extends BloomEffect {
  constructor(levels: number) {
    super({
      blendFunction: BlendFunction.ADD,
      mipmapBlur: true,
      levels,
      radius: 0.7,
      intensity: 0.12,
    });
    this.uniforms.set("tint", new Uniform(new Vector3(1, 0.3, 0.08)));
    this.setFragmentShader(HALATION_FRAG);
  }

  /** Exposure is applied in tone mapping, so the threshold follows it to stay at the same picture brightness. */
  setExposure(exposure: number): void {
    // The glow is added before tone mapping, which applies the exposure itself; only the threshold and its
    // knee move, so halation starts at the same picture brightness at noon and at night.
    this.luminanceMaterial.threshold = HALATION_THRESHOLD / exposure;
    this.luminanceMaterial.smoothing = (HALATION_THRESHOLD * 0.6) / exposure;
  }

  set levels(value: number) {
    this.mipmapBlurPass.levels = value;
  }

  /** 0 = day, 1 = night: halation fades to a faint warm halo so point-like stars keep their own color. */
  setNight(night: number): void {
    this.intensity = 0.12 * (1 - 0.85 * night);
  }
}

const GRADE_FRAG = /* glsl */ `
uniform float grain;
uniform float seed;
float grainHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  // Grade in a perceptual (gamma) space: gentle S-curve, lifted blacks, cool-cyan shadows, warm highlights.
  vec3 g = pow(max(inputColor.rgb, 0.0), vec3(1.0 / 2.2));
  float l = dot(g, vec3(0.2126, 0.7152, 0.0722));
  // AgX is deliberately desaturated; restore some of a color negative's saturation ("punchy").
  g = mix(vec3(l), g, 1.1);
  g += vec3(-0.014, 0.004, 0.014) * (1.0 - smoothstep(0.0, 0.45, l));
  g += vec3(0.018, 0.006, -0.018) * smoothstep(0.55, 1.0, l);
  g = mix(g, g * g * (3.0 - 2.0 * g), 0.28);
  g = 0.026 + g * (1.0 - 0.04);
  vec2 d = uv - 0.5;
  g *= 1.0 - dot(d, d) * 0.38;
  // Grain: two hashed octaves per pixel, strongest in the mid-tones as on a fine-grained stock.
  vec2 px = floor(uv * resolution);
  float n = grainHash(px + seed * 17.0) + grainHash(px * 1.7 + seed * 5.0) - 1.0;
  g += n * grain * (0.5 + 0.5 * (1.0 - abs(l * 2.0 - 1.0)));
  outputColor = vec4(pow(max(g, 0.0), vec3(2.2)), inputColor.a);
}`;

export class FilmGradeEffect extends Effect {
  constructor() {
    super("FilmGradeEffect", GRADE_FRAG, {
      uniforms: new Map<string, Uniform>([
        ["grain", new Uniform(0.022)],
        ["seed", new Uniform(0)],
      ]),
    });
  }

  /** Grain seed. Change it only while the picture moves, so a still frame keeps a still grain. */
  set seed(value: number) {
    (this.uniforms.get("seed") as Uniform<number>).value = value;
  }
}

// One film pass: halation, tone mapping (AgX), a film-emulation grade, grain and a soft vignette.
// Halation is the red-orange glow that real film shows around bright highlights (light scattering back
// through the film base). It is built from a thresholded, blurred, quarter-size copy of the frame.
import {
  HalfFloatType,
  ShaderMaterial,
  type Texture,
  Vector2,
  type WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { FullScreenQuad, Pass } from "three/addons/postprocessing/Pass.js";

const QUAD_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

// Keeps only highlights, with a soft knee so the glow does not switch on at a hard edge.
const BRIGHT_FRAG = /* glsl */ `
uniform sampler2D uScene;
uniform float uThreshold;
uniform float uExposure;
varying vec2 vUv;
void main() {
  // Threshold after exposure, so only the sun and its glare pass, whatever the time of day.
  vec3 c = texture2D(uScene, vUv).rgb * uExposure;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float w = smoothstep(uThreshold, uThreshold * 2.5, l);
  gl_FragColor = vec4(min(c * w, vec3(24.0)), 1.0);
}`;

// Nine-tap separable gaussian.
const BLUR_FRAG = /* glsl */ `
uniform sampler2D uInput;
uniform vec2 uStep;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(uInput, vUv).rgb * 0.2270;
  c += texture2D(uInput, vUv + uStep * 1.3846).rgb * 0.3162;
  c += texture2D(uInput, vUv - uStep * 1.3846).rgb * 0.3162;
  c += texture2D(uInput, vUv + uStep * 3.2308).rgb * 0.0703;
  c += texture2D(uInput, vUv - uStep * 3.2308).rgb * 0.0703;
  gl_FragColor = vec4(c, 1.0);
}`;

const FILM_FRAG = /* glsl */ `
#include <tonemapping_pars_fragment>
uniform sampler2D uScene;
uniform sampler2D uHalo;
uniform float uExposure;
uniform float uHalation;
uniform float uGrain;
uniform float uSeed;
uniform vec2 uResolution;
varying vec2 vUv;

float grainHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec3 c = texture2D(uScene, vUv).rgb;
  // Halation: the glow is warm red-orange and strongest right at the highlight's edge.
  vec3 halo = texture2D(uHalo, vUv).rgb;
  float haloL = dot(halo, vec3(0.2126, 0.7152, 0.0722));
  c += vec3(1.0, 0.32, 0.1) * haloL * uHalation;

  c = AgXToneMapping(c * uExposure);

  // Film grade in a perceptual space: gentle S-curve, lifted blacks, cool-cyan shadows, warm highlights.
  vec3 g = pow(max(c, 0.0), vec3(1.0 / 2.2));
  float l = dot(g, vec3(0.2126, 0.7152, 0.0722));
  g = mix(vec3(l), g, 0.88);
  g += vec3(-0.018, 0.006, 0.016) * (1.0 - smoothstep(0.0, 0.45, l));
  g += vec3(0.022, 0.008, -0.022) * smoothstep(0.55, 1.0, l);
  g = mix(g, g * g * (3.0 - 2.0 * g), 0.22);
  g = 0.032 + g * (1.0 - 0.045);

  vec2 d = vUv - 0.5;
  g *= 1.0 - dot(d, d) * 0.42;

  // Grain: finer and stronger in the mid-tones, as on a fine-grained film stock.
  vec2 px = floor(vUv * uResolution);
  float n = grainHash(px + uSeed * 17.0) + grainHash(px * 1.7 + uSeed * 5.0) - 1.0;
  g += n * uGrain * (0.55 + 0.45 * (1.0 - abs(l * 2.0 - 1.0)));

  gl_FragColor = vec4(pow(max(g, 0.0), vec3(2.2)), 1.0);
}`;

function quad(
  fragmentShader: string,
  uniforms: Record<string, { value: unknown }>,
): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: QUAD_VERT,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
  });
}

function target(): WebGLRenderTarget {
  return new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
}

export class FilmPass extends Pass {
  /** Exposure before tone mapping; the world raises it at night so moonlight reads, like a pushed stock. */
  exposure = 1;
  /** Blur passes for the halation glow (quality tiers: 1 on low, 2 above). */
  blurPasses = 2;
  private readonly quad = new FullScreenQuad();
  private readonly a = target();
  private readonly b = target();
  private readonly bright = quad(BRIGHT_FRAG, {
    uScene: { value: null },
    uThreshold: { value: 1.6 },
    uExposure: { value: 1 },
  });
  private readonly blur = quad(BLUR_FRAG, {
    uInput: { value: null },
    uStep: { value: new Vector2() },
  });
  private readonly film = quad(FILM_FRAG, {
    uScene: { value: null },
    uHalo: { value: null },
    uExposure: { value: 1 },
    uHalation: { value: 0.55 },
    uGrain: { value: 0.028 },
    uSeed: { value: 0 },
    uResolution: { value: new Vector2(1, 1) },
    toneMappingExposure: { value: 1 },
  });

  /** Grain seed. Change it only while the picture moves, so a still frame keeps a still grain. */
  set seed(value: number) {
    this.film.uniforms.uSeed.value = value;
  }

  override setSize(width: number, height: number): void {
    const w = Math.max(1, Math.floor(width / 4));
    const h = Math.max(1, Math.floor(height / 4));
    this.a.setSize(w, h);
    this.b.setSize(w, h);
    (this.film.uniforms.uResolution.value as Vector2).set(width, height);
  }

  override render(
    renderer: WebGLRenderer,
    writeBuffer: WebGLRenderTarget,
    readBuffer: WebGLRenderTarget,
  ): void {
    this.bright.uniforms.uExposure.value = this.exposure;
    this.draw(renderer, this.bright, this.a, { uScene: readBuffer.texture });
    const step = this.blur.uniforms.uStep.value as Vector2;
    for (let i = 0; i < this.blurPasses; i++) {
      const spread = 1.5 + i * 3;
      step.set(spread / this.a.width, 0);
      this.draw(renderer, this.blur, this.b, { uInput: this.a.texture });
      step.set(0, spread / this.a.height);
      this.draw(renderer, this.blur, this.a, { uInput: this.b.texture });
    }
    this.film.uniforms.uExposure.value = this.exposure;
    this.draw(renderer, this.film, this.renderToScreen ? null : writeBuffer, {
      uScene: readBuffer.texture,
      uHalo: this.a.texture,
    });
  }

  private draw(
    renderer: WebGLRenderer,
    material: ShaderMaterial,
    out: WebGLRenderTarget | null,
    inputs: Record<string, Texture>,
  ): void {
    for (const [name, tex] of Object.entries(inputs)) material.uniforms[name].value = tex;
    this.quad.material = material;
    renderer.setRenderTarget(out);
    this.quad.render(renderer);
  }

  override dispose(): void {
    this.a.dispose();
    this.b.dispose();
    for (const m of [this.bright, this.blur, this.film]) m.dispose();
    this.quad.dispose();
  }
}

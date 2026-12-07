import {
  DitheringShapes,
  DitheringTypes,
  GrainGradientShapes,
  ShaderFitOptions,
  ShaderMount,
  defaultObjectSizing,
  defaultPatternSizing,
  ditheringFragmentShader,
  getShaderColorFromString,
  getShaderNoiseTexture,
  grainGradientFragmentShader,
  meshGradientFragmentShader,
  type ShaderMountUniforms,
  type ShaderSizingParams,
} from "@paper-design/shaders";
import type { Cleanup } from "../lib/motion.ts";
import { onMotionChange, prefersReducedMotion } from "../lib/motion.ts";
import { FIELDS, isFieldName, type FieldSpec, type ShaderToken } from "./fields.ts";

type Rgba = [number, number, number, number];

/** Sizing uniforms in the shape the Paper React wrapper passes them. */
function sizing(params: Required<ShaderSizingParams>): ShaderMountUniforms {
  return {
    u_fit: ShaderFitOptions[params.fit],
    u_scale: params.scale,
    u_rotation: params.rotation,
    u_originX: params.originX,
    u_originY: params.originY,
    u_offsetX: params.offsetX,
    u_offsetY: params.offsetY,
    u_worldWidth: params.worldWidth,
    u_worldHeight: params.worldHeight,
  };
}

/** Ensures: the token's computed value as RGBA in 0..1; throws when the token is empty (a tokens.css mistake). */
function readColor(style: CSSStyleDeclaration, token: ShaderToken): Rgba {
  const value = style.getPropertyValue(token).trim();
  if (!value) throw new Error(`mountFields: ${token} is not defined in tokens.css`);
  return getShaderColorFromString(value);
}

/** The fragment shader and uniforms for one field, with colors read from the current tokens. */
function program(spec: FieldSpec, style: CSSStyleDeclaration): [string, ShaderMountUniforms] {
  const color = (token: ShaderToken): Rgba => readColor(style, token);
  switch (spec.shader) {
    case "mesh":
      return [
        meshGradientFragmentShader,
        {
          ...sizing(defaultPatternSizing),
          u_colors: spec.colors.map(color),
          u_colorsCount: spec.colors.length,
          u_distortion: spec.distortion,
          u_swirl: spec.swirl,
          u_grainMixer: spec.grain,
          u_grainOverlay: spec.grain / 2,
        },
      ];
    case "grain":
      return [
        grainGradientFragmentShader,
        {
          ...sizing({ ...defaultObjectSizing, fit: "cover" }),
          u_colorBack: color(spec.back),
          u_colors: spec.colors.map(color),
          u_colorsCount: spec.colors.length,
          u_softness: spec.softness,
          u_intensity: spec.intensity,
          u_noise: spec.noise,
          u_shape: GrainGradientShapes[spec.shape],
          u_noiseTexture: getShaderNoiseTexture(),
        },
      ];
    case "dither":
      return [
        ditheringFragmentShader,
        {
          ...sizing({ ...defaultObjectSizing, fit: "cover" }),
          u_colorBack: color(spec.back),
          u_colorFront: color(spec.front),
          u_shape: DitheringShapes[spec.shape],
          u_type: DitheringTypes[spec.type],
          u_pxSize: spec.size,
        },
      ];
  }
}

interface Field {
  spec: FieldSpec;
  host: HTMLElement;
  mount: ShaderMount;
}

/** Ensures: a mounted field, or null with `data-field-state="static"` when WebGL is missing or fails. */
function mountOne(host: HTMLElement, speed: (spec: FieldSpec) => number): Field | null {
  const name = host.dataset.field;
  if (!isFieldName(name)) throw new Error(`mountFields: unknown field "${String(name)}"`);
  const spec = FIELDS[name];
  try {
    const [shader, uniforms] = program(spec, getComputedStyle(host));
    const mount = new ShaderMount(host, shader, uniforms, undefined, speed(spec), spec.frame);
    mount.canvasElement.setAttribute("aria-hidden", "true");
    host.dataset.fieldState = "ready";
    return { spec, host, mount };
  } catch (error) {
    host.dataset.fieldState = "static";
    console.warn("[fields] static fallback", error);
    return null;
  }
}

/**
 * Mounts one Paper shader per `[data-field]` host inside root (the only public entry to src/shader/, I2).
 * Requires: each host's `data-field` is a FieldName; each `--shader-*` token resolves to a plain color.
 * Ensures: each host gets one canvas and `data-field-state="ready"`, or `"static"` when WebGL is missing (the CSS
 * gradient under it stays); under reduced motion, at load or when it changes, every field draws its still frame
 * (speed 0, I3); there is no on-page pause control: the device setting decides. Each ShaderMount already stops its
 * frame loop while its host is off screen or the tab is hidden. A color-scheme change re-reads the tokens. The
 * cleanup disposes every shader and listener.
 */
export function mountFields(root: HTMLElement): Cleanup {
  let reduced = prefersReducedMotion();
  const speed = (spec: FieldSpec): number => (reduced ? 0 : spec.speed);
  const hosts = [...root.querySelectorAll<HTMLElement>("[data-field]")];
  const fields: Field[] = [];
  let disposed = false;
  const add = (host: HTMLElement): void => {
    if (disposed) return;
    const field = mountOne(host, speed);
    if (field) fields.push(field);
  };

  const apply = (): void => {
    for (const f of fields) {
      f.mount.setSpeed(speed(f.spec));
      // A still field shows its designed frame, not wherever the clock stopped.
      if (reduced) f.mount.setFrame(f.spec.frame);
    }
  };
  const recolor = (): void => {
    for (const f of fields) f.mount.setUniforms(program(f.spec, getComputedStyle(f.host))[1]);
  };

  const scheme =
    typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: dark)") : null;
  scheme?.addEventListener("change", recolor);
  const stopMotion = onMotionChange((value) => {
    reduced = value;
    apply();
  });
  // The grain shader samples a noise image that must finish loading before the shader mounts.
  const noise = getShaderNoiseTexture();
  for (const host of hosts) {
    const needsNoise = host.dataset.field === "grain" && noise && !noise.complete;
    if (!needsNoise) add(host);
    else
      void noise.decode().then(
        () => add(host),
        () => add(host),
      );
  }
  apply();

  return () => {
    disposed = true;
    scheme?.removeEventListener("change", recolor);
    stopMotion();
    for (const f of fields) f.mount.dispose();
  };
}

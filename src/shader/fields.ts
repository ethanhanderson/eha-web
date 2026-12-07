// Shader fields: which Paper shader each `[data-field]` host draws, and with which brand colors.
// Colors are CSS token names, read at mount time, so tokens.css stays the only place with raw colors (I4).

/** The fields on the page: the hero mesh, the dithered phone stage, the grainy violet stage, and the seafoam
 *  mesh behind the Sunday Manager case study hero. */
export type FieldName = "hero" | "dither" | "grain" | "meadow";

/** A `--shader-*` token in tokens.css. Each one must resolve to a plain hex color (no color-mix). */
export type ShaderToken = `--shader-${string}`;

export type FieldSpec =
  | {
      shader: "mesh";
      colors: readonly ShaderToken[];
      distortion: number;
      swirl: number;
      grain: number;
      speed: number;
      /** Fixed start frame (ms), so the still frame under reduced motion is the designed one. */
      frame: number;
    }
  | {
      shader: "grain";
      back: ShaderToken;
      colors: readonly ShaderToken[];
      shape: "wave" | "dots" | "truchet" | "corners" | "ripple" | "blob" | "sphere";
      softness: number;
      intensity: number;
      noise: number;
      speed: number;
      frame: number;
    }
  | {
      shader: "dither";
      back: ShaderToken;
      front: ShaderToken;
      shape: "simplex" | "warp" | "dots" | "wave" | "ripple" | "swirl" | "sphere";
      type: "random" | "2x2" | "4x4" | "8x8";
      /** Dither cell size in CSS pixels. */
      size: number;
      speed: number;
      frame: number;
    };

/** The designed fields. Speeds stay low: the motion is ambient, never the subject (subtle, per the brief). */
export const FIELDS: Readonly<Record<FieldName, FieldSpec>> = {
  hero: {
    shader: "mesh",
    colors: ["--shader-cobalt-deep", "--shader-cobalt", "--shader-violet", "--shader-cyan"],
    distortion: 0.8,
    swirl: 0.12,
    grain: 0.06,
    speed: 0.18,
    frame: 41_000,
  },
  grain: {
    shader: "grain",
    back: "--shader-violet",
    colors: ["--shader-cobalt", "--shader-cyan", "--shader-violet"],
    shape: "corners",
    softness: 0.9,
    intensity: 0.2,
    noise: 0.18,
    speed: 0.25,
    frame: 12_000,
  },
  meadow: {
    shader: "mesh",
    colors: ["--shader-seafoam", "--shader-cyan", "--shader-paper", "--shader-seafoam"],
    distortion: 0.7,
    swirl: 0.1,
    grain: 0.05,
    speed: 0.16,
    frame: 23_000,
  },
  dither: {
    shader: "dither",
    back: "--shader-charcoal",
    front: "--shader-cyan",
    shape: "sphere",
    type: "4x4",
    size: 3,
    speed: 0.2,
    frame: 8_000,
  },
};

/** Ensures: true when `value` names a field in FIELDS. */
export function isFieldName(value: string | undefined): value is FieldName {
  return value !== undefined && Object.hasOwn(FIELDS, value);
}

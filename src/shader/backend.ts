/** Rendering backend the shader controller picks (I2). */
export type ShaderBackend = "webgpu" | "webgl2" | "static";

export interface ShaderCaps {
  webgpu: boolean;
  webgl2: boolean;
  reducedMotion: boolean;
}

/** Uniform inputs shared by both backends. One name for each value in WGSL and GLSL. */
export interface FieldUniforms {
  time: number;
  resolution: [number, number];
  pointer: [number, number];
  /** 0..1 scroll progress of the section through the viewport. */
  progress: number;
}

/** A running renderer. Both backends implement it. */
export interface FieldRenderer {
  readonly backend: Exclude<ShaderBackend, "static">;
  render(u: FieldUniforms): void;
  resize(width: number, height: number): void;
  destroy(): void;
}

/**
 * Picks the backend. Pure.
 * Ensures: "webgpu" when caps.webgpu; else "webgl2" when caps.webgl2; else "static".
 * Reduced motion does not change the backend; it only stops the clock (see I3).
 */
export function chooseBackend(caps: ShaderCaps): ShaderBackend {
  throw new Error("not implemented");
}

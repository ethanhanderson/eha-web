/** Rendering backend the shader controller can use (I2). */
export type ShaderBackend = "webgpu" | "webgl2" | "static";

export interface ShaderCaps {
  webgpu: boolean;
  webgl2: boolean;
}

/**
 * Uniform inputs shared by both backends. One name for each value in WGSL and GLSL.
 * Units: `time` seconds of running time (paused time is not counted); `resolution` device pixels;
 * `pointer` 0..1 in canvas space (0.5, 0.5 when no pointer); `progress` 0..1 scroll progress of the section.
 */
export interface FieldUniforms {
  time: number;
  resolution: [number, number];
  pointer: [number, number];
  progress: number;
}

/** A running renderer. Both backends implement it. */
export interface FieldRenderer {
  readonly backend: Exclude<ShaderBackend, "static">;
  /** Ensures: draws one frame; never throws; no-op after destroy or loss. */
  render(u: FieldUniforms): void;
  /** Requires: width, height in device pixels, each >= 1. */
  resize(width: number, height: number): void;
  /** Ensures: idempotent; frees GPU resources. */
  destroy(): void;
  /** Calls `cb` once when the GPU device or context is lost. */
  onLost(cb: () => void): void;
}

/**
 * Orders the backends to try. Pure.
 * Ensures: ["webgpu", "webgl2", "static"] filtered by caps; "static" is always last.
 * The caller tries each in order on a fresh canvas, so a WebGPU init failure still reaches WebGL2.
 */
export function backendOrder(caps: ShaderCaps): ShaderBackend[] {
  const order: ShaderBackend[] = [];
  if (caps.webgpu) order.push("webgpu");
  if (caps.webgl2) order.push("webgl2");
  order.push("static");
  return order;
}

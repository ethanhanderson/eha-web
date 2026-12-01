import type { FieldRenderer } from "./backend.ts";

/**
 * Creates the WebGL2 fallback renderer (`field.glsl`), visually matched to the WGSL version.
 * Ensures: returns null (never throws) when WebGL2 is not available.
 */
export function createWebGLRenderer(canvas: HTMLCanvasElement): FieldRenderer | null {
  throw new Error("not implemented");
}

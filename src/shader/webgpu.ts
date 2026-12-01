import type { FieldRenderer } from "./backend.ts";

/**
 * Creates the WebGPU renderer for the field shader (`field.wgsl`).
 * Ensures: resolves null (never throws) when no adapter/device is available, so the caller can fall back.
 */
export async function createWebGPURenderer(
  canvas: HTMLCanvasElement,
): Promise<FieldRenderer | null> {
  throw new Error("not implemented");
}

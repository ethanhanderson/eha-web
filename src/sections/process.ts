import type { Profile } from "../content/types.ts";

/**
 * Process stage: the WebGPU field canvas behind the Built → Reviewed → Tested steps.
 * Ensures: <section id="process"> that contains exactly one <canvas data-shader> (I2: the shader module mounts it).
 */
export function renderProcess(profile: Profile): HTMLElement {
  throw new Error("not implemented");
}

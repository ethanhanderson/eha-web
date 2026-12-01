import type { Profile, UiCopy } from "../content/types.ts";

/**
 * Process stage: the WebGPU field canvas behind the Built → Reviewed → Tested steps.
 * Ensures: <section id="process"> that contains exactly one `[data-shader]` host element; the shader module adds the canvas (I2).
 */
export function renderProcess(profile: Profile, ui: UiCopy): HTMLElement {
  throw new Error("not implemented");
}

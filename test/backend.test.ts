import { describe, expect, it } from "vite-plus/test";
import { chooseBackend } from "../src/shader/backend.ts";

describe("chooseBackend", () => {
  it("prefers WebGPU", () => {
    expect(chooseBackend({ webgpu: true, webgl2: true, reducedMotion: false })).toBe("webgpu");
  });
  it("falls back to WebGL2", () => {
    expect(chooseBackend({ webgpu: false, webgl2: true, reducedMotion: false })).toBe("webgl2");
  });
  it("falls back to static", () => {
    expect(chooseBackend({ webgpu: false, webgl2: false, reducedMotion: false })).toBe("static");
  });
  it("keeps the backend under reduced motion (I3 stops the clock, not the renderer)", () => {
    expect(chooseBackend({ webgpu: true, webgl2: true, reducedMotion: true })).toBe("webgpu");
  });
});

import { describe, expect, it } from "vite-plus/test";
import { backendOrder } from "../src/shader/backend.ts";

describe("backendOrder", () => {
  it("tries WebGPU, then WebGL2, then static", () => {
    expect(backendOrder({ webgpu: true, webgl2: true })).toEqual(["webgpu", "webgl2", "static"]);
  });
  it("skips WebGPU when absent", () => {
    expect(backendOrder({ webgpu: false, webgl2: true })).toEqual(["webgl2", "static"]);
  });
  it("always ends with static", () => {
    expect(backendOrder({ webgpu: false, webgl2: false })).toEqual(["static"]);
    expect(backendOrder({ webgpu: true, webgl2: false })).toEqual(["webgpu", "static"]);
  });
});

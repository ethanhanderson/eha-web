import { afterEach, describe, expect, it } from "vite-plus/test";
import { mountShader } from "../src/shader/mount.ts";

// happy-dom has no WebGPU and no WebGL2, so the mount must reach the static fallback without throwing.
describe("mountShader", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  function makeHost(): HTMLElement {
    const host = document.createElement("div");
    host.dataset.shader = "";
    document.body.append(host);
    return host;
  }

  it("falls back to static when no GPU API is available", async () => {
    const host = makeHost();
    const cleanup = mountShader(host);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(host.dataset.backend).toBe("static");
    expect(host.querySelector("canvas")).toBeNull();
    expect(host.dataset.ready).toBeUndefined();
    cleanup();
  });

  it("has an idempotent cleanup", async () => {
    const host = makeHost();
    const cleanup = mountShader(host);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(() => {
      cleanup();
      cleanup();
    }).not.toThrow();
    expect(host.querySelector("canvas")).toBeNull();
  });

  it("can clean up before the async init settles", () => {
    const host = makeHost();
    const cleanup = mountShader(host);
    expect(() => cleanup()).not.toThrow();
    expect(host.querySelector("canvas")).toBeNull();
  });
});

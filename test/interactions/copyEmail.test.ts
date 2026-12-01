import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { initCopy } from "../../src/interactions/copyEmail.ts";

function setup() {
  const root = document.createElement("div");
  root.innerHTML = `<button data-copy="ethan@ehadev.com" data-copied-label="Copied" data-failed-label="Press ⌘C to copy"><span data-copy-label>Copy email</span></button><p data-live></p>`;
  document.body.append(root);
  return {
    root,
    button: root.querySelector("button")!,
    label: root.querySelector("[data-copy-label]")!,
    live: root.querySelector("[data-live]")!,
  };
}
const flush = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};

describe("initCopy", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    document.body.replaceChildren();
  });

  it("copies, shows the copied state, announces, then restores after 1.6s", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const { root, button, label, live } = setup();
    const stop = initCopy(root);
    button.click();
    await flush();
    expect(writeText).toHaveBeenCalledWith("ethan@ehadev.com");
    expect(button.dataset.state).toBe("copied");
    expect(label.textContent).toBe("Copied");
    expect(live.textContent).toBe("Copied");
    vi.advanceTimersByTime(1600);
    expect(button.hasAttribute("data-state")).toBe(false);
    expect(label.textContent).toBe("Copy email");
    stop();
  });

  it("shows the failed state when the clipboard rejects", async () => {
    vi.stubGlobal("navigator", {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error("no")) },
    });
    const { root, button, label } = setup();
    const stop = initCopy(root);
    button.click();
    await flush();
    expect(button.dataset.state).toBe("failed");
    expect(label.textContent).toBe("Press ⌘C to copy");
    stop();
  });

  it("restarts the timer on repeat clicks and cleans up twice safely", async () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
    const { root, button, label } = setup();
    const stop = initCopy(root);
    button.click();
    await flush();
    vi.advanceTimersByTime(1000);
    button.click();
    await flush();
    vi.advanceTimersByTime(1000);
    expect(button.dataset.state).toBe("copied");
    stop();
    stop();
    expect(label.textContent).toBe("Copy email");
    expect(vi.getTimerCount()).toBe(0);
    button.click();
    await flush();
    expect(button.hasAttribute("data-state")).toBe(false);
  });
});

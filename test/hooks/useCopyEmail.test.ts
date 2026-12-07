import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

// Sonner's toast is a side channel (the viewport is not mounted here); the hook's state is what is under test.
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
import { toast } from "sonner";
import { ui } from "../../src/content/ui.ts";
import { useCopyEmail } from "../../src/hooks/useCopyEmail.ts";
import { act } from "react";
import { mount, type Mounted } from "../render.ts";

const EMAIL = "ethan@ehadev.com";

function Probe() {
  const copier = useCopyEmail(EMAIL, ui);
  return createElement(
    "button",
    { onClick: () => void copier.copy(), "data-state": copier.state },
    copier.state,
  );
}

describe("useCopyEmail", () => {
  let view: Mounted | null = null;
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(toast.success).mockClear();
    vi.mocked(toast.error).mockClear();
  });
  afterEach(async () => {
    await view?.unmount();
    view = null;
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const click = async (): Promise<HTMLButtonElement> => {
    view = view ?? (await mount(createElement(Probe)));
    const button = view.host.querySelector("button")!;
    await act(async () => {
      button.click();
    });
    return button;
  };

  it("copies, reports copied, then returns to idle after 1.6s", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const button = await click();
    expect(writeText).toHaveBeenCalledWith(EMAIL);
    expect(button.dataset.state).toBe("copied");
    expect(toast.success).toHaveBeenCalledWith(ui.actions.copied);
    await act(async () => {
      vi.advanceTimersByTime(1599);
    });
    expect(button.dataset.state).toBe("copied");
    await act(async () => {
      vi.advanceTimersByTime(1);
    });
    expect(button.dataset.state).toBe("idle");
  });

  it("reports failed when the clipboard rejects", async () => {
    vi.stubGlobal("navigator", {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error("no")) },
    });
    const button = await click();
    expect(button.dataset.state).toBe("failed");
    expect(toast.error).toHaveBeenCalledWith(ui.actions.copyFailed);
  });

  it("reports failed, without throwing, when there is no clipboard API", async () => {
    vi.stubGlobal("navigator", {});
    const button = await click();
    expect(button.dataset.state).toBe("failed");
  });

  it("restarts the timer on a repeat click", async () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
    const button = await click();
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    await click();
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    expect(button.dataset.state).toBe("copied");
    await act(async () => {
      vi.advanceTimersByTime(600);
    });
    expect(button.dataset.state).toBe("idle");
  });
});

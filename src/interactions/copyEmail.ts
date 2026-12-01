import type { Cleanup } from "../lib/motion.ts";

const RESET_MS = 1600;

type Entry = { original: string; timer: ReturnType<typeof setTimeout> };

async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (!navigator.clipboard) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * `button[data-copy="<text>"]` copies the attribute value to the clipboard; the label inside `[data-copy-label]`
 * changes to `data-copied-label` for 1.6s. On clipboard failure, the label says `data-failed-label`.
 * The result is announced in the `[data-live]` region that `renderContact` provides.
 */
export function initCopy(root: HTMLElement): Cleanup {
  const entries = new Map<HTMLElement, Entry>();
  let stopped = false;

  const live = (): Element | null =>
    root.querySelector("[data-live]") ?? root.ownerDocument.querySelector("[data-live]");

  const restore = (button: HTMLElement, entry: Entry): void => {
    clearTimeout(entry.timer);
    entries.delete(button);
    button.removeAttribute("data-state");
    const label = button.querySelector("[data-copy-label]");
    if (label) label.textContent = entry.original;
    const region = live();
    if (region) region.textContent = "";
  };

  const present = (button: HTMLElement, ok: boolean): void => {
    const message = button.getAttribute(ok ? "data-copied-label" : "data-failed-label") ?? "";
    button.setAttribute("data-state", ok ? "copied" : "failed");
    const label = button.querySelector("[data-copy-label]");
    if (label) label.textContent = message;
    const region = live();
    if (region) region.textContent = message;
  };

  const show = (button: HTMLElement, ok: boolean): void => {
    const prev = entries.get(button);
    const original = prev?.original ?? button.querySelector("[data-copy-label]")?.textContent ?? "";
    if (prev) clearTimeout(prev.timer);
    present(button, ok);
    const entry: Entry = { original, timer: setTimeout(() => restore(button, entry), RESET_MS) };
    entries.set(button, entry);
  };

  const onClick = (event: Event): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLElement>("button[data-copy]");
    if (!button || !root.contains(button)) return;
    void writeClipboard(button.getAttribute("data-copy") ?? "").then((ok) => {
      if (!stopped) show(button, ok);
    });
  };

  root.addEventListener("click", onClick);
  return () => {
    stopped = true;
    root.removeEventListener("click", onClick);
    for (const [button, entry] of Array.from(entries)) restore(button, entry);
  };
}

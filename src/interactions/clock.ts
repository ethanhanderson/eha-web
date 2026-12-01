import type { Cleanup } from "../lib/motion.ts";

const MINUTE_MS = 60_000;

/** Builds the children "8", ":" (own span for CSS), "42 PM" without parsing markup (I8). */
function renderTime(el: HTMLElement, formatter: Intl.DateTimeFormat, now: Date): void {
  const text = formatter.format(now);
  const at = text.indexOf(":");
  const doc = el.ownerDocument;
  const nodes: Node[] = [];
  if (at < 0) {
    nodes.push(doc.createTextNode(text));
  } else {
    const colon = doc.createElement("span");
    colon.className = "clock__colon";
    colon.textContent = ":";
    nodes.push(
      doc.createTextNode(text.slice(0, at)),
      colon,
      doc.createTextNode(text.slice(at + 1)),
    );
  }
  el.replaceChildren(...nodes);
  el.setAttribute("datetime", now.toISOString());
}

/** Live local time in `timeZone` for every `[data-clock]` in root, updated each minute boundary. */
export function initClock(root: HTMLElement, timeZone: string): Cleanup {
  const clocks = Array.from(root.querySelectorAll<HTMLElement>("[data-clock]"));
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  if (clocks.length === 0) return () => {};

  const formatter = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  });

  const tick = (): void => {
    if (stopped) return;
    const now = new Date();
    for (const el of clocks) renderTime(el, formatter, now);
    timer = setTimeout(tick, MINUTE_MS - (now.getTime() % MINUTE_MS) + 50);
  };
  tick();

  return () => {
    stopped = true;
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  };
}

import type { Cleanup } from "../lib/motion.ts";

const MINUTE_MS = 60_000;

/** Builds the children "8", ":" (its own span), "42 PM MST" without parsing markup (I8). */
function renderTime(el: HTMLElement, formatter: Intl.DateTimeFormat, now: Date): void {
  const text = formatter.format(now);
  const at = text.indexOf(":");
  const doc = el.ownerDocument;
  const nodes: Node[] = [];
  if (at < 0) {
    nodes.push(doc.createTextNode(text));
  } else {
    const colon = doc.createElement("span");
    colon.setAttribute("data-clock-colon", "");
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

/** Night runs from 6 PM to 6 AM local time. */
const isNight = (hour: number): boolean => hour < 6 || hour >= 18;

/**
 * Live local time in `timeZone` ("12:44 PM MST") for every `[data-clock]` in root, updated each minute boundary;
 * every `[data-daypart]` gets `data-night` from 6 PM to 6 AM there.
 */
export function initClock(root: HTMLElement, timeZone: string): Cleanup {
  const clocks = Array.from(root.querySelectorAll<HTMLElement>("[data-clock]"));
  const dayparts = Array.from(root.querySelectorAll<HTMLElement>("[data-daypart]"));
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  if (clocks.length === 0) return () => {};

  const formatter = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
    timeZone,
  });
  const hourOf = new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone });

  const tick = (): void => {
    if (stopped) return;
    const now = new Date();
    for (const el of clocks) renderTime(el, formatter, now);
    const night = isNight(Number(hourOf.format(now)));
    for (const el of dayparts) el.toggleAttribute("data-night", night);
    timer = setTimeout(tick, MINUTE_MS - (now.getTime() % MINUTE_MS) + 50);
  };
  tick();

  return () => {
    stopped = true;
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  };
}

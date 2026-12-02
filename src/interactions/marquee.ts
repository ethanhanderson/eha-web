import { animate } from "motion";
import { onMotionChange, prefersReducedMotion } from "../lib/motion.ts";
import type { Cleanup } from "../lib/motion.ts";

/** Pixels per second; slow enough to read each item as it passes. */
const SPEED = 28;

type Controls = ReturnType<typeof animate>;

interface Lane {
  rail: HTMLElement;
  tile: HTMLElement;
  toggle: HTMLButtonElement | null;
  controls: Controls | null;
  hover: boolean;
  focus: boolean;
  visible: boolean;
  paused: boolean;
}

function shouldPlay(lane: Lane): boolean {
  return lane.visible && !lane.hover && !lane.focus && !lane.paused;
}

function sync(lane: Lane): void {
  if (!lane.controls) return;
  if (shouldPlay(lane)) lane.controls.play();
  else lane.controls.pause();
}

function syncToggle(lane: Lane): void {
  const t = lane.toggle;
  if (!t) return;
  t.setAttribute("aria-pressed", String(lane.paused));
  const label = t.querySelector<HTMLElement>("[data-toggle-label]");
  if (label) label.textContent = (lane.paused ? t.dataset.playLabel : t.dataset.pauseLabel) ?? "";
}

/** One track is half the rail (the rail holds the list twice), so moving by -50% loops seamlessly. */
function start(lane: Lane): void {
  const width = lane.rail.scrollWidth / 2;
  const right = lane.rail.closest<HTMLElement>("[data-marquee]")?.dataset.direction === "right";
  const keyframes = right ? ["-50%", "0%"] : ["0%", "-50%"];
  lane.controls = animate(
    lane.rail,
    { x: keyframes },
    { duration: width / SPEED, ease: "linear", repeat: Infinity },
  );
  sync(lane);
}

function bind(lane: Lane, io: IntersectionObserver | null): Cleanup {
  const set = (key: "hover" | "focus", value: boolean) => () => {
    lane[key] = value;
    sync(lane);
  };
  const handlers: [EventTarget, string, () => void][] = [
    [lane.tile, "pointerenter", set("hover", true)],
    [lane.tile, "pointerleave", set("hover", false)],
    [lane.tile, "focusin", set("focus", true)],
    [lane.tile, "focusout", set("focus", false)],
  ];
  const onToggle = (): void => {
    lane.paused = !lane.paused;
    syncToggle(lane);
    sync(lane);
  };
  if (lane.toggle) handlers.push([lane.toggle, "click", onToggle]);
  for (const [t, type, fn] of handlers) t.addEventListener(type, fn);
  io?.observe(lane.tile);
  return () => {
    for (const [t, type, fn] of handlers) t.removeEventListener(type, fn);
    io?.unobserve(lane.tile);
  };
}

function stopAll(lanes: Lane[]): void {
  for (const lane of lanes) {
    lane.controls?.stop();
    lane.controls = null;
    lane.rail.style.transform = "";
  }
}

/**
 * Auto-scrolling carousels for `[data-marquee]` tracks, animated with Motion.
 * Ensures: pauses while hovered, focused within, or offscreen (IntersectionObserver); a `button[data-marquee-toggle]`
 * in the same tile pauses and resumes it (WCAG 2.2.2) and reflects `aria-pressed`; under reduced motion the track
 * does not move and becomes horizontally scrollable instead (I3).
 */
export function initMarquee(root: HTMLElement): Cleanup {
  const lanes: Lane[] = [...root.querySelectorAll<HTMLElement>("[data-marquee]")].flatMap((m) => {
    const rail = m.querySelector<HTMLElement>(".marquee__rail");
    const tile = m.closest<HTMLElement>(".bento__tile") ?? m;
    if (!rail) return [];
    const toggle = tile.querySelector<HTMLButtonElement>("button[data-marquee-toggle]");
    return [
      {
        rail,
        tile,
        toggle,
        controls: null,
        hover: false,
        focus: false,
        visible: true,
        paused: false,
      },
    ];
  });
  const io =
    typeof IntersectionObserver === "function"
      ? new IntersectionObserver((entries) => {
          for (const e of entries) {
            const lane = lanes.find((l) => l.tile === e.target);
            if (lane) {
              lane.visible = e.isIntersecting;
              sync(lane);
            }
          }
        })
      : null;
  const unbind = lanes.map((lane) => bind(lane, io));
  const apply = (reduced: boolean): void => {
    root.toggleAttribute("data-marquee-static", reduced);
    if (reduced) stopAll(lanes);
    else for (const lane of lanes) if (!lane.controls) start(lane);
  };
  apply(prefersReducedMotion());
  const offMotion = onMotionChange(apply);
  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    offMotion();
    for (const off of unbind) off();
    io?.disconnect();
    stopAll(lanes);
  };
}

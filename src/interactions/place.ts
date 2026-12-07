import { animate } from "motion";
import type { Cleanup } from "../lib/motion.ts";
import { onMotionChange, prefersReducedMotion } from "../lib/motion.ts";
import { setText, swapText } from "./text.ts";
import { popTo, rest, sinceLastPop, type Swappable } from "./pop.ts";

/** How long the chip shows the location, from load and after each time spell (Ethan, 2026-12-03). */
const PLACE_MS = 14_000;
/** How long the chip shows the local time before it turns back to the location. */
const TIME_MS = 120_000;
/** A turn that would start this close to a statement badge's pop waits this long, so the two never start together. */
const POP_GAP_MS = 150;
const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

type Tone = "place" | "time";

interface Parts {
  chip: HTMLElement;
  text: HTMLElement;
  clock: HTMLElement;
  slot: Swappable;
  location: string;
}

/** React passes the chip's own element as the root, so the root may itself be the place element. */
function findPlace(root: HTMLElement): Element | null {
  return root.matches("[data-place]") ? root : root.querySelector("[data-place]");
}

/** Ensures: the chip's parts, or null when the markup is not there (then nothing runs). */
function findParts(root: HTMLElement): Parts | null {
  const place = findPlace(root);
  const chip = place?.querySelector<HTMLElement>("[data-chip]");
  const text = chip?.querySelector<HTMLElement>("[data-chip-text]");
  const clock = place?.querySelector<HTMLElement>(".sr-only [data-clock]");
  const icons = chip ? [...chip.querySelectorAll<HTMLElement>("[data-chip-icon]")] : [];
  if (!chip || !text || !clock || icons.length < 3) return null;
  return {
    chip,
    text,
    clock,
    slot: { faces: icons, index: 0 },
    location: chip.dataset.location ?? "",
  };
}

/**
 * Runs `onTurn` when the current spell ends (`holdFor()` gives the spell length for the chip's current tone), while
 * motion is allowed and `el` is on screen. A pause (tab hidden, chip off screen) keeps the time left, so the cycle
 * resumes where it stopped. `onRest` runs when reduced motion is on; the cycle then starts over on the location.
 * Ensures: the cleanup stops the timer and the observers.
 */
function schedule(
  el: Element,
  holdFor: () => number,
  onTurn: () => void,
  onRest: () => void,
): Cleanup {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let remaining = holdFor();
  let deadline = 0;
  let visible = true;
  const allowed = (): boolean => !prefersReducedMotion() && !document.hidden && visible;
  const fire = (): void => {
    timer = undefined;
    const since = sinceLastPop();
    if (since >= 0 && since < POP_GAP_MS) {
      remaining = POP_GAP_MS;
      start();
      return;
    }
    onTurn();
    remaining = holdFor();
    start();
  };
  const start = (): void => {
    if (timer || !allowed()) return;
    deadline = performance.now() + remaining;
    timer = setTimeout(fire, remaining);
  };
  const stop = (): void => {
    if (!timer) return;
    clearTimeout(timer);
    timer = undefined;
    remaining = Math.max(0, deadline - performance.now());
  };
  const update = (): void => {
    if (prefersReducedMotion()) {
      stop();
      onRest();
      remaining = holdFor();
      return;
    }
    if (allowed()) start();
    else stop();
  };
  update();
  const stopMotion = onMotionChange(update);
  document.addEventListener("visibilitychange", update);
  const observer =
    typeof IntersectionObserver === "function"
      ? new IntersectionObserver(([entry]) => {
          visible = entry?.isIntersecting ?? true;
          update();
        })
      : null;
  observer?.observe(el);
  return () => {
    stopMotion();
    document.removeEventListener("visibilitychange", update);
    observer?.disconnect();
    clearTimeout(timer);
  };
}

/**
 * The hero's place chip shows the location for PLACE_MS, then the local time for TIME_MS, and repeats: the fill crossfades (CSS, on `data-tone`),
 * the icon pops (the statement badges' pop), the text fades and scales out and in as a whole, and the width eases to the new text.
 * Requires: one `[data-chip]` in `[data-place]` from `renderHero`, with `data-location`, three `[data-chip-icon]`
 * (place, day, night), `[data-chip-text]`, and a `[data-clock]` in the fixed screen-reader line (the time source).
 * Ensures: nothing runs under reduced motion (I3; the chip rests on the location), while the chip is off screen,
 * or while the tab is hidden. While the time shows, a new minute swaps its text the same way. The cleanup
 * stops the timers and the observers.
 */
export function initPlace(root: HTMLElement): Cleanup {
  const parts = findParts(root);
  if (!parts) return () => {};
  const { chip, text, clock, slot, location } = parts;
  const timeText = (): string => (clock.textContent ?? "").trim();
  let tone: Tone = "place";
  let busy = false;
  let settled: Promise<void> = Promise.resolve();

  /**
   * Changes the text as a whole; the width eases from the old text to the new one over exactly the new text's
   * fade-in, starting on the frame it starts to appear. The width is pinned first, so no frame shows the new width
   * early.
   */
  const retext = async (next: string): Promise<void> => {
    const from = chip.getBoundingClientRect().width;
    chip.style.width = `${from}px`;
    await swapText(text, next, (seconds) => {
      chip.style.removeProperty("width");
      const to = chip.getBoundingClientRect().width;
      chip.style.width = `${from}px`;
      void animate(
        chip,
        { width: [`${from}px`, `${to}px`] },
        { duration: seconds, ease: EASE_OUT },
      ).then(() => chip.style.removeProperty("width"));
    });
  };

  /** Turns the chip to `next`: the fill crossfades, the icon pops, and the text and width change together. */
  const turn = async (next: Tone): Promise<void> => {
    tone = next; // set first, so the schedule times the right spell even if a minute tick is still running
    if (busy) await settled;
    busy = true;
    chip.dataset.tone = next;
    popTo(slot, next === "place" ? 0 : chip.hasAttribute("data-night") ? 2 : 1);
    settled = retext(next === "place" ? location : timeText());
    await settled;
    busy = false;
  };

  /** A new minute while the time shows: only the text (and its width) changes. */
  const tickText = async (): Promise<void> => {
    if (tone !== "time" || busy || prefersReducedMotion()) return;
    busy = true;
    settled = retext(timeText());
    await settled;
    busy = false;
  };

  const toPlaceAtOnce = (): void => {
    tone = "place";
    chip.dataset.tone = "place";
    chip.style.removeProperty("width");
    rest(slot);
    setText(text, location);
  };

  const tick = new MutationObserver(() => void tickText());
  tick.observe(clock, { childList: true, subtree: true, characterData: true });

  const stopSchedule = schedule(
    chip,
    () => (tone === "place" ? PLACE_MS : TIME_MS),
    () => void turn(tone === "place" ? "time" : "place"),
    toPlaceAtOnce,
  );
  return () => {
    tick.disconnect();
    stopSchedule();
  };
}

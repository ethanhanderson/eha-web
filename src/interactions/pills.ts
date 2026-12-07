import type { Cleanup } from "../lib/motion.ts";
import { onMotionChange, prefersReducedMotion } from "../lib/motion.ts";
import { rest, swap, swappable, TURN_MS, type Swappable } from "./pop.ts";

/**
 * Statement badges swap in turn, one badge at a time, in reading order: the pill pops to its next color and icon.
 * Requires: `[data-swap-badge]` badges from `statementCard`, each with one `[data-face]` per option.
 * Ensures: nothing runs under reduced motion (the device setting decides; I3), while the statement is off screen,
 * or while the tab is hidden; under reduced motion each badge shows its first face. The cleanup stops
 * the timer.
 */
export function initPills(root: HTMLElement): Cleanup {
  const badges: Swappable[] = [...root.querySelectorAll("[data-swap-badge]")]
    .map(swappable)
    .filter((b) => b.faces.length > 1);
  if (badges.length === 0) return () => {};
  let timer: ReturnType<typeof setInterval> | undefined;
  let turn = 0;
  let visible = true;
  const allowed = (): boolean => !prefersReducedMotion() && !document.hidden && visible;
  const stop = (): void => {
    clearInterval(timer);
    timer = undefined;
  };
  const start = (): void => {
    if (timer || !allowed()) return;
    timer = setInterval(() => {
      const badge = badges[turn % badges.length];
      turn += 1;
      if (badge) swap(badge);
    }, TURN_MS);
  };
  const update = (): void => {
    if (allowed()) start();
    else stop();
    if (prefersReducedMotion()) badges.forEach(rest);
  };
  start();
  const stopMotion = onMotionChange(update);
  document.addEventListener("visibilitychange", update);
  // React passes the statement element itself as the root, so the root may be the statement.
  const statement = root.matches("[data-statement]")
    ? root
    : root.querySelector("[data-statement]");
  const observer =
    statement && typeof IntersectionObserver === "function"
      ? new IntersectionObserver(([entry]) => {
          visible = entry?.isIntersecting ?? true;
          update();
        })
      : null;
  if (statement) observer?.observe(statement);
  return () => {
    stopMotion();
    document.removeEventListener("visibilitychange", update);
    observer?.disconnect();
    stop();
  };
}

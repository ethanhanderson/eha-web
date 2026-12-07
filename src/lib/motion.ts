// One source of truth for motion preferences (I3). Every JS-driven animation reads
// `prefersReducedMotion()` or subscribes with `onMotionChange` before it runs.

const QUERY = "(prefers-reduced-motion: reduce)";

function media(): MediaQueryList | null {
  return typeof matchMedia === "function" ? matchMedia(QUERY) : null;
}

/** Ensures: returns the live value of `(prefers-reduced-motion: reduce)`; false when matchMedia is missing. */
export function prefersReducedMotion(): boolean {
  return media()?.matches ?? false;
}

/**
 * Calls `cb` with the new value when the reduced-motion preference changes.
 * Ensures: returns a function that removes the listener.
 */
export function onMotionChange(cb: (reduced: boolean) => void): () => void {
  const mq = media();
  if (!mq) return () => {};
  const listener = (event: MediaQueryListEvent): void => cb(event.matches);
  mq.addEventListener("change", listener);
  return () => mq.removeEventListener("change", listener);
}

/** Cleanup function returned by every `init*` interaction. */
export type Cleanup = () => void;

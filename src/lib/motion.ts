// One source of truth for motion preferences (I3). Every JS-driven animation reads
// `prefersReducedMotion()` or subscribes with `onMotionChange` before it runs.

/** Ensures: returns the live value of `(prefers-reduced-motion: reduce)`. */
export function prefersReducedMotion(): boolean {
  throw new Error("not implemented");
}

/**
 * Calls `cb` with the new value when the reduced-motion preference changes.
 * Ensures: returns a function that removes the listener.
 */
export function onMotionChange(cb: (reduced: boolean) => void): () => void {
  throw new Error("not implemented");
}

/** Cleanup function returned by every `init*` interaction. */
export type Cleanup = () => void;

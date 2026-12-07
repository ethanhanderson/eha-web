import { useEffect, type RefObject } from "react";
import type { Cleanup } from "../lib/motion.ts";

/**
 * Runs a DOM interaction (an `init*` function from src/interactions/) on the element behind `ref` after mount, and
 * its cleanup on unmount. The element's markup must already carry the data hooks the interaction requires.
 * Requires: `ref.current` is set by the time effects run. Ensures: `init` runs once per mount (twice in StrictMode,
 * with the cleanup between), never on a missing element.
 */
export function useInteraction(
  ref: RefObject<HTMLElement | null>,
  init: (root: HTMLElement) => Cleanup,
): void {
  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    return init(root);
  }, [ref, init]);
}

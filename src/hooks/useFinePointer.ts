import { useSyncExternalStore } from "react";

const FINE = "(hover: hover) and (pointer: fine)";

function subscribe(onChange: () => void): () => void {
  const query = matchMedia(FINE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** True when the primary input can hover and point precisely (a mouse or a trackpad); false on touch screens. */
export function useFinePointer(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => matchMedia(FINE).matches,
    () => false,
  );
}

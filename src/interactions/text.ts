import { animate } from "motion";

// Whole-text swap in place: the old text scales a little and fades out, then the new text scales back from the
// same small scale and fades in. No sliding and no blur. The element must be inline-block or block, so it can scale.

const SCALE_FROM = 0.92;
const DURATION_OUT = 0.16;
const DURATION_IN = 0.3;
const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

/**
 * Swaps `el`'s text to `text` as a whole. `onSwap(seconds)` runs once the new text is in the DOM (still
 * invisible), with how long its fade-in lasts, so the caller can ease the container to its new width over exactly
 * that time.
 * Ensures: `el`'s text content is `text` and its inline opacity and transform are cleared when the promise settles.
 */
export async function swapText(
  el: HTMLElement,
  text: string,
  onSwap?: (seconds: number) => void,
): Promise<void> {
  await animate(
    el,
    { opacity: [1, 0], scale: [1, SCALE_FROM] },
    { duration: DURATION_OUT, ease: "easeIn" },
  );
  setText(el, text);
  el.style.opacity = "0";
  onSwap?.(DURATION_IN);
  await animate(
    el,
    { opacity: [0, 1], scale: [SCALE_FROM, 1] },
    { duration: DURATION_IN, ease: EASE_OUT },
  );
  el.style.removeProperty("opacity");
  el.style.removeProperty("transform");
}

/** Sets `el`'s text at once, with no motion (for reduced motion). */
export function setText(el: HTMLElement, text: string): void {
  el.replaceChildren(el.ownerDocument.createTextNode(text));
}

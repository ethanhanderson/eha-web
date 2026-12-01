/**
 * Locks page scroll while a modal is open, without a layout shift.
 * Ensures: sets `overflow: hidden` on <html> and pads <html> and the sticky header by the scrollbar width;
 * nested locks are counted; the returned unlock is idempotent (a second call does nothing) and restores the
 * previous styles only when the count reaches 0 (I5). Does not change the scroll position.
 */
export function lockScroll(): () => void {
  throw new Error("not implemented");
}

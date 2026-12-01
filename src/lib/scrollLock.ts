/**
 * Locks page scroll while a modal is open, without a layout shift.
 * Ensures: sets `overflow: hidden` on <html> and pads by the scrollbar width;
 * nested calls are counted; the returned unlock restores the previous state only when the count reaches 0 (I5).
 */
export function lockScroll(): () => void {
  throw new Error("not implemented");
}

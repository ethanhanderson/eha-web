let count = 0;
let saved: { overflow: string; padding: string; headerPadding: string } | null = null;

/**
 * Locks page scroll while a modal is open, without a layout shift.
 * Ensures: sets `overflow: hidden` on <html> and pads <html> and the sticky header by the scrollbar width;
 * nested locks are counted; the returned unlock is idempotent (a second call does nothing) and restores the
 * previous styles only when the count reaches 0 (I5). Does not change the scroll position.
 */
export function lockScroll(): () => void {
  const root = document.documentElement;
  const header = document.querySelector<HTMLElement>("[data-sticky-header]");
  if (count === 0) {
    const gap = window.innerWidth - root.clientWidth;
    saved = {
      overflow: root.style.overflow,
      padding: root.style.paddingRight,
      headerPadding: header?.style.paddingRight ?? "",
    };
    root.style.overflow = "hidden";
    if (gap > 0) {
      root.style.paddingRight = `${gap}px`;
      if (header) header.style.paddingRight = `${gap}px`;
    }
  }
  count += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    count -= 1;
    if (count > 0 || !saved) return;
    root.style.overflow = saved.overflow;
    root.style.paddingRight = saved.padding;
    if (header) header.style.paddingRight = saved.headerPadding;
    saved = null;
  };
}

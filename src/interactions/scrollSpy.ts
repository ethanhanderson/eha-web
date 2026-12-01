import type { Cleanup } from "../lib/motion.ts";

type Spy = { link: HTMLAnchorElement; section: HTMLElement };

/** Returns the link whose section shows the most pixels; ties go to the earlier link. */
function pickCurrent(spies: Spy[], visible: Map<HTMLElement, number>): HTMLAnchorElement | null {
  if (window.scrollY <= 0) return null;
  let best: HTMLAnchorElement | null = null;
  let bestPx = 0;
  for (const { link, section } of spies) {
    const px = visible.get(section) ?? 0;
    if (px > bestPx) {
      best = link;
      bestPx = px;
    }
  }
  return best;
}

function placeIndicator(nav: HTMLElement, indicator: HTMLElement, link: HTMLElement | null): void {
  if (!link) {
    indicator.removeAttribute("data-visible");
    return;
  }
  const navBox = nav.getBoundingClientRect();
  const box = link.getBoundingClientRect();
  indicator.style.setProperty("--x", `${box.left - navBox.left}px`);
  indicator.style.setProperty("--w", `${box.width}px`);
  indicator.setAttribute("data-visible", "");
}

function collectSpies(nav: HTMLElement): Spy[] {
  const spies: Spy[] = [];
  for (const link of nav.querySelectorAll<HTMLAnchorElement>("a[data-spy][href^='#']")) {
    const section = nav.ownerDocument.getElementById((link.getAttribute("href") ?? "").slice(1));
    if (section) spies.push({ link, section });
  }
  return spies;
}

function observeSections(
  spies: Spy[],
  visible: Map<HTMLElement, number>,
  update: () => void,
): IntersectionObserver | null {
  if (typeof IntersectionObserver !== "function") return null;
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.target instanceof HTMLElement) {
          visible.set(e.target, e.isIntersecting ? e.intersectionRect.height : 0);
        }
      }
      update();
    },
    { threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
  );
  for (const { section } of spies) io.observe(section);
  return io;
}

/** Sets `aria-current="true"` on the nav link of the section most in view, and moves the nav indicator. */
export function initScrollSpy(root: HTMLElement): Cleanup {
  const nav = root.querySelector<HTMLElement>("[data-spy-nav]");
  const indicator = nav?.querySelector<HTMLElement>("[data-spy-indicator]") ?? null;
  if (!nav || !indicator) return () => {};

  const spies = collectSpies(nav);
  const visible = new Map<HTMLElement, number>();
  let current: HTMLAnchorElement | null = null;
  let stopped = false;

  const update = (): void => {
    const next = pickCurrent(spies, visible);
    if (next !== current) {
      current?.removeAttribute("aria-current");
      next?.setAttribute("aria-current", "true");
      current = next;
    }
    placeIndicator(nav, indicator, current);
  };

  // Leading-edge throttle: update at once, then at most once more per frame.
  let frame = 0;
  const onScroll = (): void => {
    if (frame) return;
    update();
    if (typeof requestAnimationFrame !== "function") return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      update();
    });
  };

  const io = observeSections(spies, visible, update);
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(update) : null;
  ro?.observe(nav);
  window.addEventListener("scroll", onScroll, { passive: true });

  return () => {
    if (stopped) return;
    stopped = true;
    io?.disconnect();
    ro?.disconnect();
    window.removeEventListener("scroll", onScroll);
    if (frame) cancelAnimationFrame(frame);
    current?.removeAttribute("aria-current");
    indicator.removeAttribute("data-visible");
  };
}

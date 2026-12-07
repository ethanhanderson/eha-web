import { animate, type AnimationPlaybackControls } from "motion";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { CarouselApi } from "../components/ui/carousel.tsx";

/** How long each photo shows before the carousel moves on. */
export const PHOTO_MS = 5000;

/** The reasons the timer can be held. The timer runs only when none of them is true. */
export interface AutoplayHolds {
  /** The visitor pressed pause, or prefers reduced motion and has not pressed play. */
  user: boolean;
  /** The card is out of the viewport. */
  offscreen: boolean;
  /** The tab is hidden. */
  hidden: boolean;
  /** A mouse is over the photo. */
  hover: boolean;
  /** Keyboard focus is on the photo or the dots (WCAG 2.2.2). */
  focus: boolean;
}

/** True when no hold applies. */
export function autoplayRuns(holds: AutoplayHolds): boolean {
  return !Object.values(holds).some(Boolean);
}

export interface PhotoAutoplay {
  /** The index of the current photo. */
  selected: number;
  /** The visitor's own pause; true at the start under reduced motion. */
  paused: boolean;
  togglePaused: () => void;
  /** Moves to a photo; the timer starts again from zero. */
  pick: (index: number) => void;
  setHover: (on: boolean) => void;
  setFocus: (on: boolean) => void;
  /** Gets the current photo's progress fill; the timer writes its scale every frame, with no React render. */
  fillRef: RefObject<HTMLElement | null>;
}

const REDUCE = "(prefers-reduced-motion: reduce)";

/** Holds the timer while `root` is out of the viewport or the tab is hidden. */
function usePageHolds(root: RefObject<HTMLElement | null>): {
  offscreen: boolean;
  hidden: boolean;
} {
  const [offscreen, setOffscreen] = useState(true);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setOffscreen(!e?.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [root]);
  useEffect(() => {
    const sync = () => setHidden(document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);
  return { offscreen, hidden };
}

/** Follows the carousel's selected slide. */
function useSelected(api: CarouselApi): number {
  const [selected, setSelected] = useState(0);
  useEffect(() => {
    if (!api) return;
    const sync = () => setSelected(api.selectedScrollSnap());
    sync();
    api.on("select", sync).on("reInit", sync);
    return () => {
      api.off("select", sync).off("reInit", sync);
    };
  }, [api]);
  return selected;
}

/**
 * Moves the carousel to the next photo every PHOTO_MS, and fills the current dot as the time passes.
 * Requires: the carousel loops, so scrollNext from the last photo goes to the first.
 * Ensures: each new photo (from the timer, a dot, a key or a drag) starts its timer from zero;
 * a hold pauses the fill where it is, and the fill goes on from there when no hold applies.
 */
export function usePhotoAutoplay(
  api: CarouselApi,
  root: RefObject<HTMLElement | null>,
): PhotoAutoplay {
  const selected = useSelected(api);
  const { offscreen, hidden } = usePageHolds(root);
  const [paused, setPaused] = useState(() => matchMedia(REDUCE).matches);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  // A pick of the photo already shown changes no slide, so this count starts its timer again.
  const [round, setRound] = useState(0);
  const runs = autoplayRuns({ user: paused, offscreen, hidden, hover, focus });
  const runsRef = useRef(runs);
  runsRef.current = runs;
  const fillRef = useRef<HTMLElement | null>(null);
  const timer = useRef<AnimationPlaybackControls | null>(null);

  useEffect(() => {
    if (!api) return;
    const fill = (v: number) => fillRef.current?.style.setProperty("transform", `scaleX(${v})`);
    fill(0);
    const t = animate(0, 1, {
      duration: PHOTO_MS / 1000,
      ease: "linear",
      onUpdate: fill,
      onComplete: () => api.scrollNext(),
    });
    if (!runsRef.current) t.pause();
    timer.current = t;
    return () => t.stop();
  }, [api, selected, round]);

  useEffect(() => {
    if (runs) timer.current?.play();
    else timer.current?.pause();
  }, [runs]);

  const pick = useCallback(
    (index: number) => {
      api?.scrollTo(index);
      setRound((r) => r + 1);
    },
    [api],
  );
  const togglePaused = useCallback(() => setPaused((p) => !p), []);
  return { selected, paused, togglePaused, pick, setHover, setFocus, fillRef };
}

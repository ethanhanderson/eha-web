import { animate, stagger } from "motion";
import type { Cleanup } from "../lib/motion.ts";
import { prefersReducedMotion } from "../lib/motion.ts";
import { controlScene, type SceneWeather } from "../lib/sceneEvents.ts";

const EASE = [0.32, 0.72, 0, 1] as const;
const EXPAND_S = 0.62;
const COLLAPSE_S = 0.48;

interface Parts {
  section: HTMLElement;
  card: HTMLElement;
  expand: HTMLButtonElement;
  collapse: HTMLButtonElement;
  panel: HTMLElement;
  options: HTMLButtonElement[];
}

function findParts(root: HTMLElement): Parts | null {
  const card = root.querySelector<HTMLElement>("[data-scene]");
  const section = card?.closest<HTMLElement>(".hero");
  const expand = card?.querySelector<HTMLButtonElement>("[data-scene-expand]");
  const collapse = card?.querySelector<HTMLButtonElement>("[data-scene-collapse]");
  const panel = card?.querySelector<HTMLElement>("[data-scene-panel]");
  if (!card || !section || !expand || !collapse || !panel) return null;
  const options = [...panel.querySelectorAll<HTMLButtonElement>("[data-scene-option]")];
  return { section, card, expand, collapse, panel, options };
}

/**
 * The transform and clip that make the card, laid out at `to`, look exactly like it did at `from`: a uniform scale
 * (so the scene is never stretched) that covers `from`, centered on it, then clipped back to `from`'s shape.
 */
function flip(from: DOMRect, to: DOMRect, radiusFrom: number): { transform: string; clip: string } {
  const s = Math.max(from.width / to.width, from.height / to.height);
  const tx = from.left + from.width / 2 - (to.left + (to.width * s) / 2);
  const ty = from.top + from.height / 2 - (to.top + (to.height * s) / 2);
  const ix = Math.max(0, (to.width - from.width / s) / 2);
  const iy = Math.max(0, (to.height - from.height / s) / 2);
  return {
    transform: `translate(${tx}px, ${ty}px) scale(${s})`,
    clip: `inset(${iy}px ${ix}px round ${radiusFrom / s}px)`,
  };
}

function radiusOf(el: HTMLElement): number {
  return Number.parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
}

/** Everything on the page except the hero section, made inert while the card is expanded (it acts as a dialog). */
function pageSiblings(section: HTMLElement): HTMLElement[] {
  const out: HTMLElement[] = [];
  for (
    let node: HTMLElement | null = section;
    node && node !== document.body;
    node = node.parentElement
  ) {
    for (const sib of node.parentElement?.children ?? []) {
      if (sib !== node && sib instanceof HTMLElement) out.push(sib);
    }
  }
  return out;
}

/**
 * Scene explorer. The maximize button expands the hero card with Motion into a card that fills most of the viewport
 * (a FLIP: the card jumps to its expanded layout, then a uniform scale and a clip carry it from its old box, so the
 * scene is never stretched). The name and bio slip away toward the bottom-left corner and the preview panel rises at
 * the bottom. A preview card sends one `scene:control` change; the scene eases every change over the same duration.
 * Collapsing (the minimize button or Escape) releases every override, plays the motion in reverse, and returns focus.
 * Requires: the explorer markup from `renderHero`, inside the `[data-scene]` host.
 * Ensures: at most one pressed card per group; while expanded the rest of the page is inert and does not scroll;
 * a collapsed card leaves no override on the scene; under reduced motion the change is instant (I3).
 */
export function initSceneMenu(root: HTMLElement): Cleanup {
  const p = findParts(root);
  if (!p) return () => {};
  const { section, card, expand, collapse, panel, options } = p;
  let running: { stop(): void }[] = [];
  let inert: HTMLElement[] = [];
  let busy = false;

  const stopAll = (): void => {
    for (const r of running) r.stop();
    running = [];
  };

  const press = (button: HTMLButtonElement | null, group: string): void => {
    for (const o of options) {
      if (o.dataset.sceneOption === group) o.setAttribute("aria-pressed", String(o === button));
    }
  };

  const lockPage = (on: boolean): void => {
    document.documentElement.style.overflow = on ? "hidden" : "";
    if (on) inert = pageSiblings(section);
    for (const el of inert) el.inert = on;
    if (!on) inert = [];
  };

  const overlays = (): HTMLElement[] => [
    ...card.querySelectorAll<HTMLElement>(".hero__top, .hero__expand, .scene-panel__controls"),
  ];

  const animateOpen = (from: DOMRect, radius: number): void => {
    busy = true;
    const start = flip(from, card.getBoundingClientRect(), radius);
    const end = `inset(0px 0px round ${radiusOf(card)}px)`;
    const cards = [...panel.querySelectorAll<HTMLElement>(".scene-card")];
    const move = animate(
      card,
      { transform: [start.transform, "none"], clipPath: [start.clip, end] },
      { duration: EXPAND_S, ease: EASE },
    );
    running = [
      move,
      animate(overlays(), { opacity: [0, 1] }, { duration: 0.3, delay: EXPAND_S * 0.65 }),
      animate(
        cards,
        { opacity: [0, 1], y: [24, 0] },
        {
          type: "spring",
          duration: 0.55,
          bounce: 0.12,
          delay: stagger(0.035, { startDelay: EXPAND_S * 0.45 }),
        },
      ),
    ];
    void move.finished.then(() => {
      busy = false;
      card.style.removeProperty("transform");
      card.style.removeProperty("clip-path");
    });
  };

  const open = (): void => {
    if (card.hasAttribute("data-expanded") || busy) return;
    stopAll();
    const from = card.getBoundingClientRect();
    const radius = radiusOf(card);
    // Keep the page from jumping while the card leaves the flow.
    section.style.height = `${from.height}px`;
    card.setAttribute("data-expanded", "");
    panel.hidden = false;
    expand.setAttribute("aria-expanded", "true");
    lockPage(true);
    const pressed = options.find((o) => o.getAttribute("aria-pressed") === "true");
    (pressed ?? options[0] ?? collapse).focus({ preventScroll: true });
    if (!prefersReducedMotion()) animateOpen(from, radius);
  };

  const finishClose = (): void => {
    card.removeAttribute("data-expanded");
    panel.hidden = true;
    section.style.removeProperty("height");
    for (const el of [card, panel, ...overlays()]) {
      el.style.removeProperty("transform");
      el.style.removeProperty("clip-path");
      el.style.removeProperty("opacity");
    }
    busy = false;
    // The maximize button is hidden while the card is expanded, so focus returns once the card is back at rest.
    expand.focus({ preventScroll: true });
  };

  const animateClose = (): void => {
    busy = true;
    const from = card.getBoundingClientRect();
    const target = section.getBoundingClientRect();
    // The resting card's radius comes from the stylesheet without the expanded state.
    card.removeAttribute("data-expanded");
    const restRadius = radiusOf(card);
    card.setAttribute("data-expanded", "");
    const end = flip(target, from, restRadius);
    const move = animate(
      card,
      {
        transform: ["none", end.transform],
        clipPath: [`inset(0px 0px round ${radiusOf(card)}px)`, end.clip],
      },
      { duration: COLLAPSE_S, ease: EASE },
    );
    running = [animate([...overlays(), panel], { opacity: 0 }, { duration: 0.15 }), move];
    void move.finished.then(finishClose);
  };

  const close = (): void => {
    if (!card.hasAttribute("data-expanded") || busy) return;
    stopAll();
    // Release every override; the scene eases back to its own clock and weather at the usual pace.
    controlScene(card, { timeOfDay: null, weather: null });
    press(null, "time");
    press(null, "weather");
    expand.setAttribute("aria-expanded", "false");
    lockPage(false);
    if (prefersReducedMotion()) finishClose();
    else animateClose();
  };

  const pick = (button: HTMLButtonElement): void => {
    const group = button.dataset.sceneOption;
    const value = button.dataset.value ?? "";
    if (group === "time") controlScene(card, { timeOfDay: Number(value) });
    else if (group === "weather") controlScene(card, { weather: value as SceneWeather });
    else return;
    press(button, group);
  };

  const onClick = (event: Event): void => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (target.closest("[data-scene-expand]")) open();
    else if (target.closest("[data-scene-collapse]")) close();
    else {
      const option = target.closest<HTMLButtonElement>("[data-scene-option]");
      if (option) pick(option);
    }
  };
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === "Escape" && card.hasAttribute("data-expanded")) {
      event.preventDefault();
      close();
    }
  };

  card.addEventListener("click", onClick);
  document.addEventListener("keydown", onKey);
  return () => {
    stopAll();
    card.removeEventListener("click", onClick);
    document.removeEventListener("keydown", onKey);
    if (card.hasAttribute("data-expanded")) {
      controlScene(card, { timeOfDay: null, weather: null });
      lockPage(false);
      finishClose();
    }
  };
}

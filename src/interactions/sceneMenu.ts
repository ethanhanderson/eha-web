import { animate } from "motion";
import type { Cleanup } from "../lib/motion.ts";
import { prefersReducedMotion } from "../lib/motion.ts";
import { controlScene, type SceneWeather } from "../lib/sceneEvents.ts";

const EASE = [0.23, 1, 0.32, 1] as const;
const OPEN_S = 0.42;
const CLOSE_S = 0.28;
const ITEM_STEP_S = 0.025;

/**
 * Scene menu behavior. The open button grows into the bar: the bar starts as a circle at the open button and
 * widens left and right while it slides to the center, and its items fade in outward from the middle. A time or
 * weather option overrides the scene (press it again to release it). Closing, with the close button or Escape,
 * removes every override, folds the bar back into the open button, and returns focus to it. Pause is separate:
 * the scene owns `button[data-scene-toggle]`, and closing does not change it.
 * Requires: the `[data-scene-menu]` markup from `renderHero`, inside the `[data-scene]` host.
 * Ensures: at most one pressed option per group; a closed bar leaves no override on the scene; under reduced
 * motion the bar opens and closes without animation (I3).
 */
export function initSceneMenu(root: HTMLElement): Cleanup {
  const menu = root.querySelector<HTMLElement>("[data-scene-menu]");
  const host = menu?.closest<HTMLElement>("[data-scene]");
  const openButton = menu?.querySelector<HTMLButtonElement>("[data-scene-menu-open]");
  const bar = menu?.querySelector<HTMLElement>("[data-scene-menu-bar]");
  const closeButton = menu?.querySelector<HTMLButtonElement>("[data-scene-menu-close]");
  if (!menu || !host || !openButton || !bar || !closeButton) return () => {};

  const options = [...bar.querySelectorAll<HTMLButtonElement>("[data-scene-option]")];
  const items = [...bar.querySelectorAll<HTMLElement>("[data-scene-item]")].filter(
    (el) => !el.hidden,
  );
  let running: { stop(): void }[] = [];

  const stopAll = (): void => {
    for (const r of running) r.stop();
    running = [];
  };

  /** The bar clipped to a circle the size of the open button, and its x offset from the open button's center. */
  const collapsed = (): { x: number; clip: string } => {
    const b = bar.getBoundingClientRect();
    const o = openButton.getBoundingClientRect();
    const side = Math.max(0, (b.width - o.width) / 2);
    const top = Math.max(0, (b.height - o.height) / 2);
    return {
      x: o.left + o.width / 2 - (b.left + b.width / 2),
      clip: `inset(${top}px ${side}px ${top}px ${side}px round 999px)`,
    };
  };

  /** Items sorted by distance from the close button, so they appear and leave from the middle outward. */
  const outward = (): HTMLElement[] => {
    const c = closeButton.getBoundingClientRect();
    const mid = c.left + c.width / 2;
    const dist = (el: HTMLElement): number => {
      const r = el.getBoundingClientRect();
      return Math.abs(r.left + r.width / 2 - mid);
    };
    return items.filter((el) => el !== closeButton).sort((a, b) => dist(a) - dist(b));
  };

  const press = (button: HTMLButtonElement | null, group: string): void => {
    for (const o of options) {
      if (o.dataset.sceneOption === group) o.setAttribute("aria-pressed", String(o === button));
    }
  };

  const open = (): void => {
    if (!bar.hidden) return;
    stopAll();
    // Clear what the last close left, so the measurements below see the bar at rest.
    bar.style.removeProperty("transform");
    bar.style.removeProperty("clip-path");
    bar.hidden = false;
    menu.dataset.open = "";
    openButton.setAttribute("aria-expanded", "true");
    (options[0] ?? closeButton).focus({ preventScroll: true });
    if (prefersReducedMotion()) return;
    const from = collapsed();
    running.push(
      animate(
        bar,
        { x: [from.x, 0], clipPath: [from.clip, "inset(0px 0px 0px 0px round 999px)"] },
        { duration: OPEN_S, ease: EASE },
      ),
    );
    outward().forEach((el, i) => {
      running.push(
        animate(
          el,
          { opacity: [0, 1], scale: [0.6, 1], filter: ["blur(3px)", "blur(0px)"] },
          { duration: 0.3, ease: EASE, delay: 0.06 + i * ITEM_STEP_S },
        ),
      );
    });
  };

  const finishClose = (hadFocus: boolean): void => {
    bar.hidden = true;
    bar.style.removeProperty("transform");
    bar.style.removeProperty("clip-path");
    for (const el of items) {
      el.style.removeProperty("opacity");
      el.style.removeProperty("transform");
      el.style.removeProperty("filter");
    }
    delete menu.dataset.open;
    if (hadFocus) openButton.focus({ preventScroll: true });
  };

  const close = (): void => {
    if (bar.hidden || menu.dataset.closing !== undefined) return;
    const hadFocus = menu.contains(document.activeElement);
    for (const o of options) o.setAttribute("aria-pressed", "false");
    controlScene(host, { timeOfDay: null, weather: null });
    openButton.setAttribute("aria-expanded", "false");
    stopAll();
    if (prefersReducedMotion()) {
      finishClose(hadFocus);
      return;
    }
    menu.dataset.closing = "";
    const to = collapsed();
    const fade = outward().reverse();
    fade.forEach((el, i) => {
      running.push(
        animate(el, { opacity: 0, scale: 0.7 }, { duration: 0.16, ease: EASE, delay: i * 0.012 }),
      );
    });
    const shrink = animate(
      bar,
      { x: to.x, clipPath: to.clip },
      { duration: CLOSE_S, ease: EASE, delay: 0.06 },
    );
    running.push(shrink);
    void shrink.finished.then(() => {
      delete menu.dataset.closing;
      finishClose(hadFocus);
    });
  };

  const onOption = (event: Event): void => {
    const button = (event.target as Element).closest<HTMLButtonElement>("[data-scene-option]");
    if (!button) return;
    const group = button.dataset.sceneOption;
    const on = button.getAttribute("aria-pressed") !== "true";
    press(on ? button : null, group ?? "");
    if (group === "time") {
      controlScene(host, { timeOfDay: on ? Number(button.dataset.value) : null });
    } else if (group === "weather") {
      controlScene(host, { weather: on ? (button.dataset.value as SceneWeather) : null });
    }
  };

  const onKey = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || bar.hidden) return;
    event.stopPropagation();
    close();
  };

  openButton.addEventListener("click", open);
  closeButton.addEventListener("click", close);
  bar.addEventListener("click", onOption);
  menu.addEventListener("keydown", onKey);
  return () => {
    stopAll();
    openButton.removeEventListener("click", open);
    closeButton.removeEventListener("click", close);
    bar.removeEventListener("click", onOption);
    menu.removeEventListener("keydown", onKey);
  };
}

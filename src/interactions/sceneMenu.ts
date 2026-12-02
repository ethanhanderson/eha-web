import type { Cleanup } from "../lib/motion.ts";
import { controlScene, type SceneWeather } from "../lib/sceneEvents.ts";

/**
 * Scene menu behavior. The open button expands the bar; a time or weather option overrides the scene (press it
 * again to release it); closing the bar, with its close button or Escape, removes every override and returns focus
 * to the open button. Pause is separate: the scene owns `button[data-scene-toggle]`, and closing does not change it.
 * Requires: the `[data-scene-menu]` markup from `renderHero`, inside the `[data-scene]` host.
 * Ensures: at most one pressed option per group; a closed bar leaves no override on the scene.
 */
export function initSceneMenu(root: HTMLElement): Cleanup {
  const menu = root.querySelector<HTMLElement>("[data-scene-menu]");
  const host = menu?.closest<HTMLElement>("[data-scene]");
  const openButton = menu?.querySelector<HTMLButtonElement>("[data-scene-menu-open]");
  const bar = menu?.querySelector<HTMLElement>("[data-scene-menu-bar]");
  const closeButton = menu?.querySelector<HTMLButtonElement>("[data-scene-menu-close]");
  if (!menu || !host || !openButton || !bar || !closeButton) return () => {};

  const options = [...bar.querySelectorAll<HTMLButtonElement>("[data-scene-option]")];

  const press = (button: HTMLButtonElement | null, group: string): void => {
    for (const o of options) {
      if (o.dataset.sceneOption === group) o.setAttribute("aria-pressed", String(o === button));
    }
  };

  const open = (): void => {
    bar.hidden = false;
    menu.dataset.open = "";
    openButton.setAttribute("aria-expanded", "true");
    options[0]?.focus();
  };

  const close = (): void => {
    if (bar.hidden) return;
    const hadFocus = menu.contains(document.activeElement);
    for (const o of options) o.setAttribute("aria-pressed", "false");
    controlScene(host, { timeOfDay: null, weather: null });
    bar.hidden = true;
    delete menu.dataset.open;
    openButton.setAttribute("aria-expanded", "false");
    if (hadFocus) openButton.focus();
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
    openButton.removeEventListener("click", open);
    closeButton.removeEventListener("click", close);
    bar.removeEventListener("click", onOption);
    menu.removeEventListener("keydown", onKey);
  };
}

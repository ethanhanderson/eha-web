import "./styles/index.css";
import { ui } from "./content/ui.ts";
import { renderHero } from "./sections/hero.ts";
import { mountAmbient } from "./components/ambient.ts";
import { initEnter } from "./interactions/enter.ts";
import { initSceneMenu } from "./interactions/sceneMenu.ts";

// Composition root: one page, the desert scene card centered in the viewport with its glow behind it. No copy
// lives here (I1).
const app = document.querySelector<HTMLElement>("#app");
if (!app) throw new Error("#app missing from index.html");

const main = document.createElement("main");
main.id = "main";
main.append(renderHero(ui));
const footer = document.createElement("footer");
footer.className = "colophon";
const credit = document.createElement("small");
credit.className = "colophon__credit";
credit.textContent = ui.terrainCredit;
footer.append(credit);
app.append(main, footer);

// Each behavior is isolated: one failure must not stop the others.
const run = (name: string, fn: () => unknown): void => {
  try {
    fn();
  } catch (error) {
    console.error(`[init] ${name} failed`, error);
  }
};

run("enter", () => initEnter(app));
run("scene menu", () => initSceneMenu(app));
// three.js loads in its own chunk so the card paints first.
run("scene", () => {
  const host = app.querySelector<HTMLElement>("[data-scene]");
  if (!host) return;
  const hero = host.closest<HTMLElement>(".hero");
  if (hero) mountAmbient(hero, host);
  void import("./scene/desert.ts")
    .then(({ mountDesert }) => mountDesert(host))
    .catch((error: unknown) => {
      host.dataset.scene = "static";
      console.error("[init] scene failed", error);
    });
});
document.documentElement.classList.remove("no-js");

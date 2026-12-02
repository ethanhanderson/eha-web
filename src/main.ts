import "./styles/index.css";
import { profile } from "./content/profile.ts";
import { caseStudies } from "./content/caseStudies.ts";
import { interests, photoSet } from "./content/interests.ts";
import { ui } from "./content/ui.ts";
import { renderHero } from "./sections/hero.ts";
import { renderNetwork } from "./sections/network.ts";
import { renderWork } from "./sections/work.ts";
import { renderSkills } from "./sections/skills.ts";
import { CaseDialog } from "./components/caseDialog.ts";
import { mountAmbient } from "./components/ambient.ts";
import { initClock } from "./interactions/clock.ts";
import { initCopy } from "./interactions/copyEmail.ts";
import { initEnter } from "./interactions/enter.ts";
import { initPhotos } from "./interactions/photos.ts";
import { initGalleries } from "./interactions/gallery.ts";
import { initSceneMenu } from "./interactions/sceneMenu.ts";

// Composition root: builds the page from content, then wires behavior. No copy lives here (I1).
const app = document.querySelector<HTMLElement>("#app");
if (!app) throw new Error("#app missing from index.html");

const main = document.createElement("main");
main.id = "main";
main.append(
  renderHero(profile, ui),
  renderNetwork(profile, ui),
  renderWork(caseStudies, ui),
  renderSkills(interests, photoSet, ui),
);
const footer = document.createElement("footer");
footer.className = "colophon";
const credit = document.createElement("small");
credit.className = "colophon__credit";
credit.textContent = ui.terrainCredit;
footer.append(ui.colophon, credit);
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
run("dialog", () => new CaseDialog(app, caseStudies, ui).bind(app));
run("clock", () => initClock(app, profile.timeZone));
run("copy", () => initCopy(app));
run("photos", () => initPhotos(app));
run("galleries", () => initGalleries(app));
run("scene menu", () => initSceneMenu(app));
// three.js loads in its own chunk so the text and layout paint first.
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

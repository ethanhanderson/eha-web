import "./styles/index.css";
import { profile } from "./content/profile.ts";
import { caseStudies } from "./content/caseStudies.ts";
import { ui } from "./content/ui.ts";
import { renderHeader } from "./sections/header.ts";
import { renderIntro } from "./sections/intro.ts";
import { renderWork } from "./sections/work.ts";
import { renderProcess } from "./sections/process.ts";
import { renderAbout } from "./sections/about.ts";
import { renderContact } from "./sections/contact.ts";
import { CaseDialog } from "./components/caseDialog.ts";
import { mountShader } from "./shader/mount.ts";
import { initClock } from "./interactions/clock.ts";
import { initCopy } from "./interactions/copyEmail.ts";
import { initReveal } from "./interactions/reveal.ts";
import { initScrollSpy } from "./interactions/scrollSpy.ts";
import { initTilt } from "./interactions/tilt.ts";

// Composition root: builds the page from content, then wires behavior. No copy lives here (I1).
const app = document.querySelector<HTMLElement>("#app");
if (!app) throw new Error("#app missing from index.html");

const main = document.createElement("main");
main.id = "main";
main.tabIndex = -1;
main.append(
  renderIntro(profile, ui),
  renderWork(caseStudies, ui),
  renderProcess(profile, ui),
  renderAbout(profile, ui),
);
app.append(renderHeader(profile, ui), main, renderContact(profile, ui));

// Each behavior is isolated: one failure must not stop the others.
const run = (name: string, fn: () => unknown): void => {
  try {
    fn();
  } catch (error) {
    console.error(`[init] ${name} failed`, error);
  }
};

run("dialog", () => new CaseDialog(app, caseStudies, ui).bind(app));
run("shader", () => {
  const host = app.querySelector<HTMLElement>("[data-shader]");
  if (host) mountShader(host);
});
run("clock", () => initClock(app, profile.timeZone));
run("copy", () => initCopy(app));
run("reveal", () => initReveal(app));
run("scrollSpy", () => initScrollSpy(app));
run("tilt", () => initTilt(app));
document.documentElement.classList.remove("no-js");

import "./styles/index.css";
import { profile } from "./content/profile.ts";
import { caseStudies } from "./content/caseStudies.ts";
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
main.append(
  renderIntro(profile),
  renderWork(caseStudies),
  renderProcess(profile),
  renderAbout(profile),
);
app.append(renderHeader(profile), main, renderContact(profile));

const dialog = new CaseDialog(app, caseStudies);
dialog.bind(app);

const canvas = app.querySelector<HTMLCanvasElement>("canvas[data-shader]");
if (canvas) mountShader(canvas);

initClock(app, profile.timeZone);
initCopy(app);
initReveal(app);
initScrollSpy(app);
initTilt(app);
document.documentElement.classList.remove("no-js");

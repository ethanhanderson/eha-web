import type { UiCopy } from "./types.ts";

// Fixed interface copy (I1). Steps text follows the brand’s Built → Reviewed → Tested sequence.
export const ui: UiCopy = {
  nav: { work: "Work", process: "Process", about: "About", contact: "Contact" },
  headings: {
    work: "Selected work.",
    process: "How I work",
    about: "About",
    contact: "Get in touch",
    skills: "Tools I build with.",
  },
  caseHeadings: {
    objective: "Objective",
    process: "Process",
    results: "Results",
    stack: "Stack",
    role: "Role",
    year: "Year",
    platform: "Platform",
    status: "Status",
  },
  steps: [
    {
      step: "Built",
      text: "AI agents turn each product idea into specs, then build from those specs.",
    },
    {
      step: "Reviewed",
      text: "I test every feature and refine the design to my standard.",
    },
    {
      step: "Tested",
      text: "Agents run the repetitive checks, such as unit tests, UI tests, and benchmarks.",
    },
  ],
  actions: {
    openCase: "Read case study",
    emailMe: "Email me",
    skipToContent: "Skip to content",
    pauseMotion: "Pause animation",
    playMotion: "Play animation",
    close: "Close",
    next: "Next case study",
    copyEmail: "Copy email",
    copied: "Copied",
    copyFailed: "Copy failed. Select the address to copy it.",
    backToTop: "Back to top",
    previousPhoto: "Previous photo",
    nextPhoto: "Next photo",
    previousSlide: "Previous card",
    nextSlide: "Next card",
    moreAbout: "More about:",
    nextPart: "Next",
  },
  localTime: "local time",
  sceneMenu: {
    open: "Change the scene",
    close: "Close and reset the scene",
    label: "Scene",
    timeGroup: "Time",
    weatherGroup: "Weather",
    // Seconds since midnight at the scene's place; December sunrise and sunset there are near 7:20 and 17:10.
    times: [
      { value: 7.5 * 3600, label: "Sunrise" },
      { value: 12 * 3600, label: "Noon" },
      { value: 17.25 * 3600, label: "Sunset" },
      { value: 22 * 3600, label: "Night" },
    ],
    weathers: [
      { value: "clear", label: "Clear" },
      { value: "clouds", label: "Clouds" },
      { value: "rain", label: "Rain" },
      { value: "dust", label: "Dust" },
    ],
  },
  processLead:
    "AI agents build fast. I make sure every change is reviewed and tested before it ships.",
  contactLead:
    "Building something with a team that needs work it can verify? I would like to hear about it.",
  caseEyebrow: "Case study",
  casePager: "Case study parts",
  colophon: "Designed and built by Ethan Anderson in Phoenix, Arizona.",
  terrainCredit: "Terrain: USGS 3DEP, GMTED2010 and SRTM via AWS Terrain Tiles.",
};

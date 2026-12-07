import type { UiCopy } from "./types.ts";

// Fixed interface copy (I1). The statement and its lead line come from the brand toolkit poster
// (04-Final-Exports/03-Brand-Toolkit-Poster-Ethan-Anderson-11x17.pdf).
export const ui: UiCopy = {
  headings: {
    work: "Selected work",
    skills: "Tools I build with",
    contact: "Contact",
  },
  caseHeadings: {
    features: "Features",
    objective: "Objective",
    process: "Process",
    results: "Results",
    stack: "Stack",
    role: "Role",
    platform: "Platform",
    links: "Links",
  },
  // The brand toolkit's positioning line; each badge is kept with the word it relates to (AI, code, team).
  statement: [
    ["AI-assisted", { tone: "cobalt", icons: ["sparkle", "magic-wand-sparkle", "badge-sparkle"] }],
    ["web"],
    ["development", { tone: "seafoam", icons: ["code-editor", "window", "rect-layout-grid"] }],
    ["for"],
    ["collaborative"],
    [{ tone: "violet", icons: ["users", "team", "user-msg"] }, "teams."],
  ],
  statementLead: "Built fast, then reviewed and tested.",
  actions: {
    skipToContent: "Skip to content",
    copyEmail: "Copy email",
    copied: "Copied",
    copyFailed: "Copy failed. Select the address to copy it.",
    pausePhotos: "Pause photos",
    playPhotos: "Play photos",
    choosePhoto: "Choose a photo",
    photoOf: "Photo {n} of {count}",
    openCase: "Open case study:",
    close: "Close",
  },
  localTime: "local time",
  colophon: "Designed and built by Ethan Anderson in Phoenix, Arizona.",
};

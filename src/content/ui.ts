import type { UiCopy } from "./types.ts";

// Fixed interface copy (I1). Steps text follows the brand’s Built → Reviewed → Tested sequence.
export const ui: UiCopy = {
  nav: { work: "Work", process: "Process", about: "About", contact: "Contact" },
  headings: {
    work: "Selected work",
    process: "How I work",
    about: "About",
    experience: "Experience",
    education: "Education",
    skills: "Skills",
    contact: "Get in touch",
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
  },
  localTime: "local time",
  processLead:
    "AI agents build fast. I make sure every change is reviewed and tested before it ships.",
  contactLead:
    "Building something with a team that needs work it can verify? I would like to hear about it.",
  caseEyebrow: "Case study",
  casePager: "Case studies",
  colophon: "Set in Space Grotesk, Inter, and IBM Plex Mono. Built with Vite+ and WebGPU.",
};

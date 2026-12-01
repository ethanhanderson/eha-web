// Content types for the portfolio. Every visible string on the site comes from
// a value of these types (I1), so copy edits never touch layout code.

/** Device that a screenshot sits in. The value picks the Apple bezel asset. */
export type DeviceKind = "iphone" | "watch" | "ipad" | "macbook" | "display";

/** One framed app screenshot. `src` points at a pre-composited bezel PNG/WebP. */
export interface DeviceShot {
  device: DeviceKind;
  /** Path under `public/`, for example `/shots/pickleball/iphone-live.webp`. */
  src: string;
  /** Intrinsic pixel size of `src`. Used for `width`/`height` so the layout does not shift. */
  width: number;
  height: number;
  /** Alt text: what the screen shows, written for a screen reader. */
  alt: string;
  /** Caption shown under the image in the dialog. */
  caption: string;
}

/** Status label shown as a mono evidence chip. */
export type ProjectStatus = "Prototype" | "In development" | "Live";

/** Evidence step in the brand's Built → Reviewed → Tested sequence. */
export type EvidenceStep = "Built" | "Reviewed" | "Tested";

export interface ExternalLink {
  label: string;
  href: string;
}

/** One case study. Text comes from the GIT 413 Case Study Worksheet (I7). */
export interface CaseStudy {
  /** URL-safe, unique across all case studies (I6). Used as the `#hash` that opens the dialog. */
  id: string;
  /** Short name for the card, for example "Sunday Manager". */
  name: string;
  /** Full worksheet title. */
  title: string;
  /** One-line summary on the card. */
  summary: string;
  year: string;
  platform: string;
  role: string;
  status: ProjectStatus;
  stack: readonly string[];
  objective: string;
  /** Process paragraphs, in order. */
  process: readonly string[];
  /** Result paragraphs, in order. */
  results: readonly string[];
  /** Real numbers only, from the worksheet or repo (I7). May be empty. */
  facts: readonly { value: string; label: string }[];
  links: readonly ExternalLink[];
  /** First shot is the card cover. At least one shot (I6). */
  shots: readonly DeviceShot[];
  /** Brand accent token name for the card stage, for example "cobalt". */
  accent: AccentToken;
}

/** Names of accent colors defined in `src/styles/tokens.css`. */
export type AccentToken = "cobalt" | "violet" | "cyan" | "seafoam" | "amber";

export interface Profile {
  name: string;
  role: string;
  location: string;
  /** IANA time zone for the live clock, for example "America/Phoenix". */
  timeZone: string;
  intro: string;
  about: readonly string[];
  positioning: string;
  attributes: readonly string[];
  email: string;
  links: readonly ExternalLink[];
  education: readonly { school: string; degree: string; year: string }[];
  experience: readonly { org: string; role: string; dates: string; summary: string }[];
  skills: readonly { group: string; items: readonly string[] }[];
}

/** Fixed interface copy: nav labels, headings, and button labels (I1). */
export interface UiCopy {
  nav: Record<"work" | "process" | "about" | "contact", string>;
  headings: Record<
    "work" | "process" | "about" | "experience" | "education" | "skills" | "contact",
    string
  >;
  caseHeadings: Record<
    "objective" | "process" | "results" | "stack" | "role" | "year" | "platform" | "status",
    string
  >;
  steps: readonly { step: EvidenceStep; text: string }[];
  actions: Record<
    | "openCase"
    | "emailMe"
    | "skipToContent"
    | "pauseMotion"
    | "playMotion"
    | "close"
    | "next"
    | "copyEmail"
    | "copied"
    | "copyFailed"
    | "backToTop",
    string
  >;
  localTime: string;
  /** One line under the process label. */
  processLead: string;
  /** One line under the contact label. */
  contactLead: string;
  /** Dialog eyebrow before the counter, e.g. "Case study" → "Case study 01 / 03". */
  caseEyebrow: string;
  casePager: string;
  colophon: string;
}

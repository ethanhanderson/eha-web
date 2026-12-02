// Content types for the portfolio. Every visible string on the site comes from
// a value of these types (I1), so copy edits never touch layout code.

import type { LogoName } from "../icons/logos.ts";
import type { NucleoName } from "../icons/nucleo.ts";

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

/** Status label shown as an evidence chip. */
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
  /** Section headline over the study's gallery, Apple style ("Four apps. One sign-in."). Facts only (I7). */
  headline: string;
  /** The gallery cards, in order. Each card id is unique within the study and URL-safe. */
  cards: readonly CaseCard[];
}

/** One gallery card: a designed visual, a run-in caption under it, and optional detail behind a plus button. */
export interface CaseCard {
  id: string;
  /** Bold run-in lead of the caption ("Plan every Sunday."). */
  title: string;
  /** Rest of the caption, from the worksheet (I7). */
  text: string;
  /** Width class; every card has the same height. */
  size: "wide" | "medium" | "narrow";
  visual: CardVisual;
  /** What the plus button opens. Omitted when the card has nothing more to say. */
  detail?: CardDetail;
}

/** What a card draws: a framed screenshot, a designed list (like Apple's in-card UI), or the stack as pills. */
export type CardVisual =
  | { kind: "shot"; shot: number }
  | { kind: "list"; heading: string; rows: readonly ListRow[] }
  | { kind: "stack" };

export interface ListRow {
  name: string;
  note?: string;
  icon: NucleoName;
}

/** Detail dialog for one card: a heading and one part of the study (objective, process, or results). */
export interface CardDetail {
  heading: string;
  part: "objective" | "process" | "results";
  /** Index into `shots` for an image at the top of the dialog. */
  shot?: number;
  /** Show the study's facts and links at the end (used with results). */
  facts?: boolean;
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
  email: string;
  links: readonly ExternalLink[];
}

/** Fixed interface copy: nav labels, headings, and button labels (I1). */
export interface UiCopy {
  nav: Record<"work" | "process" | "about" | "contact", string>;
  headings: Record<"work" | "process" | "about" | "contact" | "skills", string>;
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
    | "backToTop"
    | "previousPhoto"
    | "nextPhoto"
    | "previousSlide"
    | "nextSlide"
    | "moreAbout"
    | "nextPart",
    string
  >;
  localTime: string;
  /** Hero scene controls: the menu button, its groups, and the override presets. */
  sceneMenu: SceneMenuCopy;
  /** One line under the process label. */
  processLead: string;
  /** One line under the contact label. */
  contactLead: string;
  /** Dialog eyebrow before the counter, e.g. "Case study" → "Case study 01 / 03". */
  caseEyebrow: string;
  casePager: string;
  colophon: string;
  /** Data credit for the scene terrain (license requirement, see public/scene/ATTRIBUTION.md). */
  terrainCredit: string;
}

/** One interest category shown as a carousel tile in the bento. Items are Ethan's own (I7: none invented). */
export interface InterestGroup {
  id: string;
  title: string;
  items: readonly SkillItem[];
}

/** One tool in a skills card: a chip with the brand logo (simple-icons) or, for brands without one, a Nucleo icon. */
export interface SkillItem {
  name: string;
  logo?: LogoName;
  icon?: NucleoName;
}

/** One photo in the photo carousel. Ethan's own photos (Lightroom library), exported to `public/photos/`. */
export interface Photo {
  src: string;
  width: number;
  height: number;
  alt: string;
}

/** The photo carousel card: a title, a short line under it, and the photos in order. */
export interface PhotoSet {
  title: string;
  lead: string;
  photos: readonly Photo[];
}

/** One override preset in the hero scene menu. `value` is seconds since midnight or a weather name. */
export interface ScenePreset<T> {
  value: T;
  label: string;
}

export interface SceneMenuCopy {
  open: string;
  close: string;
  /** Accessible name of the menu bar. */
  label: string;
  timeGroup: string;
  weatherGroup: string;
  times: readonly ScenePreset<number>[];
  weathers: readonly ScenePreset<"clear" | "clouds" | "rain" | "dust">[];
}

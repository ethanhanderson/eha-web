// Content types for the portfolio. Every visible string on the site comes from
// a value of these types (I1), so copy edits never touch layout code.

import type { LogoName } from "../icons/logos.ts";
import type { GlassName } from "../icons/glass.ts";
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

/**
 * A close look at one region of an app, like a camera moved in on the device (Apple's product shots): a framed
 * screen shown `zoom` times the card's width, so one corner or side of the device and a large section of the app
 * fill the card, with the bezel running off the card's edges.
 */
export interface FeatureView {
  /** The framed screen to look into. */
  shot: DeviceShot;
  /** The framed image's width as a multiple of the card's width. Below 1 the device is narrower than the card
   *  (a phone shown whole across), and `x` centers it: x = -(1/zoom - 1) / 2. */
  zoom: number;
  /** The visible window's top-left corner, as fractions of the framed image's width and height. */
  x: number;
  y: number;
  /** Alt text: what the visible region shows. */
  alt: string;
  /** Caption naming the region. */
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
  /** Real numbers only, from the worksheet or repo (I7), and only ones a reviewer would care about (what it does,
   *  reach, key tech); no counts of commits or files. May be empty. */
  facts: readonly { value: string; label: string }[];
  links: readonly ExternalLink[];
  /** The main screen in its device frame: the bento card's art and the drawer's hero (I6). */
  cover: DeviceShot;
  /** Close looks at regions of the app for the drawer's feature row, 4 to 6 (I6). No photos of people. */
  features: readonly FeatureView[];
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
  email: string;
  links: readonly ExternalLink[];
}

/** Fixed interface copy: headings, the positioning statement, and button labels (I1). */
export interface UiCopy {
  headings: Record<"work" | "skills" | "contact", string>;
  /** Headings inside the case study drawer. */
  caseHeadings: Record<
    "features" | "objective" | "process" | "results" | "stack" | "role" | "platform" | "links",
    string
  >;
  /** The poster's positioning line, read in order; pills are decorative icon chips between words. */
  /** The statement as runs that never break inside (a badge stays with its word); runs wrap between them. */
  statement: readonly (readonly StatementPart[])[];
  /** One line under the statement. */
  statementLead: string;
  actions: Record<
    | "skipToContent"
    | "copyEmail"
    | "copied"
    | "copyFailed"
    | "pausePhotos"
    | "playPhotos"
    | "choosePhoto"
    /** A dot's label; {n} and {count} are filled in. */
    | "photoOf"
    | "openCase"
    | "close",
    string
  >;
  localTime: string;
  colophon: string;
}

/** A word run of the statement, or an icon-only badge (decorative, hidden from assistive tech). */
export type StatementPart = string | StatementPill;

/**
 * An icon-only poster badge inside the statement, after the words it relates to. It shows its first icon at rest;
 * `initPills` swaps to the next icon and the next badge shape in turn with the other badges.
 */
export interface StatementPill {
  tone: "cobalt" | "seafoam" | "violet";
  icons: readonly GlassName[];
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

/** One photo in the photo carousel. Ethan's own photos (iPhone and Sony a6100), exported to `public/photos/`. */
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

import type { FieldName } from "../../shader/fields.ts";

/** Card surface: a solid poster color, or a shader field over its CSS fallback color. */
export type Surface =
  | { tone: "raised" | "charcoal" | "violet" | "seafoam" | "cobalt" }
  | { tone: "charcoal" | "seafoam" | "cobalt" | "violet"; field: FieldName };

/** Columns in the desktop bento grid. */
export const COLUMNS = 12;

/** Grid placement on the 12-column desktop grid; every card spans the full width on phones. */
export interface Placement {
  span: 4 | 6 | 8 | 12;
}

/** One bento card. Ids point into content; `Bento` throws on an unknown id (I6). */
export type Tile = Placement &
  (
    | { kind: "statement"; surface: Surface }
    | { kind: "field"; surface: Surface & { field: FieldName } }
    | { kind: "project"; id: string; surface: Surface }
    | { kind: "skills"; id: string; surface: Surface }
    | { kind: "photos"; surface: Surface }
  );

/** A run of cards under one optional heading. Groups stack top to bottom. */
export interface BentoGroup {
  id: "intro" | "work" | "skills" | "photos";
  /** A `UiCopy.headings` key, or "photos" for the photo set's own title. */
  heading?: "work" | "skills" | "photos";
  tiles: readonly Tile[];
}

/**
 * The page's bento, in reading order: the statement (two thirds: 8 of 12 columns) beside the shader card (the last third: 4 of 12), then the case studies, then the skills
 * in a 2 x 2 grid (front end, back end, mobile, AI agents; stacked on phones), then the photos. From the statement on, every card and every group heading sits one bento
 * gap from the next, so headings share the cards' rhythm. Solid cards carry most of it; color and shaders
 * are spent on a few, as on the poster.
 */
export const GROUPS: readonly BentoGroup[] = [
  {
    id: "intro",
    tiles: [
      { kind: "statement", span: 8, surface: { tone: "raised" } },
      { kind: "field", span: 4, surface: { tone: "cobalt", field: "hero" } },
    ],
  },
  {
    id: "work",
    heading: "work",
    tiles: [
      { kind: "project", id: "sunday-manager", span: 12, surface: { tone: "seafoam" } },
      {
        kind: "project",
        id: "church-presenter",
        span: 12,
        surface: { tone: "violet", field: "grain" },
      },
      {
        kind: "project",
        id: "pickleball",
        span: 12,
        surface: { tone: "charcoal", field: "dither" },
      },
    ],
  },
  {
    id: "skills",
    heading: "skills",
    tiles: [
      { kind: "skills", id: "frontend", span: 6, surface: { tone: "raised" } },
      { kind: "skills", id: "backend", span: 6, surface: { tone: "cobalt" } },
      { kind: "skills", id: "mobile", span: 6, surface: { tone: "violet" } },
      { kind: "skills", id: "ai", span: 6, surface: { tone: "charcoal" } },
    ],
  },
  {
    id: "photos",
    heading: "photos",
    tiles: [{ kind: "photos", span: 12, surface: { tone: "raised" } }],
  },
];

/** Every tile in reading order (tests and lookups). */
export const TILES: readonly Tile[] = GROUPS.flatMap((g) => g.tiles);

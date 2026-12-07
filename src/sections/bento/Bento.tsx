import type { CaseStudy, InterestGroup, PhotoSet, UiCopy } from "../../content/types.ts";
import { SECTION_IDS } from "../ids.ts";
import { Card as CardShell } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { FieldCard, ProjectCard, SkillsCard, StatementCard } from "./cards.tsx";
import { PhotosCard } from "./PhotosCard.tsx";
import { GROUPS, type BentoGroup, type Placement, type Tile } from "./layout.ts";

interface BentoContent {
  studies: readonly CaseStudy[];
  groups: readonly InterestGroup[];
  photos: PhotoSet;
  ui: UiCopy;
  onOpenStudy(id: string): void;
}

/** The poster's numbering: "01", "02", … for each group that has a heading, in page order. */
function index(group: BentoGroup): string {
  const n = GROUPS.filter((g) => g.heading).findIndex((g) => g.id === group.id) + 1;
  return String(n).padStart(2, "0");
}

function find<T extends { id: string }>(items: readonly T[], id: string): T {
  const item = items.find((i) => i.id === id);
  if (!item) throw new Error(`Bento: unknown id "${id}"`);
  return item;
}

function Content({ tile, c }: { tile: Tile; c: BentoContent }) {
  switch (tile.kind) {
    case "statement":
      return <StatementCard ui={c.ui} />;
    case "field":
      return <FieldCard field={tile.surface.field} />;
    case "project": {
      const study = find(c.studies, tile.id);
      return (
        <ProjectCard
          study={study}
          surface={tile.surface}
          ui={c.ui}
          onOpen={() => c.onOpenStudy(study.id)}
        />
      );
    }
    case "skills":
      return <SkillsCard group={find(c.groups, tile.id)} />;
    case "photos":
      return null; // Card renders the photos tile itself.
  }
}

/** Column span from sm up (every card is full width on phones). */
const SPAN: Readonly<Record<Placement["span"], string>> = {
  4: "sm:col-span-4",
  6: "sm:col-span-6",
  8: "sm:col-span-8",
  12: "",
};

/** The space above a group, less the tile gap that <main> already puts between its children. */
const GAP_GROUP = "mt-[calc(var(--spacing-group)-var(--spacing-tile))]";
const GAP_INTRO = "mt-[calc(var(--spacing-intro)-var(--spacing-tile))]";

/** What each kind of card adds to the shared card classes. */
const KIND: Readonly<Record<Tile["kind"], string>> = {
  // A size container, so the statement's type follows the card's width; a tighter inset keeps the row short.
  statement: "@container [--card-pad:1rem] sm:[--card-pad:1.25rem]",
  // The field fills the card; a black hairline at 14% sits over its edge in both schemes.
  field:
    "min-h-(--field-band) sm:min-h-32 after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] " +
    "after:shadow-[inset_0_0_0_1px_var(--outline-field)] after:content-['']",
  project: "min-h-104 p-card sm:min-h-100",
  skills: "gap-5 p-card",
  photos: "",
};

function Card({ tile, c, enter }: { tile: Tile; c: BentoContent; enter: boolean }) {
  const place = `col-span-12 min-w-0 ${SPAN[tile.span]}`;
  if (tile.kind === "photos") {
    // The photo card brings its own card, with the caption and controls under it on the page.
    return (
      <li className={place} data-enter={enter ? "rise" : undefined}>
        <PhotosCard set={c.photos} ui={c.ui} tone={tile.surface.tone} />
      </li>
    );
  }
  return (
    <CardShell
      variant="brand"
      tone={tile.surface.tone}
      fill={tile.kind !== "field"}
      render={<li />}
      className={`${place} flex flex-col ${KIND[tile.kind]}`}
      data-enter={enter ? "rise" : undefined}
    >
      <Content tile={tile} c={c} />
    </CardShell>
  );
}

/** The group heading row: index, title, then a hairline that fills the rest of the row. */
const HEADING =
  "flex items-center gap-3 px-card text-heading text-balance [text-box:trim-both_cap_alphabetic]";

function Heading({ group, c }: { group: BentoGroup & { heading: string }; c: BentoContent }) {
  const title = group.heading === "photos" ? c.photos.title : c.ui.headings[group.heading];
  return (
    <h2 className={HEADING} id={`${group.id}-heading`}>
      <span className="font-medium text-faint tabular-nums" aria-hidden="true">
        {index(group)}
      </span>
      <span>{title}</span>
      <Separator className="ml-2 flex-1" role="none" aria-hidden="true" />
    </h2>
  );
}

function sectionId(group: BentoGroup): string | undefined {
  return group.id === "work" || group.id === "skills" ? SECTION_IDS[group.id] : undefined;
}

/**
 * The page's bento: one <section> per group with its numbered heading (except the intro) and a 12-column grid.
 * Requires: every tile id exists in content (throws otherwise, I6). Ensures: each project card's open button
 * calls `onOpenStudy(id)`.
 */
export function Bento(props: {
  studies: readonly CaseStudy[];
  groups: readonly InterestGroup[];
  photos: PhotoSet;
  ui: UiCopy;
  onOpenStudy(id: string): void;
}) {
  return (
    <>
      {GROUPS.map((group) => (
        <section
          key={group.id}
          // <main> spaces its children by the tile gap; each group adds the rest of its gap.
          className={`${group.id === "intro" ? GAP_INTRO : GAP_GROUP} flex flex-col gap-3`}
          id={sectionId(group)}
          aria-labelledby={group.heading ? `${group.id}-heading` : undefined}
        >
          {group.heading ? (
            <Heading group={{ ...group, heading: group.heading }} c={props} />
          ) : null}
          <ul className="grid grid-cols-12 gap-tile" role="list">
            {group.tiles.map((t, i) => (
              <Card key={i} tile={t} c={props} enter={group.id === "intro"} />
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

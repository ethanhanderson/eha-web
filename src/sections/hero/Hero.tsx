import type { Profile, UiCopy } from "../../content/types.ts";
import { SECTION_IDS } from "../ids.ts";
import { Monogram } from "./Monogram.tsx";
import { PlaceChip } from "./PlaceChip.tsx";

/** Splits "Ethan Anderson" into lines, so the name stacks like the poster's lockup. Each line clips its word (with
 *  room for descenders), so the entrance can raise the word up through the line's bottom edge. */
function StackedName({ name }: { name: string }) {
  const words = name.split(" ");
  return words.map((word, i) => (
    <span key={`${word}-${i}`} className="-mb-[0.06em] block overflow-clip pb-[0.06em]">
      <span className="inline-block" data-line="">
        {word}
      </span>
      {i < words.length - 1 ? " " : null}
    </span>
  ));
}

/**
 * The hero: Monogram and PlaceChip on one row, then the stacked name (the page's one <h1>), role, and bio.
 * Ensures: <section id="intro"> with the entrance data hooks (`data-enter`) the entrance choreography reads.
 */
export function Hero({ profile, ui }: { profile: Profile; ui: UiCopy }) {
  return (
    <section
      className="flex flex-col gap-hero pb-hero-end"
      id={SECTION_IDS.intro}
      aria-labelledby="intro-name"
    >
      <div className="flex items-center justify-between gap-3">
        <Monogram />
        <PlaceChip profile={profile} ui={ui} />
      </div>
      <div className="flex flex-col">
        <h1 className="mb-hero-name text-display text-balance" id="intro-name" data-enter="lines">
          <StackedName name={profile.name} />
        </h1>
        <p className="mb-2 text-subtitle text-balance" data-enter="fade-up">
          {profile.role}
        </p>
        <p
          className="max-w-measure text-body text-pretty text-muted-foreground"
          data-enter="fade-up"
        >
          {profile.intro}
        </p>
      </div>
    </section>
  );
}

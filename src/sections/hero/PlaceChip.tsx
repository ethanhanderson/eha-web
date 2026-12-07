import { useRef } from "react";
import type { Profile, UiCopy } from "../../content/types.ts";
import { GlassIcon } from "../../components/icons/Icon.tsx";
import { useInteraction } from "../../hooks/useInteraction.ts";
import { initClock } from "../../interactions/clock.ts";
import { initPlace } from "../../interactions/place.ts";
import { Badge } from "@/components/ui/badge";

/** The icon slot: the icons stack and only the current one shows (`initPlace` pops between them). */
const CHIP_ICON = "col-start-1 row-start-1 grid opacity-0 data-current:opacity-100";

/**
 * The location/time chip: one chip that shows the location for 14s, then the live time for 2 minutes, and repeats
 * (fill crossfade, icon pop, whole-text swap, width eased with the text). Runs `initPlace` and `initClock` on its own
 * markup (`[data-place]`, `[data-chip]`, `[data-clock]`, `[data-daypart]`). A fixed screen-reader line names both.
 */
export function PlaceChip({ profile, ui }: { profile: Profile; ui: UiCopy }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useInteraction(ref, (root) => {
    const stopClock = initClock(root, profile.timeZone);
    const stopPlace = initPlace(root);
    return () => {
      stopPlace();
      stopClock();
    };
  });
  return (
    <p ref={ref} className="flex items-center gap-2" data-place="" data-enter="from-right">
      <span className="sr-only">
        {`${profile.location}, ${ui.localTime} `}
        <time data-clock="" />
      </span>
      <Badge
        variant="chip"
        className="overflow-clip bg-seafoam text-charcoal transition-[background-color,color] duration-400 ease-out data-[tone=time]:bg-cobalt data-[tone=time]:text-paper"
        data-chip=""
        data-tone="place"
        data-location={profile.location}
        data-daypart=""
        aria-hidden="true"
      >
        <span className="inline-grid size-5 shrink-0">
          <span className={CHIP_ICON} data-chip-icon="place" data-face="seafoam" data-current="">
            <GlassIcon name="location" className="size-5" />
          </span>
          <span className={CHIP_ICON} data-chip-icon="day" data-face="cobalt">
            <GlassIcon name="sun" className="size-5" />
          </span>
          <span className={CHIP_ICON} data-chip-icon="night" data-face="cobalt">
            <GlassIcon name="cloud-moon" className="size-5" />
          </span>
        </span>
        <span className="inline-block" data-chip-text="">
          {profile.location}
        </span>
      </Badge>
      <Badge
        variant="chip"
        className="group hidden bg-cobalt text-paper motion-reduce:sm:inline-flex"
        data-face="cobalt"
        data-daypart=""
        aria-hidden="true"
      >
        <GlassIcon name="sun" className="size-5 group-data-night:hidden" idSuffix="-still" />
        <GlassIcon
          name="cloud-moon"
          className="hidden size-5 group-data-night:block"
          idSuffix="-still"
        />
        <time data-clock="" />
      </Badge>
    </p>
  );
}

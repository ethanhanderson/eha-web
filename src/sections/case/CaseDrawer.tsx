import { useMemo, useRef, useState, type RefObject } from "react";
import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer";
import type { CaseStudy, UiCopy } from "../../content/types.ts";
import { Drawer, DrawerClose, DrawerContent } from "../../components/ui/drawer.tsx";
import { IconHint } from "../../components/IconHint.tsx";
import { Icon } from "../../components/icons/Icon.tsx";
import { Button } from "../../components/ui/button.tsx";
import { ACCENT } from "../styles.ts";
import { CaseBody } from "./CaseBody.tsx";

/**
 * The sheet: most of the viewport wide at a fixed height (loading images never resize it mid-slide). Its content
 * sits on one centered column: --drawer-inset uses cqi, the sheet's own width, as the sheet is the size container.
 * The first line undoes the shadcn popup's margin, height cap, radius, border, colors, and shadow. The popup sets no text size (removed from the registry copy), so the sheet inherits the page type.
 */
const SHEET =
  "m-0 max-h-none rounded-none shadow-(--shadow-sheet) dark:border-transparent " +
  "@container mx-auto h-[calc(100dvh-2rem)] w-full rounded-t-card border border-transparent bg-background " +
  "text-foreground [--drawer-inset:--spacing(4)] sm:w-[min(100%-2rem,110rem)] " +
  "sm:[--drawer-inset:max(--spacing(6),(100cqi-var(--container-drawer))/2)]";

/**
 * Reduced motion: the sheet fades in and out in place. Base UI does not read prefers-reduced-motion for its
 * transitions, so the closed position becomes no movement and the start and end states become transparent.
 */
const SHEET_REDUCED =
  "motion-reduce:[--closed-transform:none]! motion-reduce:data-starting-style:opacity-0! " +
  "motion-reduce:data-ending-style:opacity-0!";

/** The backdrop of the current page: the scrim color, no blur. */
const OVERLAY = "bg-scrim supports-backdrop-filter:backdrop-blur-none";

/**
 * The one case study drawer (I5), built on the shadcn Drawer (Base UI): it opens from the bottom, swipes down or
 * Esc or backdrop to close, traps focus, locks page scroll, and returns focus to the opener. Controlled by
 * `openId`; `onClose` clears the route. Renders CaseBody for the open study.
 */
export function CaseDrawer(props: {
  studies: readonly CaseStudy[];
  ui: UiCopy;
  openId: string | null;
  onClose(): void;
}) {
  const { studies, ui, openId } = props;
  const byId = useMemo(() => new Map(studies.map((s) => [s.id, s] as const)), [studies]);
  // The last opened study stays rendered while the sheet slides out.
  const [shownId, setShownId] = useState(openId);
  if (openId !== null && openId !== shownId) setShownId(openId);
  const study = shownId === null ? undefined : byId.get(shownId);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const open = openId !== null && byId.has(openId);

  return (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        if (!next) props.onClose();
      }}
      swipeDirection="down"
    >
      <DrawerContent
        className={`${SHEET} ${SHEET_REDUCED} ${study ? ACCENT[study.accent] : ACCENT.cobalt}`}
        overlayClassName={OVERLAY}
        initialFocus={titleRef}
        data-drawer=""
      >
        {study ? <Sheet study={study} ui={ui} titleRef={titleRef} /> : null}
      </DrawerContent>
    </Drawer>
  );
}

/** The bar (drag handle, title, close button) over the body, which scrolls on its own. */
function Sheet({
  study,
  ui,
  titleRef,
}: {
  study: CaseStudy;
  ui: UiCopy;
  titleRef: RefObject<HTMLHeadingElement | null>;
}) {
  return (
    <>
      <div className="relative flex items-center gap-3 px-(--drawer-inset) pt-8 pb-6">
        <span
          className="absolute top-3 left-1/2 h-1.25 w-9 -translate-x-1/2 rounded-pill bg-line-strong"
          aria-hidden="true"
        />
        <DrawerPrimitive.Title
          ref={titleRef}
          className="min-w-0 flex-1 truncate text-headline focus:outline-none"
          id="drawer-title"
          tabIndex={-1}
          render={<h2 />}
        >
          {study.name}
        </DrawerPrimitive.Title>
        <IconHint
          label={ui.actions.close}
          button={
            <DrawerClose
              render={<Button variant="round" />}
              className="[--on-surface:var(--fg)]"
              data-drawer-close=""
            >
              <Icon name="xmark" />
              <span className="sr-only">{ui.actions.close}</span>
            </DrawerClose>
          }
        />
      </div>
      {/* Keyed by study, so a new study starts at the top; scroll never chains to the page behind. */}
      <div
        key={study.id}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-(--drawer-inset) pb-[calc(--spacing(12)+env(safe-area-inset-bottom))]"
      >
        <CaseBody study={study} ui={ui} />
      </div>
    </>
  );
}

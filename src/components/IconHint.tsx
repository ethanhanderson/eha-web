import type { ReactElement } from "react";
import { useFinePointer } from "../hooks/useFinePointer.ts";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip.tsx";

/**
 * Requires: `button` is one `<button>` element (or a component that renders one) and `label` is the text of its
 * accessible name, taken from content. Ensures: on a fine pointer the button shows `label` as a tooltip on hover and
 * keyboard focus; on a touch screen the tooltip is disabled, so a tap never shows it. The button keeps its own
 * props, including its aria-label, and no second button is rendered.
 */
export function IconHint({ label, button }: { label: string; button: ReactElement }) {
  const fine = useFinePointer();
  return (
    <Tooltip disabled={!fine}>
      <TooltipTrigger render={button} />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

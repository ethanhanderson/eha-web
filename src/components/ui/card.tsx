import * as React from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/** The registry card. */
const SHADCN =
  "group/card flex flex-col gap-(--card-spacing) overflow-hidden rounded-[min(var(--radius-4xl),24px)] bg-card py-(--card-spacing) text-sm text-card-foreground shadow-sm ring-1 ring-foreground/5 [--card-spacing:--spacing(5)] has-[>img:first-child]:pt-0 data-[size=sm]:[--card-spacing:--spacing(4)] dark:ring-foreground/10 *:[img:first-child]:rounded-t-[min(var(--radius-4xl),24px)] *:[img:last-child]:rounded-b-[min(var(--radius-4xl),24px)]";

/**
 * The poster card: clipped (devices hang past the edges; clip, unlike hidden, cannot be scrolled by focus), the card
 * corner, a transparent border that forced-colors mode draws, and focus rings in the card's own ink. The tone sets
 * the surface and its ink; `fill` paints the surface (a shader card leaves it off).
 */
const BRAND =
  "relative isolate overflow-clip rounded-card border border-transparent text-on-surface " +
  "[--card-muted-foreground:color-mix(in_oklab,var(--on-surface)_var(--card-muted),var(--surface))] " +
  "[&_:focus-visible]:outline-on-surface";

const cardVariants = cva("", {
  variants: {
    variant: { default: SHADCN, brand: BRAND },
    tone: {
      none: "",
      raised: "[--surface:var(--card-raised)] [--on-surface:var(--card-raised-fg)]",
      cobalt:
        "[--surface:var(--color-cobalt)] [--on-surface:var(--color-paper)] [--card-muted:92%]",
      violet:
        "[--surface:var(--color-violet)] [--on-surface:var(--color-paper)] [--card-muted:92%]",
      charcoal: "[--surface:var(--card-charcoal)] [--on-surface:var(--color-paper)]",
      seafoam: "[--surface:var(--color-seafoam)] [--on-surface:var(--color-charcoal)]",
    },
    fill: { true: "bg-surface", false: "" },
  },
  defaultVariants: { variant: "default", tone: "none", fill: false },
});

type CardTone = NonNullable<VariantProps<typeof cardVariants>["tone"]>;

/**
 * Brand edit: `render` lets a card be an <li> or a <section>; `variant="brand"` with a `tone` (and `fill`) is the
 * poster card. Requires: `tone` and `fill` only with the brand variant.
 */
function Card({
  className,
  size = "default",
  variant,
  tone,
  fill,
  render,
  ...props
}: useRender.ComponentProps<"div"> &
  VariantProps<typeof cardVariants> & { size?: "default" | "sm" }) {
  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      { className: cn(cardVariants({ variant, tone, fill }), className) },
      props,
    ),
    render,
    state: { slot: "card", size },
  });
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "group/card-header @container/card-header grid auto-rows-min items-start gap-1.5 rounded-t-[min(var(--radius-4xl),24px)] px-(--card-spacing) has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto] [.border-b]:pb-(--card-spacing)",
        className,
      )}
      {...props}
    />
  );
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="card-title" className={cn("text-base font-medium", className)} {...props} />
  );
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn("col-start-2 row-span-2 row-start-1 self-start justify-self-end", className)}
      {...props}
    />
  );
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="card-content" className={cn("px-(--card-spacing)", className)} {...props} />
  );
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        "flex items-center rounded-b-[min(var(--radius-4xl),24px)] px-(--card-spacing) [.border-t]:pt-(--card-spacing)",
        className,
      )}
      {...props}
    />
  );
}

export type { CardTone };
export {
  Card,
  cardVariants,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
};

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/** The registry's own base, for the shadcn variants only; the brand variants carry their whole look. */
const SHADCN =
  "group/badge inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-2xl border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-all focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3!";

/**
 * Brand looks:
 * - chip: the hero's place/time chip (an icon and one line of text).
 * - tag: a raised tag (the case study stack list).
 * - glyph: an icon face sized in em, so it follows the text around it (statement badges, skill marks); pick its
 *   fill with `tone`.
 */
const badgeVariants = cva("", {
  variants: {
    variant: {
      default: `${SHADCN} bg-primary text-primary-foreground [a]:hover:bg-primary/80`,
      secondary: `${SHADCN} bg-secondary text-secondary-foreground [a]:hover:bg-secondary/80`,
      destructive: `${SHADCN} bg-destructive/10 text-destructive focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:focus-visible:ring-destructive/40 [a]:hover:bg-destructive/20`,
      outline: `${SHADCN} border-border text-foreground [a]:hover:bg-muted [a]:hover:text-muted-foreground`,
      ghost: `${SHADCN} hover:bg-muted hover:text-muted-foreground dark:hover:bg-muted/50`,
      link: `${SHADCN} text-primary underline-offset-4 hover:underline`,
      chip: "inline-flex h-9 items-center gap-1.5 rounded-pill pr-3.5 pl-2 text-chip whitespace-nowrap tabular-nums",
      tag: "inline-flex min-h-8 items-center rounded-pill bg-raised px-3 text-caption font-medium shadow-ring",
      glyph: "items-center justify-center",
    },
    tone: {
      none: "",
      cobalt: "bg-cobalt",
      seafoam: "bg-seafoam",
      violet: "bg-violet",
      /** The card's own ink, faint: a mark that sits on any card tone. */
      ink: "bg-on-surface/12",
    },
  },
  defaultVariants: {
    variant: "default",
    tone: "none",
  },
});

function Badge({
  className,
  variant = "default",
  tone,
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant, tone }), className),
      },
      props,
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  });
}

export { Badge, badgeVariants };

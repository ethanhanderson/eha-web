import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/** The registry's own base, for the shadcn variants only; the brand variants below carry their whole look. */
const SHADCN =
  "group/button inline-flex shrink-0 items-center justify-center rounded-2xl border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

/** A 44px touch area around a smaller control on coarse pointers (the control keeps its drawn size). */
const TOUCH = "pointer-coarse:after:absolute pointer-coarse:after:content-['']";

/**
 * Brand looks (the poster's controls). Focus uses the page's own outline ring (base.css), not the registry ring.
 * - round: the 40px icon button tinted from the card's ink (photo arrows, drawer close).
 * - float: the white 44px open button that sits on a project card.
 * - quiet: a borderless pill with an icon and a label (Copy email).
 * - accent: the outlined accent pill (X, GitHub, case study links); render it as an <a>.
 */
const BRAND = {
  round:
    `relative inline-grid size-10 shrink-0 place-items-center rounded-pill bg-on-surface/10 text-on-surface ` +
    `transition-[background-color,scale] duration-150 enabled:active:scale-94 enabled:hover:bg-on-surface/18 ` +
    `disabled:cursor-default disabled:opacity-40 ${TOUCH} pointer-coarse:after:-inset-1`,
  float:
    `relative inline-grid size-11 shrink-0 place-items-center rounded-pill bg-white text-charcoal shadow-ring ` +
    `transition-[box-shadow,scale] duration-150 enabled:active:scale-94 hover:shadow-lift ${TOUCH} ` +
    `pointer-coarse:after:-inset-1`,
  quiet:
    `group relative inline-flex h-10 shrink-0 items-center gap-1 rounded-pill pr-3 pl-2 whitespace-nowrap ` +
    `text-caption font-medium text-page-muted transition-[background-color,color,scale] duration-150 ` +
    `enabled:active:scale-96 hover:bg-muted hover:text-foreground ${TOUCH} pointer-coarse:after:-inset-x-0.5 ` +
    `pointer-coarse:after:-inset-y-1`,
  accent:
    `relative inline-flex h-10 shrink-0 items-center gap-1 rounded-pill pr-3 pl-4 whitespace-nowrap text-caption ` +
    `font-medium text-primary shadow-[inset_0_0_0_1.5px_var(--primary)] transition-[background-color,color,scale] ` +
    `duration-150 active:scale-96 hover:bg-primary hover:text-primary-foreground ${TOUCH} ` +
    `pointer-coarse:after:-inset-x-0.5 pointer-coarse:after:-inset-y-1`,
} as const;

type BrandVariant = keyof typeof BRAND;
const isBrand = (v: unknown): v is BrandVariant => typeof v === "string" && v in BRAND;

const buttonVariants = cva("", {
  variants: {
    variant: {
      default: `${SHADCN} bg-primary text-primary-foreground hover:bg-primary/80`,
      outline: `${SHADCN} border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:bg-transparent dark:hover:bg-input/30`,
      secondary: `${SHADCN} bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground`,
      ghost: `${SHADCN} hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50`,
      destructive: `${SHADCN} bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40`,
      link: `${SHADCN} text-primary underline-offset-4 hover:underline`,
      ...BRAND,
    },
    size: {
      /** Brand variants set their own size. */
      none: "",
      default:
        "h-8 gap-1.5 px-3 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5",
      xs: "h-6 gap-1 px-2.5 text-xs has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3",
      sm: "h-7 gap-1 px-3 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
      lg: "h-9 gap-1.5 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
      icon: "size-8",
      "icon-xs": "size-6 [&_svg:not([class*='size-'])]:size-3",
      "icon-sm": "size-7",
      "icon-lg": "size-9",
    },
  },
  defaultVariants: {
    variant: "default",
    size: "default",
  },
});

/**
 * Requires: a brand variant takes no `size` (it has its own). For a link, pass `render={<a href=… />}` and
 * `nativeButton={false}` (Base UI then keeps link semantics).
 */
function Button({
  className,
  variant = "default",
  size,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(
        buttonVariants({
          variant,
          size: size ?? (isBrand(variant) ? "none" : "default"),
          className,
        }),
      )}
      {...props}
    />
  );
}

export { Button, buttonVariants };

"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";
import {
  CircleCheckIcon,
  InfoIcon,
  TriangleAlertIcon,
  OctagonXIcon,
  Loader2Icon,
} from "lucide-react";

/**
 * The toast is a compact pill in the page's own tokens: the raised surface, the foreground ink, the sheet shadow,
 * and the caption type. Sonner's own rules set a fixed width, a small radius, and a 13px font, so the brand classes
 * carry `!` to win over them. The toast shrinks to its text and stays centered. Sonner marks the region as a live
 * region, so screen readers still announce it.
 */
const TOAST =
  "left-0! right-0! mx-auto! w-fit! max-w-full! gap-2! rounded-pill! border-0! px-4! py-2.5! " +
  "text-caption! font-medium! shadow-sheet!";

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="system"
      className="toaster group"
      // Above the home indicator on phones and 16px above the edge elsewhere.
      offset={{ bottom: "calc(env(safe-area-inset-bottom) + 1rem)" }}
      mobileOffset={{ bottom: "calc(env(safe-area-inset-bottom) + 1rem)" }}
      icons={{
        success: <CircleCheckIcon className="size-4 text-live" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4 text-destructive" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--bg-raised)",
          "--normal-text": "var(--fg)",
          "--normal-border": "transparent",
          "--border-radius": "var(--radius-pill)",
          "--width": "24rem",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: `cn-toast ${TOAST}`,
        },
      }}
      {...props}
    />
  );
};

export { Toaster };

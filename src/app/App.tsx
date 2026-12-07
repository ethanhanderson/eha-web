import { useEffect, useRef } from "react";
import { caseStudies } from "../content/caseStudies.ts";
import { interests, photoSet } from "../content/interests.ts";
import { profile } from "../content/profile.ts";
import { ui } from "../content/ui.ts";
import { Toaster } from "../components/ui/sonner.tsx";
import { TooltipProvider } from "../components/ui/tooltip.tsx";
import { useCaseRoute } from "../hooks/useCaseRoute.ts";
import { useInteraction } from "../hooks/useInteraction.ts";
import { initEnter } from "../interactions/enter.ts";
import { Bento } from "../sections/bento/Bento.tsx";
import { CaseDrawer } from "../sections/case/CaseDrawer.tsx";
import { Contact } from "../sections/Contact.tsx";
import { Hero } from "../sections/hero/Hero.tsx";

const STUDY_IDS = caseStudies.map((s) => s.id);

/**
 * The page: Hero, Contact, Bento, the colophon, and the CaseDrawer driven by useCaseRoute; TooltipProvider and the
 * Sonner Toaster at the root. Runs the load entrance (`initEnter`) once. No copy lives here (I1).
 */
export function App() {
  const page = useRef<HTMLDivElement>(null);
  const route = useCaseRoute(STUDY_IDS);
  // A parent's effect runs after its children's, so the entrance reads the first screen with every section mounted.
  useInteraction(page, initEnter);
  useEffect(() => document.documentElement.classList.remove("no-js"), []);

  return (
    <TooltipProvider delay={400}>
      <div
        ref={page}
        className="mx-auto w-full max-w-[calc(var(--container-column)+2*var(--spacing-gutter))] px-[max(var(--spacing-gutter),env(safe-area-inset-left))]"
      >
        <main id="main" className="flex flex-col gap-tile pt-page focus:outline-none">
          <Hero profile={profile} ui={ui} />
          <Contact profile={profile} ui={ui} />
          <Bento
            studies={caseStudies}
            groups={interests}
            photos={photoSet}
            ui={ui}
            onOpenStudy={(id) => route.open(id)}
          />
        </main>
        <footer className="pt-12 pb-[calc(--spacing(10)+env(safe-area-inset-bottom))] text-label text-faint">
          {ui.colophon}
        </footer>
      </div>
      <CaseDrawer
        studies={caseStudies}
        ui={ui}
        openId={route.openId}
        onClose={() => route.close()}
      />
      <Toaster position="bottom-center" />
    </TooltipProvider>
  );
}

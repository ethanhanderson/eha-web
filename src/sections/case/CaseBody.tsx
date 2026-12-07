import type { CSSProperties } from "react";
import type { CaseStudy, DeviceShot, FeatureView, UiCopy } from "../../content/types.ts";
import type { FieldName } from "../../shader/fields.ts";
import { DeviceFrame } from "../../components/DeviceFrame.tsx";
import { ShaderField } from "../../components/ShaderField.tsx";
import { Icon } from "../../components/icons/Icon.tsx";
import { Badge } from "../../components/ui/badge.tsx";
import { Button } from "../../components/ui/button.tsx";
import { Item, ItemDescription, ItemTitle } from "../../components/ui/item.tsx";
import { ScrollArea } from "../../components/ui/scroll-area.tsx";

/** The shader behind each study's hero card. */
export const HERO_FIELD: Readonly<Record<string, FieldName>> = {
  "sunday-manager": "meadow",
  "church-presenter": "grain",
  pickleball: "dither",
};

/** Feature card shape (height / width) by device: 16:10 for wide screens, 4:5 for phones. */
export const FEATURE_ASPECT: Readonly<Record<DeviceShot["device"], number>> = {
  macbook: 10 / 16,
  display: 10 / 16,
  ipad: 10 / 16,
  iphone: 5 / 4,
  watch: 5 / 4,
};

/** How the cover device sits in the hero card: wide screens fill most of the width, phones stand tall; both start a
 *  little below the top and bleed off the bottom edge, which the card clips. */
const HERO_DEVICE: Readonly<Record<DeviceShot["device"], string>> = {
  macbook: "w-[min(94%,58rem)]",
  display: "w-[min(86%,50rem)]",
  ipad: "w-[min(62%,28rem)]",
  iphone: "w-[min(54%,18rem)]",
  watch: "w-[min(40%,13rem)]",
};

/** Large cards so the next one peeks at the row's edge and a whole bezel corner shows. */
const FEATURE_CARD: Readonly<Record<"wide" | "tall", { li: string; frame: string }>> = {
  wide: { li: "basis-[86%] sm:basis-[min(86%,52rem)]", frame: "aspect-[16/10]" },
  tall: { li: "basis-[86%] sm:basis-[min(70%,20rem)]", frame: "aspect-[4/5]" },
};

/** The hero: the study's shader field behind the cover device, which bleeds off the bottom edge. */
function Hero({ study }: { study: CaseStudy }) {
  return (
    <div
      className="relative isolate h-[clamp(17rem,52cqi,30rem)] overflow-clip rounded-card"
      data-case-hero=""
    >
      <ShaderField field={HERO_FIELD[study.id] ?? "hero"} className="absolute inset-0 -z-10" />
      <DeviceFrame
        shot={study.cover}
        priority
        figureClassName="absolute inset-x-0 top-[12%] items-center"
        imgClassName={`${HERO_DEVICE[study.cover.device]} max-h-none`}
      />
    </div>
  );
}

/** A text section: the heading in a 10rem left column from md (stacked below md), the paragraphs at a 60ch measure. */
function Prose({ heading, paragraphs }: { heading: string; paragraphs: readonly string[] }) {
  return (
    <section
      className="grid grid-cols-1 gap-x-6 gap-y-3 md:grid-cols-[10rem_minmax(0,1fr)]"
      data-prose=""
    >
      <h3 className="text-heading text-balance">{heading}</h3>
      <div className="flex max-w-[60ch] flex-col gap-4 text-body text-pretty text-muted-foreground">
        {paragraphs.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
    </section>
  );
}

/** One feature card: the framed screen at `zoom` x the card width, moved to the window's corner. */
export function FeatureCard({ view }: { view: FeatureView }) {
  const card = FEATURE_CARD[FEATURE_ASPECT[view.shot.device] > 1 ? "tall" : "wide"];
  // The window values come from content, so they pass as CSS variables.
  const vars = { "--zoom": view.zoom, "--x": view.x, "--y": view.y } as CSSProperties;
  return (
    <li className={`flex shrink-0 grow-0 snap-start flex-col gap-3 ${card.li}`} data-feature="">
      <div className={`relative overflow-clip rounded-card bg-raised shadow-ring ${card.frame}`}>
        <img
          className="absolute top-0 left-0 w-[calc(var(--zoom)*100%)] max-w-none translate-x-[calc(var(--x)*-100%)] translate-y-[calc(var(--y)*-100%)]"
          style={vars}
          src={view.shot.src}
          width={view.shot.width}
          height={view.shot.height}
          alt={view.alt}
          decoding="async"
          loading="lazy"
          draggable={false}
        />
      </div>
      <p className="px-1 text-caption text-pretty text-muted-foreground">{view.caption}</p>
    </li>
  );
}

/** The feature row: it scrolls edge to edge across the sheet but snaps to the content column. */
function Features({ study, ui }: { study: CaseStudy; ui: UiCopy }) {
  return (
    <section className="flex flex-col gap-4" aria-labelledby="case-features">
      <h3 className="text-heading" id="case-features">
        {ui.caseHeadings.features}
      </h3>
      <ScrollArea
        className="-mx-(--drawer-inset)"
        scrollbars="horizontal"
        viewportClassName="snap-x snap-mandatory scroll-px-(--drawer-inset) overscroll-x-contain px-(--drawer-inset) pb-2 focus-visible:-outline-offset-2"
      >
        <ul className="flex gap-tile" role="list" aria-labelledby="case-features">
          {study.features.map((view) => (
            <FeatureCard key={view.shot.src + view.caption} view={view} />
          ))}
        </ul>
      </ScrollArea>
    </section>
  );
}

/** A small info card: the value over its label. The first number takes the study's accent. */
function InfoCard({
  value,
  label,
  accent = false,
}: {
  value: string;
  label: string;
  accent?: boolean;
}) {
  return (
    <Item variant="fact" tone={accent ? "accent" : "raised"} render={<li />} data-info="">
      <ItemTitle variant="fact" data-info-value="">
        {value}
      </ItemTitle>
      <ItemDescription variant="fact">{label}</ItemDescription>
    </Item>
  );
}

/** The links row, left out when the study has no links. */
function Links({ study, ui }: { study: CaseStudy; ui: UiCopy }) {
  if (study.links.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2" role="list" aria-label={ui.caseHeadings.links}>
      {study.links.map((link) => (
        <li key={link.href}>
          <Button
            variant="accent"
            nativeButton={false}
            render={<a href={link.href} target="_blank" rel="noopener noreferrer" />}
          >
            {link.label}
            <Icon name="arrow-up-right" />
          </Button>
        </li>
      ))}
    </ul>
  );
}

/** The facts worth a glance: the key number, the role, and the platform; then the stack as tags and the links. */
function Info({ study, ui }: { study: CaseStudy; ui: UiCopy }) {
  return (
    <section className="flex flex-col gap-4 border-t border-border pt-8" data-info-section="">
      <ul className="flex flex-wrap gap-2" role="list">
        {study.facts.map((f, i) => (
          <InfoCard key={f.label} value={f.value} label={f.label} accent={i === 0} />
        ))}
        <InfoCard value={study.role} label={ui.caseHeadings.role} />
        <InfoCard value={study.platform} label={ui.caseHeadings.platform} />
      </ul>
      <ul className="flex flex-wrap gap-2" role="list" aria-label={ui.caseHeadings.stack}>
        {study.stack.map((t) => (
          <Badge key={t} variant="tag" render={<li />}>
            {t}
          </Badge>
        ))}
      </ul>
      <Links study={study} ui={ui} />
    </section>
  );
}

/**
 * One template for every study: the shader hero with the cover device, the summary, objective / process / results,
 * the feature row (FeatureView windows into framed screens), then the info cards, stack, and links.
 * Ensures: pure render; every visible string comes from `study` or `ui` (I1).
 */
export function CaseBody({ study, ui }: { study: CaseStudy; ui: UiCopy }) {
  return (
    <div className="flex flex-col gap-10">
      <Hero study={study} />
      <p className="max-w-[52ch] text-subtitle text-balance" data-case-summary="">
        {study.summary}
      </p>
      <Prose heading={ui.caseHeadings.objective} paragraphs={[study.objective]} />
      <Prose heading={ui.caseHeadings.process} paragraphs={study.process} />
      <Prose heading={ui.caseHeadings.results} paragraphs={study.results} />
      <Features study={study} ui={ui} />
      <Info study={study} ui={ui} />
    </div>
  );
}

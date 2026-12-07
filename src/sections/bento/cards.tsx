import { useRef } from "react";
import type { CaseStudy, InterestGroup, StatementPill, UiCopy } from "../../content/types.ts";
import type { FieldName } from "../../shader/fields.ts";
import { DeviceFrame } from "../../components/DeviceFrame.tsx";
import { ShaderField } from "../../components/ShaderField.tsx";
import { IconHint } from "../../components/IconHint.tsx";
import { GlassIcon, Icon, SkillMark } from "../../components/icons/Icon.tsx";
import { Badge } from "../../components/ui/badge.tsx";
import { Button } from "../../components/ui/button.tsx";
import { useInteraction } from "../../hooks/useInteraction.ts";
import { initPills } from "../../interactions/pills.ts";
import type { Surface } from "./layout.ts";

/** The poster fills a badge steps through; each badge starts on its own tone. */
const BADGE_TONES = ["cobalt", "seafoam", "violet"] as const;

/** An icon-only statement badge: one face per option, stacked in one slot; the first face is current. */
function Pill({ part }: { part: StatementPill }) {
  const start = BADGE_TONES.indexOf(part.tone);
  return (
    <span className="inline-grid h-[1em] w-[1.75em] align-[0]" data-swap-badge="">
      {part.icons.map((name, i) => {
        const tone = BADGE_TONES[(start + i) % BADGE_TONES.length] ?? part.tone;
        return (
          <Badge
            key={name + i}
            variant="glyph"
            tone={tone}
            className="col-start-1 row-start-1 grid place-items-center rounded-badge opacity-0 data-current:opacity-100"
            data-face={tone}
            data-current={i === 0 ? "" : undefined}
          >
            <GlassIcon name={name} className="size-[0.72em]" />
          </Badge>
        );
      })}
    </span>
  );
}

/** Separates items with a space, as the old builder did. */
function spaced(nodes: React.ReactNode[]): React.ReactNode[] {
  return nodes.flatMap((n, i) => (i > 0 ? [" ", n] : [n]));
}

function Words({ text }: { text: string }) {
  return spaced(
    text.split(" ").map((w, k) => (
      <span key={k} className="inline-block" data-word="">
        {w}
      </span>
    )),
  );
}

type Run = UiCopy["statement"][number];

function StatementRun({ run }: { run: Run }) {
  return (
    <span className="whitespace-nowrap">
      {spaced(
        run.map((part, i) =>
          typeof part === "string" ? <Words key={i} text={part} /> : <Pill key={i} part={part} />,
        ),
      )}
    </span>
  );
}

/** The sentence as plain text (the badges are decorative), for screen readers. */
function plainStatement(ui: UiCopy): string {
  return ui.statement
    .flat()
    .filter((part): part is string => typeof part === "string")
    .join(" ");
}

/** The positioning statement with pop-swap badges (`initPills`), sized from its card's width, then the lead. */
export function StatementCard({ ui }: { ui: UiCopy }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useInteraction(ref, initPills);
  return (
    <>
      <p
        ref={ref}
        className="px-card pt-card text-statement text-balance [--statement-size:clamp(1.375rem,7.5cqi,1.875rem)]"
        data-statement=""
      >
        <span aria-hidden="true" data-enter="words">
          {spaced(ui.statement.map((run, r) => <StatementRun key={r} run={run} />))}
        </span>
        <span className="sr-only">{plainStatement(ui)}</span>
      </p>
      <p className="mt-auto px-card pt-3 pb-card text-caption text-muted-foreground">
        {ui.statementLead}
      </p>
    </>
  );
}

/** The decorative shader card beside the statement. */
export function FieldCard({ field }: { field: FieldName }) {
  return (
    <div className="absolute -inset-px -z-10" data-enter="wipe">
      <ShaderField field={field} className="size-full" />
    </div>
  );
}

/** A case study preview: name, summary, cover device over the corner, and a plus button that opens the drawer. */
export function ProjectCard(props: {
  study: CaseStudy;
  surface: Surface;
  ui: UiCopy;
  onOpen(): void;
}) {
  const { study, surface, ui } = props;
  const openLabel = `${ui.actions.openCase} ${study.name}`;
  return (
    <>
      {"field" in surface ? (
        <ShaderField field={surface.field} className="absolute inset-0 -z-10" mask="corner" />
      ) : null}
      <div className="relative z-1 flex flex-col gap-3 max-sm:pr-14">
        <h3 className="truncate text-title-sm sm:text-title">{study.name}</h3>
        <p className="line-clamp-4 h-[4lh] w-full text-caption text-muted-foreground sm:line-clamp-3 sm:h-[3lh] sm:w-54 sm:max-w-full">
          {study.summary}
        </p>
      </div>
      <div className="pointer-events-none absolute -right-[6%] -bottom-[5%] h-[66%] w-[112%] sm:-right-[5%] sm:-bottom-[7%] sm:h-[76%] sm:w-[82%]">
        <DeviceFrame
          shot={study.cover}
          figureClassName="size-full items-end"
          imgClassName="size-full max-h-none object-contain object-bottom"
        />
      </div>
      <IconHint
        label={openLabel}
        button={
          <Button
            variant="float"
            className="absolute top-card right-card z-1 sm:top-auto sm:right-auto sm:bottom-card sm:left-card"
            data-case-open={study.id}
            aria-haspopup="dialog"
            aria-label={openLabel}
            onClick={() => props.onOpen()}
          >
            <Icon name="plus" />
          </Button>
        }
      />
    </>
  );
}

/** A skills group: its title, then the tools in large type, each after its mark. */
export function SkillsCard({ group }: { group: InterestGroup }) {
  const last = group.items.length - 1;
  return (
    <>
      <h3 className="text-caption font-medium text-muted-foreground">{group.title}</h3>
      <p className="text-statement text-balance">
        {spaced(
          group.items.map((item, i) => (
            <span key={item.name} className="whitespace-nowrap">
              <Badge
                variant="glyph"
                tone="ink"
                className="mr-[0.24em] inline-flex h-[0.86em] w-[1.3em] rounded-pill align-[0.1em]"
                aria-hidden="true"
              >
                <SkillMark
                  item={item}
                  className={
                    item.logo
                      ? "size-[0.56em] [--icon-stroke:2]"
                      : "shrink-0 [stroke-width:var(--icon-stroke,1.5)] size-[0.56em] [--icon-stroke:2]"
                  }
                />
              </Badge>
              {i === last ? `${item.name}.` : `${item.name},`}
            </span>
          )),
        )}
      </p>
    </>
  );
}

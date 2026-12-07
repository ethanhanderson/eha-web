import { useEffect, useRef, useState, type RefObject } from "react";
import type { Photo, PhotoSet, UiCopy } from "../../content/types.ts";
import { IconHint } from "../../components/IconHint.tsx";
import { Icon } from "../../components/icons/Icon.tsx";
import { ProgressiveBlur } from "../../components/ProgressiveBlur.tsx";
import { Button } from "../../components/ui/button.tsx";
import { Card, type CardTone } from "../../components/ui/card.tsx";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  useCarousel,
} from "../../components/ui/carousel.tsx";
import { usePhotoAutoplay, type PhotoAutoplay } from "../../hooks/usePhotoAutoplay.ts";
import { cn } from "../../lib/utils.ts";

/** Fills {n} and {count} in a content template. */
export function photoLabel(template: string, n: number, count: number): string {
  return template.replace("{n}", String(n)).replace("{count}", String(count));
}

function Slide(props: {
  photo: Photo;
  index: number;
  label: string;
  warm: boolean;
  onWarm(): void;
}) {
  const { photo, index, label, warm } = props;
  return (
    <CarouselItem className="pl-0" aria-label={label}>
      <img
        className="aspect-[16/10] w-full object-cover"
        src={photo.src}
        width={photo.width}
        height={photo.height}
        alt={photo.alt}
        decoding="async"
        // Embla moves the slides with a transform, so lazy loading never sees the later ones come into view.
        // They load once the first photo has loaded, which means the card is near the viewport.
        loading={warm ? "eager" : "lazy"}
        draggable={false}
        onLoad={index === 0 ? () => props.onWarm() : undefined}
      />
    </CarouselItem>
  );
}

/**
 * One dot for each photo, in a pill. The current dot stretches into a track that the timer fills.
 * One tab stop (roving tabindex); the carousel's own arrow-key handler moves the photo, and focus follows it.
 */
function PhotoDots(props: { count: number; ui: UiCopy; play: PhotoAutoplay }) {
  const { count, ui, play } = props;
  const group = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = group.current;
    if (!el?.contains(document.activeElement)) return;
    el.querySelector<HTMLElement>("[aria-current]")?.focus();
  }, [play.selected]);
  return (
    <div
      ref={group}
      role="group"
      aria-label={ui.actions.choosePhoto}
      className="flex h-10 items-center rounded-pill bg-on-surface/10 px-2"
    >
      {Array.from({ length: count }, (_, i) => {
        const on = i === play.selected;
        return (
          <button
            key={i}
            type="button"
            className="group/dot relative grid h-full place-items-center px-0.5 outline-none"
            aria-label={photoLabel(ui.actions.photoOf, i + 1, count)}
            aria-current={on ? "true" : undefined}
            tabIndex={on ? 0 : -1}
            onClick={() => play.pick(i)}
          >
            <span
              className={cn(
                "relative block h-1.5 overflow-hidden rounded-pill bg-on-surface/25 outline-ring",
                "transition-[width,background-color] duration-300 ease-out motion-reduce:transition-none",
                "group-focus-visible/dot:outline-2 group-focus-visible/dot:outline-offset-2",
                on ? "w-7" : "w-1.5 group-hover/dot:bg-on-surface/50",
              )}
            >
              {on && (
                <span
                  ref={play.fillRef}
                  className="absolute inset-0 origin-left scale-x-0 rounded-pill bg-on-surface/80"
                />
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function PlayToggle({ ui, play }: { ui: UiCopy; play: PhotoAutoplay }) {
  const label = play.paused ? ui.actions.playPhotos : ui.actions.pausePhotos;
  return (
    <IconHint
      label={label}
      button={
        <Button
          variant="round"
          aria-label={label}
          onClick={play.togglePaused}
          data-autoplay-toggle=""
        >
          <Icon name={play.paused ? "media-play" : "media-pause"} />
        </Button>
      }
    />
  );
}

/** The card's content; inside <Carousel> so it can reach the Embla API. */
function PhotosBody(props: {
  set: PhotoSet;
  ui: UiCopy;
  tone: CardTone;
  root: RefObject<HTMLDivElement | null>;
}) {
  const { set, ui, tone, root } = props;
  const count = set.photos.length;
  const { api } = useCarousel();
  const play = usePhotoAutoplay(api, root);
  const [warm, setWarm] = useState(false);
  return (
    <div
      className="contents"
      // Keyboard focus on the photo or the dots holds the timer; focus on the toggle does not,
      // so pressing play there starts the photos at once.
      onFocus={(e) => play.setFocus(!e.target.closest("[data-autoplay-toggle]"))}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) play.setFocus(false);
      }}
    >
      <Card
        variant="brand"
        tone={tone}
        // The photos run to the card edge; the fill stops inside the transparent border, so no rim shows.
        fill
        className="bg-clip-padding"
        onPointerEnter={(e) => e.pointerType === "mouse" && play.setHover(true)}
        onPointerLeave={() => play.setHover(false)}
      >
        <CarouselContent className="ml-0">
          {set.photos.map((p, i) => (
            <Slide
              key={p.src}
              photo={p}
              index={i}
              label={photoLabel(ui.actions.photoOf, i + 1, count)}
              warm={warm}
              onWarm={() => setWarm(true)}
            />
          ))}
        </CarouselContent>
        {/* Click-through, so a swipe that starts on the caption still moves the photos. */}
        <ProgressiveBlur className="h-2/5" />
        {/* The tint keeps the white caption at AA contrast on the brightest photo, with or without the blur. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 min-h-36 bg-linear-to-b from-transparent via-charcoal/55 via-45% to-charcoal/80"
        />
        <p className="pointer-events-none absolute inset-x-0 bottom-0 px-card pb-4 text-caption text-paper text-balance">
          {set.lead}
        </p>
      </Card>
      {/* On the page, under the card: the controls take the page ink, not the card's. */}
      <div className="flex items-center justify-center gap-2 pt-tile [--on-surface:var(--foreground)]">
        <PhotoDots count={count} ui={ui} play={play} />
        <PlayToggle ui={ui} play={play} />
      </div>
    </div>
  );
}

/**
 * The photo carousel (shadcn Carousel on Embla): the photos fill a card of their own, with the caption over a
 * progressive blur at the bottom; a dot pill and a pause button sit centered under the card on the page. The photos move on by themselves and loop.
 */
export function PhotosCard(props: { set: PhotoSet; ui: UiCopy; tone: CardTone }) {
  const root = useRef<HTMLDivElement>(null);
  return (
    <Carousel
      ref={root}
      opts={{ loop: true }}
      className="flex flex-col"
      aria-labelledby="photos-heading"
    >
      <PhotosBody set={props.set} ui={props.ui} tone={props.tone} root={root} />
    </Carousel>
  );
}

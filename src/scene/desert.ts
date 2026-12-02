import { NoToneMapping, PCFShadowMap, WebGLRenderer } from "three";
import { onMotionChange, prefersReducedMotion, type Cleanup } from "../lib/motion.ts";
import {
  CLEAR,
  TIME_SCALE,
  timeOfDay,
  weatherAt,
  type Weather,
  type WeatherSample,
} from "./cycle.ts";
import { FrameBudget, guessTier, pixelRatioFor, TIERS } from "./quality.ts";
import { World } from "./world.ts";

// Longest step the clock may take in one tick, so a stalled tab does not make the scene jump.
const MAX_STEP = 0.1;
// While nothing moves on its own, the sun creeps: one render every 250 ms is enough and saves battery.
const IDLE_INTERVAL = 0.25;
// While weather moves, render at film rate.
const FILM_INTERVAL = 1 / 24;
const WEATHERS: readonly Weather[] = ["clear", "clouds", "rain", "dust"];

/** Probes WebGL2 on a throwaway canvas, so a failed probe does not lock the visible canvas to one context type. */
function hasWebGL2(): boolean {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

function createCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "absolute",
    inset: "0",
    width: "100%",
    height: "100%",
    display: "block",
  });
  return canvas;
}

/** Start time of day: the visitor's local clock, or a dev-only override from `data-debug-time` (seconds). */
function startTimeOfDay(host: HTMLElement): number {
  const t = Number(host.dataset.debugTime);
  return host.dataset.debugTime && Number.isFinite(t) ? t : timeOfDay(new Date());
}

/** Dev-only: `data-debug-weather="rain"` holds that event at full strength (used by the screenshot harness). */
function debugWeather(host: HTMLElement): WeatherSample | null {
  const w = host.dataset.debugWeather as Weather | undefined;
  return w && WEATHERS.includes(w) ? { weather: w, amount: 1 } : null;
}

function findToggle(host: HTMLElement): HTMLButtonElement | null {
  const root = host.closest("section") ?? host;
  return root.querySelector<HTMLButtonElement>("button[data-scene-toggle]");
}

interface MountParts {
  host: HTMLElement;
  canvas: HTMLCanvasElement;
  renderer: WebGLRenderer;
  tierIndex: number;
}

/** Owns the canvas, the renderer, the world and the loop that drives them. */
class DesertMount {
  private readonly host: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: WebGLRenderer;
  private readonly world: World;
  private readonly budget = new FrameBudget();
  private readonly teardown: Array<() => void> = [];
  private readonly toggle: HTMLButtonElement | null;
  private readonly startOfDay: number;
  private readonly fixedWeather: WeatherSample | null;
  /** Per-visit seed: weather events are random per visit but repeatable within it. */
  private readonly seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
  private tierIndex: number;
  /** Real seconds the scene has run (paused and hidden time does not count). */
  private elapsed = 0;
  private lastRender = -Infinity;
  private grainSeed = 0;
  private reduced = prefersReducedMotion();
  /** Set by the visible pause control (WCAG 2.2.2): a paused scene holds its current frame. */
  private paused = false;
  private intersecting = true;
  private raf = 0;
  private last = -1;
  /** Set right after a render, so the next tick's interval measures that render's cost. */
  private measure = false;
  private disposed = false;
  private pixelRatio = 1;

  constructor(parts: MountParts) {
    this.host = parts.host;
    this.canvas = parts.canvas;
    this.renderer = parts.renderer;
    this.tierIndex = parts.tierIndex;
    this.world = new World(this.renderer, TIERS[this.tierIndex]);
    this.startOfDay = startTimeOfDay(this.host);
    this.fixedWeather = debugWeather(this.host);
    this.toggle = findToggle(this.host);
  }

  start(): void {
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    // The film pass tone maps (AgX) itself; the output pass only converts to sRGB.
    this.renderer.toneMapping = NoToneMapping;
    // Shadows are drawn only when the light has moved (see Lighting.shadowDirty).
    this.renderer.shadowMap.autoUpdate = false;
    this.applyTier();
    this.watch();
    this.syncToggle();
    this.refresh();
  }

  private watch(): void {
    const onLost = (event: Event): void => this.lose(event);
    this.canvas.addEventListener("webglcontextlost", onLost);
    this.teardown.push(() => this.canvas.removeEventListener("webglcontextlost", onLost));
    this.teardown.push(onMotionChange((reduced) => this.setReduced(reduced)));
    const onVisibility = (): void => this.refresh();
    document.addEventListener("visibilitychange", onVisibility);
    this.teardown.push(() => document.removeEventListener("visibilitychange", onVisibility));
    this.watchSize();
    this.watchToggle();
  }

  private watchSize(): void {
    if (typeof ResizeObserver === "function") {
      const ro = new ResizeObserver(() => this.resize());
      ro.observe(this.host);
      this.teardown.push(() => ro.disconnect());
    }
    if (typeof IntersectionObserver === "function") {
      const io = new IntersectionObserver((entries) => {
        this.intersecting = entries.some((e) => e.isIntersecting);
        this.refresh();
      });
      io.observe(this.host);
      this.teardown.push(() => io.disconnect());
    }
  }

  private watchToggle(): void {
    const button = this.toggle;
    if (!button) return;
    const onClick = (): void => {
      this.paused = !this.paused;
      this.syncToggle();
      this.refresh();
    };
    button.addEventListener("click", onClick);
    this.teardown.push(() => button.removeEventListener("click", onClick));
  }

  /** Mirrors the pause state on the button (pressed, label) and the host (for CSS). */
  private syncToggle(): void {
    this.host.dataset.paused = String(this.paused);
    const button = this.toggle;
    if (!button) return;
    // With reduced motion the scene never moves, so there is nothing to pause.
    button.hidden = this.reduced;
    button.setAttribute("aria-pressed", String(this.paused));
    const label = button.querySelector("[data-toggle-label]");
    const text = this.paused ? button.dataset.playLabel : button.dataset.pauseLabel;
    if (label && text) label.textContent = text;
  }

  private setReduced(reduced: boolean): void {
    this.reduced = reduced;
    this.syncToggle();
    this.refresh();
  }

  private running(): boolean {
    const visible = document.visibilityState !== "hidden";
    return !this.disposed && !this.reduced && !this.paused && this.intersecting && visible;
  }

  /** Starts or stops the loop to match the current state; a stopped scene shows one still frame. */
  private refresh(): void {
    if (this.disposed) return;
    if (this.running()) {
      if (this.raf === 0) {
        this.last = -1;
        this.measure = false;
        this.budget.reset();
        this.raf = requestAnimationFrame(this.tick);
      }
      return;
    }
    if (this.raf !== 0) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.draw();
  }

  private weather(): WeatherSample {
    if (this.reduced) return CLEAR;
    return this.fixedWeather ?? weatherAt(this.elapsed, this.seed);
  }

  /** Renders the current moment. */
  private draw(): void {
    const tod = this.startOfDay + this.elapsed * TIME_SCALE;
    this.world.update(tod, this.weather(), this.elapsed, this.grainSeed);
    this.world.render(this.renderer);
    this.lastRender = this.elapsed;
    if (this.host.dataset.scene !== "ready") this.host.dataset.scene = "ready";
    this.host.dispatchEvent(new CustomEvent("scene:frame", { detail: { canvas: this.canvas } }));
  }

  private readonly tick = (now: number): void => {
    this.raf = 0;
    const ms = this.last < 0 ? 0 : now - this.last;
    this.last = now;
    if (this.measure && ms > 0 && this.budget.sample(ms)) this.stepDown();
    this.measure = false;
    this.elapsed += Math.min(ms / 1000, MAX_STEP);
    const interval = this.world.animating ? FILM_INTERVAL : IDLE_INTERVAL;
    if (this.elapsed - this.lastRender >= interval) {
      // Grain moves only while weather moves; otherwise a still frame keeps a still grain.
      if (this.world.animating) this.grainSeed = (this.grainSeed + 1) % 997;
      this.draw();
      this.measure = true;
    }
    if (this.running()) this.raf = requestAnimationFrame(this.tick);
  };

  /** Frames are slow: drop one quality tier. There is no step back up, so tiers never oscillate. */
  private stepDown(): void {
    if (this.tierIndex === 0) return;
    this.tierIndex--;
    this.applyTier();
  }

  private applyTier(): void {
    const tier = TIERS[this.tierIndex];
    this.host.dataset.sceneTier = tier.name;
    this.pixelRatio = pixelRatioFor(tier);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.world.applyTier(tier);
    this.budget.reset();
    this.resize();
  }

  private resize(): void {
    const width = this.host.clientWidth;
    const height = this.host.clientHeight;
    if (this.disposed || width === 0 || height === 0) return;
    this.renderer.setSize(width, height, false);
    this.world.resize(width, height, this.pixelRatio);
    // A running loop draws on its next tick; a stopped scene needs a redraw at the new size now.
    if (this.raf === 0) this.draw();
    else this.lastRender = -Infinity;
  }

  /** The GPU dropped the context: stop drawing and let CSS show the painted fallback. */
  private lose(event: Event): void {
    event.preventDefault();
    this.dispose();
    this.host.dataset.scene = "static";
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.raf !== 0) cancelAnimationFrame(this.raf);
    this.raf = 0;
    for (const fn of this.teardown.splice(0)) fn();
    this.world.dispose();
    this.renderer.dispose();
    this.canvas.remove();
  }
}

function createMount(host: HTMLElement): DesertMount | null {
  if (!hasWebGL2()) return null;
  const canvas = createCanvas();
  const tierIndex = guessTier();
  try {
    // Antialiasing happens in the composer's multisampled target; the canvas itself needs none.
    const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: "low-power" });
    // First child, so the hero text that follows it in the host paints on top.
    host.prepend(canvas);
    return new DesertMount({ host, canvas, renderer, tierIndex });
  } catch {
    canvas.remove();
    return null;
  }
}

/**
 * Mounts the three.js desert inside `host` (the hero card's `[data-scene]` element). The only entry point to src/scene/ (I2).
 * Ensures: creates its own <canvas aria-hidden="true">; draws a realistic desert basin seen from a high ridge through
 * a long lens, with a film look (AgX, halation, grade, grain); the time of day starts at the visitor's local clock and
 * runs at TIME_SCALE x; rare seeded weather events (cloud shadows, a rain shaft, dust haze) fade in and out; renders on
 * demand (about 4 fps while still, 24 fps while weather moves) and only while in view and the tab is visible;
 * DPR capped at 2 (1.5 on touch screens) with adaptive quality tiers that only step down;
 * reduced motion (start or runtime) and the host's `button[data-scene-toggle]` both hold one still frame;
 * if WebGL2 is unavailable, sets `host.dataset.scene = "static"` so CSS shows a painted gradient; else "ready" after the
 * first frame; dispatches `scene:frame` (detail: { canvas }) on `host` right after each rendered frame.
 * Returns cleanup that disposes geometries, materials, render targets, the renderer and every listener.
 */
export function mountDesert(host: HTMLElement): Cleanup {
  let mount: DesertMount | null = null;
  try {
    mount = createMount(host);
    mount?.start();
  } catch {
    mount?.dispose();
    mount = null;
  }
  if (!mount) {
    host.dataset.scene = "static";
    return () => {};
  }
  const active = mount;
  return () => active.dispose();
}

import { NoToneMapping, WebGLRenderer } from "three";
import { onMotionChange, prefersReducedMotion, type Cleanup } from "../lib/motion.ts";
import {
  CLEAR,
  siteInstant,
  TIME_SCALE,
  timeOfDay,
  weatherAt,
  weatherLook,
  type Weather,
  type WeatherSample,
} from "./cycle.ts";
import {
  SCENE_CONTROL,
  SCENE_STATE,
  type SceneControl,
  type SceneState,
} from "../lib/sceneEvents.ts";
import { Controls, parseControl, wrapDay } from "./control.ts";
import { loadTerrain } from "./heightmap.ts";
import { FrameBudget, guessTier, pixelRatioFor, TIERS } from "./quality.ts";
import { randomSeed, type SceneVariant, variantFor } from "./variant.ts";
import { World } from "./world.ts";

// Longest step the clock may take in one tick, so a stalled tab does not make the scene jump.
const MAX_STEP = 0.1;
// While nothing moves on its own, the sun creeps: one render every 250 ms is enough and saves battery.
const IDLE_INTERVAL = 0.25;
// While weather moves, render at film rate.
const FILM_INTERVAL = 1 / 24;
// Volumetric clouds filter over time; a still frame drawn during a cloud event renders this many times.
const SETTLE_FRAMES = 8;
/** Minimum milliseconds between `scene:state` events while only the clock moves. */
const STATE_INTERVAL = 500;
const WEATHERS: readonly Weather[] = ["clear", "clouds", "rain", "dust"];
/** Baked terrain, the star catalog and their credits live in public/scene/. */
const SCENE_BASE = `${import.meta.env.BASE_URL}scene/`;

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

/**
 * Dev only: `?scene-time=18.5` (hours), `?scene-weather=rain`, `?scene-tier=low` and `?seed=42` set the debug attributes
 * before the scene reads them, so the real page can be screenshotted at any moment.
 */
function applyDevParams(host: HTMLElement): void {
  if (!import.meta.env.DEV || typeof location === "undefined") return;
  const q = new URLSearchParams(location.search);
  const hours = Number(q.get("scene-time"));
  if (q.has("scene-time") && Number.isFinite(hours)) host.dataset.debugTime = String(hours * 3600);
  const params = { "scene-weather": "debugWeather", "scene-tier": "debugTier", seed: "debugSeed" };
  for (const [param, key] of Object.entries(params)) {
    const value = q.get(param);
    if (value !== null) host.dataset[key] = value;
  }
}

/** This visit's world: a fresh random seed, or a dev-only override from `data-debug-seed`. */
function visitVariant(host: HTMLElement): SceneVariant {
  const forced = Number(host.dataset.debugSeed);
  const seed = host.dataset.debugSeed && Number.isInteger(forced) ? forced >>> 0 : randomSeed();
  const variant = variantFor(seed);
  host.dataset.sceneSeed = String(variant.seed);
  host.dataset.sceneBiome = variant.biome;
  return variant;
}

/** Start time of day: the visitor's local clock, or a dev-only override from `data-debug-time` (seconds). */
function startTimeOfDay(host: HTMLElement, now: Date): number {
  const t = Number(host.dataset.debugTime);
  return host.dataset.debugTime && Number.isFinite(t) ? t : timeOfDay(now);
}

/** Dev-only: `data-debug-weather="rain"` holds that event at full strength (used for screenshots). */
function debugWeather(host: HTMLElement): WeatherSample | null {
  const w = host.dataset.debugWeather as Weather | undefined;
  return w && WEATHERS.includes(w) ? { weather: w, amount: 1 } : null;
}

/** Dev-only: `data-debug-tier="low"` starts on that tier instead of the device guess. */
function startTier(host: HTMLElement): number {
  const i = TIERS.findIndex((t) => t.name === host.dataset.debugTier);
  return i >= 0 ? i : guessTier();
}

function findToggle(host: HTMLElement): HTMLButtonElement | null {
  const root = host.closest("section") ?? host;
  // The toggle may sit inside the host (a menubar) or beside it in the hero section.
  const selector = "button[data-scene-toggle]";
  return (
    host.querySelector<HTMLButtonElement>(selector) ??
    root.querySelector<HTMLButtonElement>(selector)
  );
}

/** Owns the canvas, the renderer, the world and the loop that drives them. */
class DesertMount {
  private readonly host: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: WebGLRenderer;
  private world: World | null = null;
  private readonly budget = new FrameBudget();
  private readonly teardown: Array<() => void> = [];
  private readonly abort = new AbortController();
  private readonly toggle: HTMLButtonElement | null;
  /** The visit's seeded world (biome, plants, small look changes). */
  private readonly variant: SceneVariant;
  /** The visitor's calendar day, shifted a few seeded weeks; the scene replays its wall clock there. */
  private readonly visit: Date;
  private readonly startOfDay: number;
  private readonly fixedWeather: WeatherSample | null;
  /** Visitor picks from `scene:control` (time jumps, held weather), eased over the scene clock. */
  private readonly controls = new Controls();
  /** Last `scene:state` sent: its real time and the discrete fields, to throttle and to spot changes. */
  private lastState = { at: -Infinity, key: "" };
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
  disposed = false;

  constructor(host: HTMLElement, canvas: HTMLCanvasElement, renderer: WebGLRenderer) {
    this.host = host;
    this.canvas = canvas;
    this.renderer = renderer;
    this.tierIndex = startTier(host);
    const now = new Date();
    this.startOfDay = startTimeOfDay(host, now);
    this.variant = visitVariant(host);
    this.visit = new Date(now.getTime() + this.variant.dayOffset * 86_400_000);
    this.fixedWeather = debugWeather(host);
    this.toggle = findToggle(host);
  }

  /** Loads the terrain, builds the world and generates the atmosphere, then starts drawing. */
  async start(): Promise<void> {
    // The film pipeline tone maps (AgX) once; the renderer itself must not.
    this.renderer.toneMapping = NoToneMapping;
    this.watch();
    this.syncToggle();
    const maps = await loadTerrain(SCENE_BASE, this.abort.signal);
    if (this.disposed) return;
    this.world = new World(this.renderer, TIERS[this.tierIndex], maps, this.variant);
    await this.world.init(`${SCENE_BASE}stars.bin`, this.abort.signal);
    if (this.disposed) return;
    this.applyTier();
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
    const onControl = (event: Event): void =>
      this.control(parseControl((event as CustomEvent).detail));
    this.host.addEventListener(SCENE_CONTROL, onControl);
    this.teardown.push(() => this.host.removeEventListener(SCENE_CONTROL, onControl));
  }

  /** Applies a `scene:control` request. Changes ease while the scene runs and jump while it is still. */
  private control(c: SceneControl): void {
    if (c.paused !== undefined && c.paused !== this.paused) this.setPaused(c.paused);
    const animate = this.running();
    if (c.timeOfDay !== undefined)
      this.controls.setTime(c.timeOfDay, this.liveTime(), this.elapsed, animate);
    if (c.weather !== undefined)
      this.controls.setWeather(c.weather, this.weather(), this.elapsed, animate);
    // Draw the change now when still; a running loop picks it up on its next tick.
    if (this.raf === 0) this.draw(true);
    else this.lastRender = -Infinity;
  }

  private setPaused(paused: boolean): void {
    this.paused = paused;
    this.syncToggle();
    this.refresh();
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
    const onClick = (): void => this.setPaused(!this.paused);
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
    if (this.disposed || !this.world) return;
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
    this.draw(true);
  }

  /** The live clock (seconds of day) before any visitor time jump. */
  private liveTime(): number {
    return this.startOfDay + this.elapsed * TIME_SCALE;
  }

  private weather(): WeatherSample {
    // Random events stop under reduced motion; a weather the visitor picks still shows.
    // The visit's seed also drives the weather, so `?seed=` reproduces a whole visit.
    const random = this.reduced
      ? CLEAR
      : (this.fixedWeather ?? weatherAt(this.elapsed, this.variant.seed));
    return this.controls.weather(this.elapsed, random);
  }

  /** Renders the current moment. A still frame lets volumetric clouds settle first. */
  private draw(still = false): void {
    const world = this.world;
    if (!world) return;
    const tod = this.controls.timeOfDay(this.liveTime(), this.elapsed);
    const weather = this.weather();
    // A still frame (reduced motion) shows steady stars rather than one random moment of a twinkle.
    world.twinkleAmount = this.reduced ? 0 : 1;
    world.update(siteInstant(this.visit, tod), weatherLook(weather), this.elapsed, this.grainSeed);
    const passes = still && world.volumetric ? SETTLE_FRAMES : 1;
    for (let i = 0; i < passes; i++) world.render();
    this.lastRender = this.elapsed;
    if (this.host.dataset.scene !== "ready") this.host.dataset.scene = "ready";
    this.host.dispatchEvent(new CustomEvent("scene:frame", { detail: { canvas: this.canvas } }));
    this.emitState(tod, weather);
  }

  /** Sends `scene:state` when a discrete field changed, else at most twice a second. */
  private emitState(tod: number, weather: WeatherSample): void {
    const detail: SceneState = {
      timeOfDay: wrapDay(tod),
      weather: weather.weather,
      weatherAmount: weather.amount,
      paused: this.paused,
      seed: this.variant.seed,
      biome: this.variant.biome,
      tier: TIERS[this.tierIndex].name,
    };
    const key = `${detail.weather}|${detail.paused}|${detail.tier}`;
    const now = performance.now();
    if (key === this.lastState.key && now - this.lastState.at < STATE_INTERVAL) return;
    this.lastState = { at: now, key };
    this.host.dispatchEvent(new CustomEvent<SceneState>(SCENE_STATE, { detail }));
  }

  private readonly tick = (now: number): void => {
    this.raf = 0;
    this.advance(now);
    const animating = (this.world?.animating ?? false) || this.controls.easing(this.elapsed);
    if (this.elapsed - this.lastRender >= (animating ? FILM_INTERVAL : IDLE_INTERVAL)) {
      // Grain moves only while weather moves; otherwise a still frame keeps a still grain.
      if (animating) this.grainSeed = (this.grainSeed + 1) % 997;
      this.draw();
      this.measure = true;
    }
    if (this.running()) this.raf = requestAnimationFrame(this.tick);
  };

  /** Moves the clock and feeds the last render's cost to the frame budget. */
  private advance(now: number): void {
    const ms = this.last < 0 ? 0 : now - this.last;
    this.last = now;
    if (this.measure && ms > 0 && this.budget.sample(ms)) this.stepDown();
    this.measure = false;
    this.elapsed += Math.min(ms / 1000, MAX_STEP);
  }

  /** Frames are slow: drop one quality tier. There is no step back up, so tiers never oscillate. */
  private stepDown(): void {
    if (this.tierIndex === 0) return;
    this.tierIndex--;
    this.applyTier();
  }

  private applyTier(): void {
    const tier = TIERS[this.tierIndex];
    this.host.dataset.sceneTier = tier.name;
    this.renderer.setPixelRatio(pixelRatioFor(tier));
    this.world?.applyTier(tier);
    this.budget.reset();
    this.resize();
  }

  private resize(): void {
    const width = this.host.clientWidth;
    const height = this.host.clientHeight;
    if (this.disposed || !this.world || width === 0 || height === 0) return;
    this.renderer.setSize(width, height, false);
    this.world.resize(width, height);
    // A running loop draws on its next tick; a stopped scene needs a redraw at the new size now.
    if (this.raf === 0) this.draw(true);
    else this.lastRender = -Infinity;
  }

  /** The GPU dropped the context: stop drawing and let CSS show the painted fallback. */
  private lose(event: Event): void {
    event.preventDefault();
    this.fail();
  }

  /** Something went wrong (lost context, failed load): tear down and show the painted fallback. */
  fail(): void {
    this.dispose();
    this.host.dataset.scene = "static";
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.abort.abort();
    if (this.raf !== 0) cancelAnimationFrame(this.raf);
    this.raf = 0;
    for (const fn of this.teardown.splice(0)) fn();
    this.world?.dispose();
    this.renderer.dispose();
    this.canvas.remove();
  }
}

function createMount(host: HTMLElement): DesertMount | null {
  if (!hasWebGL2()) return null;
  const canvas = createCanvas();
  try {
    // Antialiasing is SMAA in the film pipeline; the canvas itself needs none, nor a depth buffer of its own.
    const renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      depth: false,
      powerPreference: "low-power",
    });
    // First child, so the hero text that follows it in the host paints on top.
    host.prepend(canvas);
    return new DesertMount(host, canvas, renderer);
  } catch {
    canvas.remove();
    return null;
  }
}

/**
 * Mounts the three.js desert inside `host` (the hero card's `[data-scene]` element). The only entry point to src/scene/ (I2).
 * Ensures: creates its own <canvas aria-hidden="true">; draws Monument Valley from real elevation data, seen across
 * the basin from a high rim through a long lens, under a physically based sky (sun, moon and stars at their real
 * positions for the visitor's wall clock replayed there), with a film look (halation, AgX, grade, grain); the time
 * of day starts at the visitor's local clock and runs at TIME_SCALE x; rare seeded weather events (clouds, a rain
 * shaft, dust haze) fade in and out; renders on demand (about 4 fps while still, 24 fps while weather moves) and
 * only while in view and the tab is visible; adaptive quality tiers that only step down; reduced motion (start or
 * runtime) and the host's `button[data-scene-toggle]` both hold one still frame; if WebGL2 is unavailable or loading
 * fails, sets `host.dataset.scene = "static"` so CSS shows a painted gradient; else "ready" after the first frame;
 * sets `host.dataset.sceneTier`, `sceneSeed` and `sceneBiome` (a random seed per visit; dev-only override with
 * `data-debug-seed` or `?seed=`); dispatches `scene:frame` (detail: { canvas }) on `host` right after each frame.
 * Controls: listens for `scene:control` on `host` with detail `{ timeOfDay?: number | null, weather?: Weather | null,
 * paused?: boolean }` (seconds since local midnight, null resumes the live 10x clock; a weather held at full strength,
 * null resumes the random weather). Time jumps ease over 1.5 s and picked weather fades over 3 s while the scene
 * runs; when still (paused, reduced motion, hidden) they apply at once. Dispatches `scene:state` on `host` with
 * detail `{ timeOfDay, weather, weatherAmount, paused, seed, biome, tier }` when weather, paused or tier change and
 * at most twice a second while the clock runs. The `button[data-scene-toggle]` inside the host (or beside it in
 * the hero section) toggles pause as before.
 * Returns cleanup that cancels loading and disposes geometries, materials, render targets, the renderer and every
 * listener.
 */
export function mountDesert(host: HTMLElement): Cleanup {
  applyDevParams(host);
  let mount: DesertMount | null = null;
  try {
    mount = createMount(host);
  } catch {
    mount = null;
  }
  if (!mount) {
    host.dataset.scene = "static";
    return () => {};
  }
  const active = mount;
  active.start().catch((error: unknown) => {
    if (active.disposed) return;
    console.error("[scene] failed", error);
    active.fail();
  });
  return () => active.dispose();
}

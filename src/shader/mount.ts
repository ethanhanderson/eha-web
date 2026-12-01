import { onMotionChange, prefersReducedMotion, type Cleanup } from "../lib/motion.ts";
import {
  backendOrder,
  type FieldRenderer,
  type FieldUniforms,
  type ShaderBackend,
} from "./backend.ts";
import { createWebGLRenderer } from "./webgl.ts";
import { createWebGPURenderer } from "./webgpu.ts";

// A reduced-motion still frame shows this moment of the flow; it was picked because the field looks balanced there.
const STILL_TIME = 42;
// Longest step the clock may take in one frame, so a stalled tab does not make the field jump.
const MAX_STEP = 0.1;
// Easing rates (per second) for the pointer and the scroll progress; low values keep the motion calm.
const POINTER_RATE = 2.5;
const PROGRESS_RATE = 1.5;

function media(query: string): boolean {
  return typeof matchMedia === "function" && matchMedia(query).matches;
}

/** Device pixel ratio, capped at 2 (1.5 on coarse pointers) to keep the fragment cost bounded. */
function pixelRatio(): number {
  const cap = media("(pointer: coarse)") ? 1.5 : 2;
  const dpr = typeof devicePixelRatio === "number" && devicePixelRatio > 0 ? devicePixelRatio : 1;
  return Math.min(dpr, cap);
}

/** Probes WebGL2 on a throwaway canvas, so a failed probe does not lock the visible canvas to one context type. */
function probeWebGL2(): boolean {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return gl !== null && gl !== undefined;
  } catch {
    return false;
  }
}

function probeOrder(): ShaderBackend[] {
  const webgpu = typeof navigator !== "undefined" && "gpu" in navigator && !!navigator.gpu;
  return backendOrder({ webgpu, webgl2: probeWebGL2() });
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

async function createRenderer(
  backend: ShaderBackend,
  canvas: HTMLCanvasElement,
): Promise<FieldRenderer | null> {
  if (backend === "webgpu") return createWebGPURenderer(canvas);
  if (backend === "webgl2") return createWebGLRenderer(canvas);
  return null;
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

/** Owns one canvas and one renderer at a time, and the loop that drives them. */
class ShaderMount {
  private readonly host: HTMLElement;
  private readonly order: ShaderBackend[];
  private readonly uniforms: FieldUniforms = {
    time: 0,
    resolution: [1, 1],
    pointer: [0.5, 0.5],
    progress: 0,
  };
  private readonly target = { x: 0.5, y: 0.5, progress: 0 };
  private renderer: FieldRenderer | null = null;
  private canvas: HTMLCanvasElement | null = null;
  // Each init attempt takes a new generation; a late async result from an old generation is dropped.
  private generation = 0;
  private disposed = false;
  private reduced = prefersReducedMotion();
  /** Set by the visible pause control (WCAG 2.2.2): a paused field holds its current frame. */
  private paused = false;
  private intersecting = true;
  private raf = 0;
  private last = -1;
  private readonly teardown: Array<() => void> = [];

  constructor(host: HTMLElement) {
    this.host = host;
    this.order = probeOrder();
  }

  start(): void {
    void this.tryFrom(0);
  }

  private async tryFrom(index: number): Promise<void> {
    const gen = ++this.generation;
    for (let i = index; i < this.order.length; i++) {
      const backend = this.order[i];
      if (backend === "static") break;
      const canvas = createCanvas();
      this.host.append(canvas);
      const renderer = await createRenderer(backend, canvas);
      if (gen !== this.generation || this.disposed) {
        renderer?.destroy();
        canvas.remove();
        return;
      }
      if (renderer) {
        this.attach(renderer, canvas, i);
        return;
      }
      canvas.remove();
    }
    this.host.dataset.backend = "static";
  }

  private attach(renderer: FieldRenderer, canvas: HTMLCanvasElement, index: number): void {
    this.renderer = renderer;
    this.canvas = canvas;
    this.host.dataset.backend = renderer.backend;
    renderer.onLost(() => this.fallback(index + 1));
    if (this.teardown.length === 0) this.listen();
    this.resize();
    this.uniforms.progress = this.target.progress;
    // onLost may fire at once for an already-lost device and swap the renderer; stop if it did.
    if (this.renderer !== renderer) return;
    this.drawOnce();
    this.host.dataset.ready = "true";
    this.updateLoop();
  }

  /** Device loss: drop the broken renderer and its canvas, then try the next backend on a fresh canvas. */
  private fallback(next: number): void {
    if (this.disposed) return;
    this.detach();
    void this.tryFrom(next);
  }

  private detach(): void {
    this.stopLoop();
    this.renderer?.destroy();
    this.canvas?.remove();
    this.renderer = null;
    this.canvas = null;
    delete this.host.dataset.ready;
  }

  private listen(): void {
    this.observeSize();
    this.observeView();
    const onVisibility = (): void => this.updateLoop();
    document.addEventListener("visibilitychange", onVisibility);
    const onScroll = (): void => this.readProgress();
    addEventListener("scroll", onScroll, { passive: true });
    const onMove = (e: PointerEvent): void => this.readPointer(e);
    const onLeave = (): void => this.resetPointer();
    this.host.addEventListener("pointermove", onMove);
    this.host.addEventListener("pointerleave", onLeave);
    const offMotion = onMotionChange((reduced) => this.setReduced(reduced));
    this.bindToggle();
    this.readProgress();
    this.teardown.push(offMotion, () => {
      document.removeEventListener("visibilitychange", onVisibility);
      removeEventListener("scroll", onScroll);
      this.host.removeEventListener("pointermove", onMove);
      this.host.removeEventListener("pointerleave", onLeave);
    });
  }

  /** Wires `button[data-shader-toggle]` inside the host: it pauses and resumes the loop and reflects it in aria-pressed. */
  private bindToggle(): void {
    const button = this.host.querySelector<HTMLButtonElement>("button[data-shader-toggle]");
    if (!button) return;
    const label = button.querySelector<HTMLElement>("[data-toggle-label]") ?? button;
    const sync = (): void => {
      button.setAttribute("aria-pressed", String(this.paused));
      label.textContent =
        (this.paused ? button.dataset.playLabel : button.dataset.pauseLabel) ?? "";
      this.host.toggleAttribute("data-paused", this.paused);
    };
    const onClick = (): void => {
      this.paused = !this.paused;
      sync();
      this.updateLoop();
    };
    sync();
    button.addEventListener("click", onClick);
    this.teardown.push(() => button.removeEventListener("click", onClick));
  }

  private observeSize(): void {
    if (typeof ResizeObserver !== "function") return;
    const ro = new ResizeObserver(() => this.onResize());
    ro.observe(this.host);
    this.teardown.push(() => ro.disconnect());
  }

  private observeView(): void {
    if (typeof IntersectionObserver !== "function") return;
    const io = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (entry) this.intersecting = entry.isIntersecting;
      this.updateLoop();
    });
    io.observe(this.host);
    this.teardown.push(() => io.disconnect());
  }

  private onResize(): void {
    this.resize();
    // A resize clears the canvas, and the observer runs after this frame's draw, so draw again before paint.
    // drawOnce() does not advance time, so a still frame stays still (I3).
    this.drawOnce();
  }

  private resize(): void {
    if (!this.renderer) return;
    const dpr = pixelRatio();
    const w = Math.max(1, Math.round(this.host.clientWidth * dpr));
    const h = Math.max(1, Math.round(this.host.clientHeight * dpr));
    this.renderer.resize(w, h);
    this.uniforms.resolution[0] = w;
    this.uniforms.resolution[1] = h;
  }

  private readPointer(e: PointerEvent): void {
    if (this.reduced) return;
    const rect = this.host.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.target.x = clamp01((e.clientX - rect.left) / rect.width);
    this.target.y = clamp01((e.clientY - rect.top) / rect.height);
  }

  private resetPointer(): void {
    this.target.x = 0.5;
    this.target.y = 0.5;
  }

  /** Scroll progress of the section: 0 when it enters at the bottom of the viewport, 1 when it leaves at the top. */
  private readProgress(): void {
    const section = this.host.closest("section") ?? this.host;
    const rect = section.getBoundingClientRect();
    const vh = innerHeight || 1;
    this.target.progress = clamp01((vh - rect.top) / (vh + rect.height));
  }

  private setReduced(reduced: boolean): void {
    this.reduced = reduced;
    if (reduced) this.resetPointer();
    this.updateLoop();
    if (reduced) this.drawOnce();
  }

  private shouldRun(): boolean {
    const visible = typeof document === "undefined" || document.visibilityState !== "hidden";
    return (
      this.renderer !== null &&
      !this.reduced &&
      !this.paused &&
      this.intersecting &&
      visible &&
      !this.disposed
    );
  }

  private updateLoop(): void {
    if (!this.shouldRun()) {
      this.stopLoop();
      return;
    }
    if (this.raf !== 0) return;
    // Reset the clock so paused time is not counted when the loop resumes.
    this.last = -1;
    this.raf = requestAnimationFrame(this.frame);
  }

  private stopLoop(): void {
    if (this.raf !== 0) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private readonly frame = (now: number): void => {
    this.raf = 0;
    const dt = this.last < 0 ? 0 : Math.min((now - this.last) / 1000, MAX_STEP);
    this.last = now;
    this.step(dt);
    this.renderer?.render(this.uniforms);
    if (this.shouldRun()) this.raf = requestAnimationFrame(this.frame);
  };

  /** Advances time and eases the pointer and progress toward their targets, so input never snaps the field. */
  private step(dt: number): void {
    const u = this.uniforms;
    u.time += dt;
    const kp = 1 - Math.exp(-dt * POINTER_RATE);
    u.pointer[0] += (this.target.x - u.pointer[0]) * kp;
    u.pointer[1] += (this.target.y - u.pointer[1]) * kp;
    u.progress += (this.target.progress - u.progress) * (1 - Math.exp(-dt * PROGRESS_RATE));
  }

  /** Draws one frame without the loop. In reduced motion it shows a fixed still moment with a centered pointer. */
  private drawOnce(): void {
    if (!this.renderer) return;
    const u = this.uniforms;
    if (this.reduced) {
      u.time = STILL_TIME;
      u.pointer[0] = 0.5;
      u.pointer[1] = 0.5;
    }
    this.renderer.render(u);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.generation++;
    this.detach();
    for (const off of this.teardown.splice(0)) off();
  }
}

/**
 * Mounts the field shader inside `host` (the element marked `data-shader`). The only entry point to src/shader/ (I2).
 * Ensures: probes caps without touching the visible canvas; tries `backendOrder(caps)` in order, each on a fresh
 * <canvas>; on "static" sets `host.dataset.backend = "static"` so CSS shows the gradient fallback; otherwise sets it to
 * the backend name. Renders only while `host` is in view and the tab is visible; time does not jump on resume.
 * Reduced motion (I3), at start or at runtime: stop the loop, draw one still frame, redraw once after each resize.
 * Device loss: fall to the next backend. Device pixel ratio is capped at 2.
 * Pause control (WCAG 2.2.2): a `button[data-shader-toggle]` inside the host pauses and resumes the loop;
 * its `aria-pressed` and its `[data-toggle-label]` text (from `data-pause-label` / `data-play-label`) follow the state.
 * Returns cleanup that stops the loop, cancels a pending async init, and destroys the renderer.
 */
export function mountShader(host: HTMLElement): Cleanup {
  const mount = new ShaderMount(host);
  mount.start();
  return () => mount.dispose();
}

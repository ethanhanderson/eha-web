import type { FieldRenderer, FieldUniforms } from "./backend.ts";
import source from "./field.wgsl?raw";

// Layout of `Uniforms` in field.wgsl: resolution, pointer, time, progress, dpr, pad (8 floats, 32 bytes).
const UNIFORM_FLOATS = 8;

interface GpuParts {
  device: GPUDevice;
  context: GPUCanvasContext;
  pipeline: GPURenderPipeline;
  bindGroup: GPUBindGroup;
  buffer: GPUBuffer;
}

async function requestDevice(): Promise<GPUDevice | null> {
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: "low-power" });
  return adapter ? adapter.requestDevice() : null;
}

/** A WGSL error does not throw, so collect it with an error scope and fail the init instead. */
async function buildParts(device: GPUDevice, canvas: HTMLCanvasElement): Promise<GpuParts | null> {
  const context = canvas.getContext("webgpu");
  if (!context) return null;
  const format = navigator.gpu.getPreferredCanvasFormat();
  context.configure({ device, format, alphaMode: "opaque" });

  device.pushErrorScope("validation");
  const module = device.createShaderModule({ code: source });
  const pipeline = device.createRenderPipeline({
    layout: "auto",
    vertex: { module, entryPoint: "vs" },
    fragment: { module, entryPoint: "fs", targets: [{ format }] },
    primitive: { topology: "triangle-list" },
  });
  const buffer = device.createBuffer({
    size: UNIFORM_FLOATS * 4,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  });
  const bindGroup = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer } }],
  });
  const error = await device.popErrorScope();
  if (error) {
    console.warn("[shader] WebGPU pipeline failed", error.message);
    return null;
  }
  return { device, context, pipeline, bindGroup, buffer };
}

class WebGPURenderer implements FieldRenderer {
  readonly backend = "webgpu" as const;
  private readonly canvas: HTMLCanvasElement;
  private readonly parts: GpuParts;
  private readonly data = new Float32Array(UNIFORM_FLOATS);
  private readonly attachment: GPURenderPassColorAttachment;
  private readonly pass: GPURenderPassDescriptor;
  private destroyed = false;
  private lost = false;
  private scale = 1;
  private lostCb: (() => void) | null = null;

  constructor(canvas: HTMLCanvasElement, parts: GpuParts) {
    this.canvas = canvas;
    this.parts = parts;
    // Reuse one descriptor; only the view changes per frame, so render() does not allocate it again.
    this.attachment = {
      view: parts.context.getCurrentTexture().createView(),
      clearValue: { r: 0, g: 0, b: 0, a: 1 },
      loadOp: "clear",
      storeOp: "store",
    };
    this.pass = { colorAttachments: [this.attachment] };
    void parts.device.lost.then((info) => this.handleLost(info.reason));
  }

  private handleLost(reason: GPUDeviceLostReason): void {
    // `destroy()` also resolves `device.lost`; that is not a failure, so it must not start a fallback.
    if (this.destroyed || reason === "destroyed") return;
    this.lost = true;
    const cb = this.lostCb;
    this.lostCb = null;
    cb?.();
  }

  render(u: FieldUniforms): void {
    if (this.destroyed || this.lost) return;
    try {
      this.draw(u);
    } catch (error) {
      console.warn("[shader] WebGPU frame failed", error);
    }
  }

  private draw(u: FieldUniforms): void {
    const { device, context, pipeline, bindGroup, buffer } = this.parts;
    const d = this.data;
    d[0] = u.resolution[0];
    d[1] = u.resolution[1];
    d[2] = u.pointer[0];
    d[3] = u.pointer[1];
    d[4] = u.time;
    d[5] = u.progress;
    d[6] = this.scale;
    device.queue.writeBuffer(buffer, 0, d);
    this.attachment.view = context.getCurrentTexture().createView();
    const encoder = device.createCommandEncoder();
    const pass = encoder.beginRenderPass(this.pass);
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.draw(3);
    pass.end();
    device.queue.submit([encoder.finish()]);
  }

  resize(width: number, height: number): void {
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));
    if (this.destroyed) return;
    this.scale = cellScale(this.canvas, w);
    // Setting the size clears the canvas, so skip it when nothing changed.
    if (w === this.canvas.width && h === this.canvas.height) return;
    this.canvas.width = w;
    this.canvas.height = h;
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.lostCb = null;
    this.parts.buffer.destroy();
    this.parts.context.unconfigure();
    this.parts.device.destroy();
  }

  onLost(cb: () => void): void {
    if (this.lost) {
      cb();
      return;
    }
    this.lostCb = cb;
  }
}

/** Device pixels per CSS pixel of the canvas, so the dither cell keeps the same CSS size at any ratio. */
function cellScale(canvas: HTMLCanvasElement, width: number): number {
  const css = canvas.clientWidth;
  return css > 0 ? width / css : 1;
}

/**
 * Creates the WebGPU renderer for the field shader (`field.wgsl`).
 * Ensures: resolves null (never throws) when no adapter/device is available, so the caller can fall back.
 */
export async function createWebGPURenderer(
  canvas: HTMLCanvasElement,
): Promise<FieldRenderer | null> {
  if (typeof navigator === "undefined" || !navigator.gpu) return null;
  let device: GPUDevice | null = null;
  try {
    device = await requestDevice();
    if (!device) return null;
    const parts = await buildParts(device, canvas);
    if (parts) return new WebGPURenderer(canvas, parts);
  } catch (error) {
    console.warn("[shader] WebGPU init failed", error);
  }
  // Free the device on every failed path so a fallback does not leak GPU memory.
  device?.destroy();
  return null;
}

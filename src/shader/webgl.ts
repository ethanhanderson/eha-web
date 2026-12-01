import type { FieldRenderer, FieldUniforms } from "./backend.ts";
import fragmentSource from "./field.glsl?raw";

// One triangle that covers the whole canvas, so no vertex buffer is needed (same as `vs` in field.wgsl).
const VERTEX_SOURCE = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;

interface Locations {
  resolution: WebGLUniformLocation | null;
  pointer: WebGLUniformLocation | null;
  time: WebGLUniformLocation | null;
  progress: WebGLUniformLocation | null;
  dpr: WebGLUniformLocation | null;
}

function compile(gl: WebGL2RenderingContext, type: GLenum, src: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  console.warn("[shader] GLSL compile failed", gl.getShaderInfoLog(shader));
  gl.deleteShader(shader);
  return null;
}

function link(gl: WebGL2RenderingContext): WebGLProgram | null {
  const vs = compile(gl, gl.VERTEX_SHADER, VERTEX_SOURCE);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = vs && fs ? gl.createProgram() : null;
  if (program && vs && fs) {
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
  }
  // The program keeps its own copy, so the shader objects can go now.
  if (vs) gl.deleteShader(vs);
  if (fs) gl.deleteShader(fs);
  if (!program || gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  console.warn("[shader] GLSL link failed", gl.getProgramInfoLog(program));
  gl.deleteProgram(program);
  return null;
}

function locate(gl: WebGL2RenderingContext, program: WebGLProgram): Locations {
  return {
    resolution: gl.getUniformLocation(program, "resolution"),
    pointer: gl.getUniformLocation(program, "pointer"),
    time: gl.getUniformLocation(program, "time"),
    progress: gl.getUniformLocation(program, "progress"),
    dpr: gl.getUniformLocation(program, "dpr"),
  };
}

/** Device pixels per CSS pixel of the canvas, so the dither cell keeps the same CSS size at any ratio. */
function cellScale(canvas: HTMLCanvasElement, width: number): number {
  const css = canvas.clientWidth;
  return css > 0 ? width / css : 1;
}

class WebGLRenderer implements FieldRenderer {
  readonly backend = "webgl2" as const;
  private readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGL2RenderingContext;
  private readonly program: WebGLProgram;
  private readonly vao: WebGLVertexArrayObject | null;
  private readonly loc: Locations;
  private destroyed = false;
  private lost = false;
  private scale = 1;
  private lostCb: (() => void) | null = null;

  constructor(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext, program: WebGLProgram) {
    this.canvas = canvas;
    this.gl = gl;
    this.program = program;
    this.loc = locate(gl, program);
    // WebGL2 needs a bound VAO for drawArrays even with no attributes on some drivers.
    this.vao = gl.createVertexArray();
    canvas.addEventListener("webglcontextlost", this.handleLost);
  }

  private readonly handleLost = (event: Event): void => {
    event.preventDefault();
    if (this.destroyed || this.lost) return;
    this.lost = true;
    const cb = this.lostCb;
    this.lostCb = null;
    cb?.();
  };

  render(u: FieldUniforms): void {
    if (this.destroyed || this.lost) return;
    try {
      this.draw(u);
    } catch (error) {
      console.warn("[shader] WebGL2 frame failed", error);
    }
  }

  private draw(u: FieldUniforms): void {
    const { gl, loc } = this;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);
    gl.uniform2f(loc.resolution, u.resolution[0], u.resolution[1]);
    gl.uniform2f(loc.pointer, u.pointer[0], u.pointer[1]);
    gl.uniform1f(loc.time, u.time);
    gl.uniform1f(loc.progress, u.progress);
    gl.uniform1f(loc.dpr, this.scale);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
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
    this.canvas.removeEventListener("webglcontextlost", this.handleLost);
    if (this.lost) return;
    this.gl.deleteVertexArray(this.vao);
    this.gl.deleteProgram(this.program);
    // Give the context back now; browsers allow only a few live WebGL contexts per page.
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }

  onLost(cb: () => void): void {
    if (this.lost) {
      cb();
      return;
    }
    this.lostCb = cb;
  }
}

/**
 * Creates the WebGL2 fallback renderer (`field.glsl`), visually matched to the WGSL version.
 * Ensures: returns null (never throws) when WebGL2 is not available.
 */
export function createWebGLRenderer(canvas: HTMLCanvasElement): FieldRenderer | null {
  try {
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    });
    if (!gl) return null;
    const program = link(gl);
    if (!program) {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      return null;
    }
    return new WebGLRenderer(canvas, gl, program);
  } catch (error) {
    console.warn("[shader] WebGL2 init failed", error);
    return null;
  }
}

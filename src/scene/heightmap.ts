// Loads the baked real-elevation heightmaps (public/scene/terrain-*.png, see scripts/bake-terrain.mjs).
// The PNGs are parsed by hand with DecompressionStream, not read back through a canvas: privacy modes
// (Brave, Firefox resist-fingerprinting) add noise to canvas readback, and one bit of noise in the high
// byte would be a 64 m spike.
import { SITE_LAT, SITE_LON } from "./site.ts";

/** One level as written by the bake: a rectangle in meters east/north of the origin and its encoding. */
export interface TerrainLevel {
  name: string;
  url: string;
  west: number;
  east: number;
  south: number;
  north: number;
  cols: number;
  rows: number;
  /** height_m = base + (R * 256 + G) * step */
  base: number;
  step: number;
}

export interface TerrainMeta {
  center: { lat: number; lon: number };
  levels: TerrainLevel[];
}

/** Heights of one level on its grid. Row 0 is the north edge, column 0 the west edge. */
export class Heightmap {
  readonly level: TerrainLevel;
  readonly heights: Float32Array;

  constructor(level: TerrainLevel, heights: Float32Array) {
    this.level = level;
    this.heights = heights;
  }

  /** Meters between neighboring columns (x) and rows (z). */
  get cellX(): number {
    return (this.level.east - this.level.west) / (this.level.cols - 1);
  }

  get cellZ(): number {
    return (this.level.north - this.level.south) / (this.level.rows - 1);
  }

  /** World x of column `col`. */
  xAt(col: number): number {
    return this.level.west + col * this.cellX;
  }

  /** World z (south is +z) of row `row`. */
  zAt(row: number): number {
    return -(this.level.north - row * this.cellZ);
  }

  /** Bilinear height at world (x, z); clamps to the edge outside the rectangle. */
  heightAt(x: number, z: number): number {
    const { cols, rows } = this.level;
    const fc = Math.min(cols - 1.001, Math.max(0, (x - this.level.west) / this.cellX));
    const fr = Math.min(rows - 1.001, Math.max(0, (this.level.north + z) / this.cellZ));
    const c = Math.floor(fc);
    const r = Math.floor(fr);
    const tx = fc - c;
    const ty = fr - r;
    const h = this.heights;
    const top = h[r * cols + c] * (1 - tx) + h[r * cols + c + 1] * tx;
    const bottom = h[(r + 1) * cols + c] * (1 - tx) + h[(r + 1) * cols + c + 1] * tx;
    return top * (1 - ty) + bottom * ty;
  }

  /** True when world (x, z) lies inside the rectangle shrunk by `inset` meters on every side. */
  contains(x: number, z: number, inset = 0): boolean {
    const north = -z;
    const { west, east, south } = this.level;
    return (
      x >= west + inset &&
      x <= east - inset &&
      north >= south + inset &&
      north <= this.level.north - inset
    );
  }
}

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as BlobPart])
    .stream()
    .pipeThrough(new DecompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Concatenated IDAT payload and the image width of an 8-bit RGB PNG. */
function readPng(bytes: Uint8Array): { width: number; idat: Uint8Array } {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const parts: Uint8Array[] = [];
  let width = 0;
  for (let off = 8; off < bytes.length;) {
    const len = view.getUint32(off);
    const type = String.fromCharCode(...bytes.subarray(off + 4, off + 8));
    if (type === "IHDR") width = view.getUint32(off + 8);
    if (type === "IDAT") parts.push(bytes.subarray(off + 8, off + 8 + len));
    off += 12 + len;
  }
  const idat = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    idat.set(p, at);
    at += p.length;
  }
  return { width, idat };
}

/** Decodes heights from inflated scanlines. The bake writes filter 0 (None) or 2 (Up) only. */
function decodeHeights(raw: Uint8Array, level: TerrainLevel): Float32Array {
  const stride = level.cols * 3;
  const prev = new Uint8Array(stride);
  const row = new Uint8Array(stride);
  const out = new Float32Array(level.cols * level.rows);
  for (let y = 0; y < level.rows; y++) {
    const src = y * (stride + 1);
    const up = raw[src] === 2;
    if (!up && raw[src] !== 0) throw new Error(`terrain: unexpected PNG filter ${raw[src]}`);
    for (let x = 0; x < stride; x++) row[x] = (raw[src + 1 + x] + (up ? prev[x] : 0)) & 255;
    for (let c = 0; c < level.cols; c++) {
      out[y * level.cols + c] = level.base + (row[c * 3] * 256 + row[c * 3 + 1]) * level.step;
    }
    prev.set(row);
  }
  return out;
}

async function fetchBytes(url: string, signal: AbortSignal): Promise<Uint8Array> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`terrain: ${url} HTTP ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}

async function loadLevel(
  base: string,
  level: TerrainLevel,
  signal: AbortSignal,
): Promise<Heightmap> {
  const { width, idat } = readPng(await fetchBytes(base + level.url, signal));
  if (width !== level.cols) throw new Error(`terrain: ${level.url} is ${width} px wide`);
  return new Heightmap(level, decodeHeights(await inflate(idat), level));
}

/**
 * Loads terrain.json and every level it lists, finest first.
 * Requires: `base` ends with "/". Ensures: one Heightmap per level, in the order of terrain.json.
 */
export async function loadTerrain(base: string, signal: AbortSignal): Promise<Heightmap[]> {
  const res = await fetch(`${base}terrain.json`, { signal });
  if (!res.ok) throw new Error(`terrain: terrain.json HTTP ${res.status}`);
  const meta = (await res.json()) as TerrainMeta;
  // The bake and the site frame must agree on the origin, or the sun would light the wrong slopes.
  if (meta.center.lat !== SITE_LAT || meta.center.lon !== SITE_LON)
    throw new Error("terrain: origin mismatch");
  return Promise.all(meta.levels.map((level) => loadLevel(base, level, signal)));
}

#!/usr/bin/env node
// One-off bake: real elevation of Monument Valley (Navajo Nation, AZ/UT) from the AWS Open Data
// "Terrain Tiles" (Terrarium PNG encoding, no API key), resampled to two local heightmaps the scene loads:
//   public/scene/terrain-near.png  detailed basin around the buttes (~15.6 m per pixel)
//   public/scene/terrain-mid.png   the surrounding plateau (~94 m)
//   public/scene/terrain-far.png   out past the horizon (~625 m), incl. the Abajo Mountains
//   public/scene/terrain.json      the rectangles, encodings and the world origin
// Raw tiles are cached in a scratch folder (TILE_CACHE, or the OS temp folder) and are never committed.
//
// Output encoding: 8-bit RGB PNG, rows filtered with "Up" only, so the scene can parse it with a few lines
// of code and DecompressionStream (no canvas readback, which privacy modes add noise to):
//   value = R * 256 + G   (0..65535)   height_m = base + value * step   (base, step per level in terrain.json)
// Rows run north to south, columns west to east. Pixel centers span the region rectangle in a local
// east-north plane around CENTER (sinusoidal: distances along each row and column are true to < 0.5%).
//
// Usage: node scripts/bake-terrain.mjs [--preview out.png]
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deflateSync, inflateSync } from "node:zlib";

/** World origin: Monument Valley's main basin. World x = east, z = -north, y = height (m) in the scene. */
const CENTER = { lat: 36.972, lon: -110.088 };

// Rectangles in meters east / north of CENTER. Each finer level sits inside the next coarser one.
// The camera stands on the mesa south-west of the buttes (about -2700 E, -5620 N) and looks north-north-east,
// so the near level reaches far to the north and only a little to the south and west.
const REGIONS = [
  {
    name: "detail",
    west: -1700,
    east: 2700,
    south: 300,
    north: 2800,
    cols: 880,
    rows: 500,
    zoom: 15,
    step: 0.1,
  },
  {
    name: "near",
    west: -4500,
    east: 7500,
    south: -7500,
    north: 8500,
    cols: 768,
    rows: 1024,
    zoom: 13,
    step: 0.1,
  },
  {
    name: "mid",
    west: -21_000,
    east: 27_000,
    south: -12_000,
    north: 36_000,
    cols: 512,
    rows: 512,
    zoom: 11,
    step: 0.5,
  },
  {
    name: "far",
    west: -100_000,
    east: 140_000,
    south: -50_000,
    north: 190_000,
    cols: 384,
    rows: 384,
    zoom: 9,
    step: 2,
  },
];

const SOURCE = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium";
const CACHE = process.env.TILE_CACHE ?? join(tmpdir(), "git413-terrain-tiles");
const OUT = join(process.cwd(), "public", "scene");
const M_PER_DEG_LAT = 111_132.954;

// ---------- minimal PNG codec (8-bit RGB/RGBA, non-interlaced) ----------

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

function readChunks(buf) {
  let off = 8;
  const idat = [];
  let width = 0;
  let height = 0;
  let channels = 3;
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString("ascii", off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      if (data[8] !== 8 || data[12] !== 0) throw new Error("unsupported PNG");
      channels = { 2: 3, 6: 4 }[data[9]];
      if (!channels) throw new Error(`unsupported color type ${data[9]}`);
    } else if (type === "IDAT") idat.push(data);
    off += 12 + len;
  }
  return { width, height, channels, raw: inflateSync(Buffer.concat(idat)) };
}

function unfilterRow(filter, out, raw, src, dst, stride, channels) {
  for (let x = 0; x < stride; x++) {
    const a = x >= channels ? out[dst + x - channels] : 0;
    const b = dst > 0 ? out[dst - stride + x] : 0;
    const c = x >= channels && dst > 0 ? out[dst - stride + x - channels] : 0;
    const pred = [0, a, b, (a + b) >> 1, paeth(a, b, c)][filter];
    out[dst + x] = (raw[src + x] + pred) & 255;
  }
}

function decodePng(buf) {
  const { width, height, channels, raw } = readChunks(buf);
  const stride = width * channels;
  const out = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const src = y * (stride + 1);
    unfilterRow(raw[src], out, raw, src + 1, y * stride, stride, channels);
  }
  return { width, height, channels, data: out };
}

const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, crc]);
}

/** Encodes 8-bit RGB with the Up filter (smooth terrain compresses well with it). */
function encodePng(width, height, rgb) {
  const stride = width * 3;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 2;
    for (let x = 0; x < stride; x++) {
      const up = y > 0 ? rgb[(y - 1) * stride + x] : 0;
      raw[y * (stride + 1) + 1 + x] = (rgb[y * stride + x] - up) & 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- tiles ----------

function lonToX(lon, n) {
  return ((lon + 180) / 360) * n;
}

function latToY(lat, n) {
  const r = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n;
}

/** Fetches with a few retries; the S3 endpoint drops a connection now and then. */
async function download(url, tries = 4) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  } catch (error) {
    if (tries <= 1) throw error;
    await new Promise((r) => setTimeout(r, 500));
    return download(url, tries - 1);
  }
}

async function tile(z, x, y, cache) {
  const key = `${z}/${x}/${y}`;
  if (cache.has(key)) return cache.get(key);
  const file = join(CACHE, `${z}-${x}-${y}.png`);
  if (!existsSync(file)) await writeFile(file, await download(`${SOURCE}/${key}.png`));
  const png = decodePng(await readFile(file));
  const heights = new Float32Array(256 * 256);
  for (let i = 0; i < heights.length; i++) {
    const o = i * png.channels;
    heights[i] = png.data[o] * 256 + png.data[o + 1] + png.data[o + 2] / 256 - 32768;
  }
  cache.set(key, heights);
  return heights;
}

/** Elevation at a global pixel coordinate (zoom z, 256 px tiles), bilinear. */
async function sample(z, px, py, cache) {
  const x0 = Math.floor(px - 0.5);
  const y0 = Math.floor(py - 0.5);
  const fx = px - 0.5 - x0;
  const fy = py - 0.5 - y0;
  const at = async (gx, gy) => {
    const t = await tile(z, Math.floor(gx / 256), Math.floor(gy / 256), cache);
    return t[(gy & 255) * 256 + (gx & 255)];
  };
  const a = await at(x0, y0);
  const b = await at(x0 + 1, y0);
  const c = await at(x0, y0 + 1);
  const d = await at(x0 + 1, y0 + 1);
  return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
}

async function bake(region) {
  const { cols, rows, zoom } = region;
  const n = 256 * 2 ** zoom;
  const cache = new Map();
  const heights = new Float32Array(cols * rows);
  for (let row = 0; row < rows; row++) {
    const north = region.north - (row / (rows - 1)) * (region.north - region.south);
    const lat = CENTER.lat + north / M_PER_DEG_LAT;
    // Meters per degree of longitude at this row, so east-west distances stay true far from the center.
    const mPerDegLon = M_PER_DEG_LAT * Math.cos((lat * Math.PI) / 180);
    for (let col = 0; col < cols; col++) {
      const east = region.west + (col / (cols - 1)) * (region.east - region.west);
      const lon = CENTER.lon + east / mPerDegLon;
      heights[row * cols + col] = await sample(zoom, lonToX(lon, n), latToY(lat, n), cache);
    }
  }
  return heights;
}

function encodeHeights(region, base, heights) {
  const rgb = Buffer.alloc(region.cols * region.rows * 3);
  for (let i = 0; i < heights.length; i++) {
    const v = Math.max(0, Math.min(65535, Math.round((heights[i] - base) / region.step)));
    rgb[i * 3] = v >> 8;
    rgb[i * 3 + 1] = v & 255;
  }
  return encodePng(region.cols, region.rows, rgb);
}

/** Grey hillshade for a quick look at the bake (sun from the north-west). */
function hillshade(region, heights) {
  const { cols, rows } = region;
  const rgb = Buffer.alloc(cols * rows * 3);
  const cx = (region.east - region.west) / (cols - 1);
  const cy = (region.north - region.south) / (rows - 1);
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      const dx = (heights[y * cols + x + 1] - heights[y * cols + x - 1]) / (2 * cx);
      const dy = (heights[(y - 1) * cols + x] - heights[(y + 1) * cols + x]) / (2 * cy);
      const l = Math.max(0, (0.6 * dx - 0.6 * dy + 1) / Math.hypot(dx, dy, 1) / 1.56);
      rgb.fill(Math.round(40 + 215 * l), (y * cols + x) * 3, (y * cols + x) * 3 + 3);
    }
  }
  return encodePng(cols, rows, rgb);
}

function range(heights) {
  let lo = Infinity;
  let hi = -Infinity;
  for (const h of heights) {
    lo = Math.min(lo, h);
    hi = Math.max(hi, h);
  }
  return { lo, hi };
}

async function main() {
  await mkdir(CACHE, { recursive: true });
  await mkdir(OUT, { recursive: true });
  const preview = process.argv.indexOf("--preview");
  const meta = { source: SOURCE, center: CENTER, levels: [] };
  for (const region of REGIONS) {
    const heights = await bake(region);
    const { lo, hi } = range(heights);
    const base = Math.floor(lo);
    if ((hi - base) / region.step > 65535) throw new Error(`${region.name}: step too small`);
    const { name, west, east, south, north, cols, rows, step } = region;
    const url = `terrain-${name}.png`;
    await writeFile(join(OUT, url), encodeHeights(region, base, heights));
    meta.levels.push({ name, url, west, east, south, north, cols, rows, base, step });
    console.log(`${url}: ${cols}x${rows}, heights ${lo.toFixed(0)}..${hi.toFixed(0)} m`);
    if (preview > 0) {
      const out = process.argv[preview + 1].replace(/\.png$/, `-${name}.png`);
      await writeFile(out, hillshade(region, heights));
    }
  }
  await writeFile(join(OUT, "terrain.json"), `${JSON.stringify(meta, null, 2)}\n`);
}

await main();

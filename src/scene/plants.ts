// Seeded vegetation: where plants grow and which ones, from the variant's biome and the real terrain.
// Candidates come from a jittered grid (stratified, so spacing is even like blue noise) over the visible part
// of the near level; each is kept with a probability from its habitat: no plants on cliffs, junipers on the
// higher rims, cottonwood and tamarisk where water collects (D8 flow accumulation on the heightmap), patchy
// clumps everywhere, and fewer far away where a plant is smaller than a pixel anyway.
import {
  type BufferGeometry,
  DataTexture,
  LinearFilter,
  RGBAFormat,
  UnsignedByteType,
  Vector4,
  Frustum,
  Group,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  type PerspectiveCamera,
  Quaternion,
  Vector3,
} from "three";
import { hash01 } from "./cycle.ts";
import type { Heightmap } from "./heightmap.ts";
import { PLANT_MODELS, TREES } from "./plantModels.ts";
import { curvatureDrop } from "./site.ts";
import type { PlantKind, SceneVariant } from "./variant.ts";

/** Plants grow only this close to the camera (m); beyond it they are sub-pixel. */
const MAX_DISTANCE = 13_000;
const MIN_DISTANCE = 400;
/** Shrubs and cacti are placed only this close (m); farther out the ground shader's speckle stands in. */
const SHRUB_DISTANCE = 4500;
/** Candidates tried per placed plant, so the habitat filter has room to choose. */
const OVERSAMPLE = 5;

function smoothstep(a: number, b: number, x: number): number {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
}

/** Value noise in 0..1 from the seed (patchy clumps of growth). */
function valueNoise(seed: number, x: number, z: number): number {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const fx = x - xi;
  const fz = z - zi;
  const h = (i: number, j: number): number =>
    hash01(seed, ((i * 73_856_093) ^ (j * 19_349_663)) | 0);
  const u = fx * fx * (3 - 2 * fx);
  const v = fz * fz * (3 - 2 * fz);
  const top = h(xi, zi) * (1 - u) + h(xi + 1, zi) * u;
  const bottom = h(xi, zi + 1) * (1 - u) + h(xi + 1, zi + 1) * u;
  return top * (1 - v) + bottom * v;
}

/** Lowest of the 8 neighbors of cell (c, r) in a grid, or -1 for a pit. */
function lowestNeighbor(h: Float32Array, cols: number, rows: number, c: number, r: number): number {
  let best = -1;
  let low = h[r * cols + c];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const cc = c + dc;
      const rr = r + dr;
      if ((dc || dr) && cc >= 0 && rr >= 0 && cc < cols && rr < rows && h[rr * cols + cc] < low) {
        low = h[rr * cols + cc];
        best = rr * cols + cc;
      }
    }
  }
  return best;
}

/** Flow accumulation (D8) on a 2x-downsampled copy of a level: log-scaled to 0..1 (1 = the largest wash). */
export class Drainage {
  private readonly cols: number;
  private readonly rows: number;
  private readonly flow: Float32Array;
  private readonly map: Heightmap;

  constructor(map: Heightmap) {
    this.map = map;
    this.cols = Math.floor(map.level.cols / 2);
    this.rows = Math.floor(map.level.rows / 2);
    const h = new Float32Array(this.cols * this.rows);
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++)
        h[r * this.cols + c] = map.heights[r * 2 * map.level.cols + c * 2];
    }
    const order = Uint32Array.from(h.keys()).sort((a, b) => h[b] - h[a]);
    const acc = new Float32Array(h.length).fill(1);
    for (const i of order) {
      const to = lowestNeighbor(h, this.cols, this.rows, i % this.cols, Math.floor(i / this.cols));
      if (to >= 0) acc[to] += acc[i];
    }
    const max = Math.log(acc.reduce((m, v) => Math.max(m, v), 1));
    this.flow = acc.map((v) => Math.log(v) / max);
  }

  /** 0..1 wetness at world (x, z). */
  at(x: number, z: number): number {
    const c = Math.round((x - this.map.level.west) / (this.map.cellX * 2));
    const r = Math.round((this.map.level.north + z) / (this.map.cellZ * 2));
    if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) return 0;
    return this.flow[r * this.cols + c];
  }
}

interface Site {
  /** Distance from the camera (m). */
  distance: number;
  slope: number;
  height: number;
  wet: number;
  clump: number;
}

/** How well each kind grows at a site (0..~1.5), before the biome's mix weights. */
function habitat(kind: PlantKind, s: Site): number {
  // Shrubs and cacti are under a pixel beyond a few km; spend the budget on trees there.
  if (!TREES.has(kind) && s.distance > SHRUB_DISTANCE) return 0;
  const flat = smoothstep(0.75, 0.3, s.slope);
  const patch = 0.25 + 1.5 * s.clump;
  switch (kind) {
    case "cottonwood":
      return 1.6 * smoothstep(0.42, 0.68, s.wet) * smoothstep(0.3, 0.1, s.slope);
    case "tamarisk":
      return 1.6 * smoothstep(0.36, 0.6, s.wet) * smoothstep(0.35, 0.12, s.slope);
    case "juniper":
      return (
        smoothstep(0.5, 0.18, s.slope) * (0.6 + 0.6 * smoothstep(1640, 1820, s.height)) * patch
      );
    case "rabbitbrush":
      return flat * (0.3 + smoothstep(0.3, 0.6, s.wet)) * patch;
    default:
      return flat * patch;
  }
}

export type Placement = Map<PlantKind, Matrix4[]>;

/** Cover channels: r trees (juniper), g shrubs, b cacti and yucca, a riparian trees (cottonwood, tamarisk). */
const COVER_CHANNEL: Record<PlantKind, number> = {
  juniper: 0,
  sage: 1,
  blackbrush: 1,
  rabbitbrush: 1,
  yucca: 2,
  cholla: 2,
  pricklypear: 2,
  cottonwood: 3,
  tamarisk: 3,
};
/** Samples of the near level per cover texel (about 62 m). */
const COVER_STEP = 4;
/** Cover fraction of a lush biome on its best ground. */
const COVER_GAIN = 1.4;

export interface Cover {
  texture: DataTexture;
  /** World rectangle: west x, north z, width (east), depth (south). */
  rect: Vector4;
  /** Mean cover per channel, used beyond the rectangle. */
  mean: Vector4;
}

/** Cover fractions (0..1 per channel) at a site for this variant, before any per-plant draw. */
function coverAt(site: Site, variant: SceneVariant, out: number[]): void {
  out.fill(0);
  const entries = Object.entries(variant.mix) as [PlantKind, number][];
  const total = entries.reduce((n, [, w]) => n + w, 0);
  for (const [kind, w] of entries) out[COVER_CHANNEL[kind]] += (w * habitat(kind, site)) / total;
  for (let i = 0; i < 4; i++) out[i] = Math.min(1, out[i] * variant.density * COVER_GAIN);
}

/**
 * The biome painted into the ground: where plants are smaller than a pixel (most of a long-lens frame), the
 * ground takes on their canopy color in proportion to how much of it they cover. Same habitat model as the
 * instanced plants, so near plants and far cover agree.
 */
export function coverTexture(input: SiteInput & { map: Heightmap }): Cover {
  const { map } = input;
  const cols = Math.floor(map.level.cols / COVER_STEP);
  const rows = Math.floor(map.level.rows / COVER_STEP);
  const data = new Uint8Array(cols * rows * 4);
  const sum = [0, 0, 0, 0];
  const cell = [0, 0, 0, 0];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = map.xAt((c + 0.5) * COVER_STEP);
      const z = map.zAt((r + 0.5) * COVER_STEP);
      coverAt(siteAt(input, x, z, 0), input.variant, cell);
      for (let i = 0; i < 4; i++) {
        data[(r * cols + c) * 4 + i] = Math.round(cell[i] * 255);
        sum[i] += cell[i];
      }
    }
  }
  const texture = new DataTexture(data, cols, rows, RGBAFormat, UnsignedByteType);
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  const { west, east, south, north } = map.level;
  const n = cols * rows;
  return {
    texture,
    rect: new Vector4(west, -north, east - west, north - south),
    mean: new Vector4(sum[0] / n, sum[1] / n, sum[2] / n, sum[3] / n),
  };
}

interface PlaceInput {
  map: Heightmap;
  drainage: Drainage;
  heightAt: (x: number, z: number) => number;
  camera: PerspectiveCamera;
  variant: SceneVariant;
  /** Upper bound on plants for this tier. */
  budget: number;
}

/** What a site lookup needs: ground heights, drainage and the variant (for the clump noise). */
type SiteInput = Pick<PlaceInput, "heightAt" | "drainage" | "variant">;

function viewFrustum(camera: PerspectiveCamera): Frustum {
  // Wider than any card aspect (phones get a wider lens), and only as deep as plants can be seen.
  const view = camera.clone();
  view.fov = 24;
  view.aspect = 1.7;
  view.far = MAX_DISTANCE;
  view.updateProjectionMatrix();
  view.updateMatrixWorld(true);
  return new Frustum().setFromProjectionMatrix(
    new Matrix4().multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse),
  );
}

function siteAt(input: SiteInput, x: number, z: number, distance: number): Site {
  const e = 12;
  const h = input.heightAt(x, z);
  const dx = (input.heightAt(x + e, z) - input.heightAt(x - e, z)) / (2 * e);
  const dz = (input.heightAt(x, z + e) - input.heightAt(x, z - e)) / (2 * e);
  return {
    distance,
    slope: Math.hypot(dx, dz),
    height: h,
    wet: input.drainage.at(x, z),
    clump:
      valueNoise(input.variant.seed, x / 380, z / 380) * 0.7 +
      valueNoise(input.variant.seed + 7, x / 90, z / 90) * 0.3,
  };
}

/** Picks a kind for a site by mix x habitat; returns null when nothing would grow there. */
function chooseKind(
  site: Site,
  variant: SceneVariant,
  r: number,
): { kind: PlantKind; suit: number } | null {
  const entries = Object.entries(variant.mix) as [PlantKind, number][];
  const weights = entries.map(([kind, w]) => w * habitat(kind, site));
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return null;
  let at = r * total;
  for (let i = 0; i < entries.length; i++) {
    at -= weights[i];
    if (at < 0) return { kind: entries[i][0], suit: total };
  }
  return { kind: entries[entries.length - 1][0], suit: total };
}

interface Candidate {
  x: number;
  z: number;
  kind: PlantKind;
  weight: number;
}

/** Jittered-grid candidates inside the view, with their chosen kind and keep weight. */
function candidates(input: PlaceInput, count: number): Candidate[] {
  const { map, camera, variant } = input;
  const frustum = viewFrustum(camera);
  const { west, east, south, north } = map.level;
  // A grid over the whole level; about a fifth of it is in view.
  const cell = Math.sqrt(((east - west) * (north - south)) / (count * OVERSAMPLE * 5));
  const out: Candidate[] = [];
  const p = new Vector3();
  let n = 0;
  for (let gz = -north; gz < -south; gz += cell) {
    for (let gx = west; gx < east; gx += cell) {
      n++;
      const x = gx + hash01(variant.seed, n * 3) * cell;
      const z = gz + hash01(variant.seed, n * 3 + 1) * cell;
      const d = Math.hypot(x - camera.position.x, z - camera.position.z);
      if (d < MIN_DISTANCE || d > MAX_DISTANCE) continue;
      if (!frustum.containsPoint(p.set(x, input.heightAt(x, z), z))) continue;
      const site = siteAt(input, x, z, d);
      const pick = chooseKind(site, variant, hash01(variant.seed, n * 3 + 2));
      if (pick) out.push({ x, z, kind: pick.kind, weight: pick.suit });
    }
  }
  return out;
}

/**
 * Seeded plant placement. Ensures: deterministic for (variant, map, camera); at most round(budget * density)
 * plants; none where slope > 0.75; positions on the ground (curvature included).
 */
export function placePlants(input: PlaceInput): Placement {
  const count = Math.round(input.budget * input.variant.density);
  const out: Placement = new Map();
  if (count < 1) return out;
  const list = candidates(input, count);
  const total = list.reduce((n, c) => n + c.weight, 0);
  const keep = total > 0 ? count / total : 0;
  const q = new Quaternion();
  const up = new Vector3(0, 1, 0);
  let placed = 0;
  list.forEach((c, i) => {
    const r = (k: number): number => hash01(input.variant.seed ^ 0x51ed, i * 5 + k);
    if (placed >= count || r(0) > c.weight * keep) return;
    placed++;
    const s = 0.8 + r(1) * 0.8;
    const y = input.heightAt(c.x, c.z) - curvatureDrop(c.x, c.z) - 0.15 * s;
    const m = new Matrix4().compose(
      new Vector3(c.x, y, c.z),
      q.setFromAxisAngle(up, r(2) * Math.PI * 2),
      new Vector3(s, s * (0.85 + r(3) * 0.3), s),
    );
    const list2 = out.get(c.kind) ?? [];
    list2.push(m);
    out.set(c.kind, list2);
  });
  return out;
}

/** The instanced meshes for one placement. */
export class Vegetation {
  readonly group = new Group();
  private readonly geometries: BufferGeometry[] = [];
  private readonly material = new MeshLambertMaterial({ vertexColors: true });
  /** Plants placed, by kind (for debugging and the report). */
  readonly counts: Partial<Record<PlantKind, number>> = {};

  constructor(placement: Placement, shadows: boolean) {
    for (const [kind, matrices] of placement) {
      const geo = PLANT_MODELS[kind]();
      this.geometries.push(geo);
      const mesh = new InstancedMesh(geo, this.material, matrices.length);
      matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.castShadow = shadows && TREES.has(kind);
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      this.counts[kind] = matrices.length;
      this.group.add(mesh);
    }
  }

  dispose(): void {
    for (const g of this.geometries) g.dispose();
    this.material.dispose();
    for (const child of this.group.children) (child as InstancedMesh).dispose();
  }
}

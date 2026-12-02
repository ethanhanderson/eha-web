// Real-elevation terrain of Monument Valley, built from the baked heightmaps (see heightmap.ts).
// Nested levels (detail ~5 m around the buttes, near ~15.6 m, mid ~94 m, far ~625 m per sample) become one mesh each; a coarser level
// leaves a hole where the finer one sits. The camera never moves, so only cells inside a generous view wedge
// get triangles. Far ground drops with the Earth's curvature, so the horizon sits where it really is.
import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  Frustum,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  type MeshLambertMaterial,
  type PerspectiveCamera,
  RGBAFormat,
  UnsignedByteType,
  Vector3,
} from "three";
import type { Heightmap } from "./heightmap.ts";
import { curvatureDrop } from "./site.ts";
import { type TerrainUniforms, terrainMaterial, terrainUniforms } from "./terrainMaterial.ts";

/** Cells per side of one culling block. */
const BLOCK = 16;
/** Levels with a finer sample spacing than this (m) follow the tier's grid step. */
const FINE_CELL = 20;

function sampler(map: Heightmap): (c: number, r: number) => number {
  const { cols, rows } = map.level;
  const h = map.heights;
  return (c, r) =>
    h[Math.min(rows - 1, Math.max(0, r)) * cols + Math.min(cols - 1, Math.max(0, c))];
}

/** Sobel gradient (dh/dx, dh/dz) at a sample; a little smoothing hides height quantization on gentle slopes. */
function gradient(
  at: (c: number, r: number) => number,
  c: number,
  r: number,
  cx: number,
  cz: number,
): [number, number] {
  const east = at(c + 1, r - 1) + 2 * at(c + 1, r) + at(c + 1, r + 1);
  const west = at(c - 1, r - 1) + 2 * at(c - 1, r) + at(c - 1, r + 1);
  // Rows run north to south, which is +z in world space.
  const south = at(c - 1, r + 1) + 2 * at(c, r + 1) + at(c + 1, r + 1);
  const north = at(c - 1, r - 1) + 2 * at(c, r - 1) + at(c + 1, r - 1);
  return [(east - west) / (8 * cx), (south - north) / (8 * cz)];
}

/** Per-level normal (rgb) and cavity (a) texture, built from the heights once at load. */
function normalTexture(map: Heightmap): DataTexture {
  const { cols, rows } = map.level;
  const at = sampler(map);
  const data = new Uint8Array(cols * rows * 4);
  const cx = map.cellX;
  const cz = map.cellZ;
  const reach = 6 * Math.max(cx, cz);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const [dx, dz] = gradient(at, c, r, cx, cz);
      const len = Math.hypot(dx, 1, dz);
      const mean = (at(c - 2, r) + at(c + 2, r) + at(c, r - 2) + at(c, r + 2)) / 4;
      // Below the local mean (a crease or a cliff base) reads as cavity; 1 is open ground.
      const open = Math.min(1, Math.max(0, 0.8 + (at(c, r) - mean) / reach));
      const o = (r * cols + c) * 4;
      data[o] = Math.round((-dx / len) * 127.5 + 127.5);
      data[o + 1] = Math.round((1 / len) * 127.5 + 127.5);
      data[o + 2] = Math.round((-dz / len) * 127.5 + 127.5);
      data[o + 3] = Math.round(open * 255);
    }
  }
  const tex = new DataTexture(data, cols, rows, RGBAFormat, UnsignedByteType);
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

interface Grid {
  pos: Float32Array;
  uv: Float32Array;
  nc: number;
  nr: number;
}

/** Positions and texture coordinates for every grid point of a level at a given step. */
function gridPoints(map: Heightmap, step: number): Grid {
  const { cols, rows } = map.level;
  const nc = Math.floor((cols - 1) / step) + 1;
  const nr = Math.floor((rows - 1) / step) + 1;
  const pos = new Float32Array(nc * nr * 3);
  const uv = new Float32Array(nc * nr * 2);
  for (let j = 0; j < nr; j++) {
    for (let i = 0; i < nc; i++) {
      const c = i * step;
      const r = j * step;
      const x = map.xAt(c);
      const z = map.zAt(r);
      const k = j * nc + i;
      pos.set([x, map.heights[r * cols + c] - curvatureDrop(x, z), z], k * 3);
      uv.set([(c + 0.5) / cols, (r + 0.5) / rows], k * 2);
    }
  }
  return { pos, uv, nc, nr };
}

interface CellFilter {
  /** Culling frustum (wider than the real one, so off-frame shadow casters stay). */
  frustum: Frustum;
  /** The next finer level, whose rectangle becomes a hole in this one. */
  finer: Heightmap | null;
  /** How far inside the finer rectangle a cell must lie to be dropped (overlap, so no crack shows). */
  inset: number;
}

function blockVisible(
  g: Grid,
  i0: number,
  j0: number,
  i1: number,
  j1: number,
  f: CellFilter,
): boolean {
  const box = new Box3();
  const p = new Vector3();
  for (const j of [j0, j1])
    for (const i of [i0, i1]) box.expandByPoint(p.fromArray(g.pos, (j * g.nc + i) * 3));
  // Heights inside the block can exceed its corners; pad generously for butte tops.
  box.min.y -= 60;
  box.max.y += 500;
  return f.frustum.intersectsBox(box);
}

function inHole(g: Grid, k: number, f: CellFilter): boolean {
  return f.finer !== null && f.finer.contains(g.pos[k * 3], g.pos[k * 3 + 2], f.inset);
}

function blockIndices(
  g: Grid,
  i0: number,
  j0: number,
  i1: number,
  j1: number,
  f: CellFilter,
  out: number[],
): void {
  for (let j = j0; j < j1; j++) {
    for (let i = i0; i < i1; i++) {
      const a = j * g.nc + i;
      const c = a + g.nc;
      if (inHole(g, a, f) && inHole(g, a + 1, f) && inHole(g, c, f) && inHole(g, c + 1, f))
        continue;
      out.push(a, c, a + 1, a + 1, c, c + 1);
    }
  }
}

/** Two triangles per kept cell, for blocks inside the culling frustum. */
function cellIndices(g: Grid, f: CellFilter): Uint32Array {
  const out: number[] = [];
  for (let j0 = 0; j0 < g.nr - 1; j0 += BLOCK) {
    for (let i0 = 0; i0 < g.nc - 1; i0 += BLOCK) {
      const i1 = Math.min(g.nc - 1, i0 + BLOCK);
      const j1 = Math.min(g.nr - 1, j0 + BLOCK);
      if (blockVisible(g, i0, j0, i1, j1, f)) blockIndices(g, i0, j0, i1, j1, f, out);
    }
  }
  return new Uint32Array(out);
}

function levelGeometry(
  map: Heightmap,
  step: number,
  frustum: Frustum,
  finer: Heightmap | null,
): BufferGeometry {
  const g = gridPoints(map, step);
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(g.pos, 3));
  geo.setAttribute("uv", new BufferAttribute(g.uv, 2));
  const inset = Math.max(map.cellX, map.cellZ) * step;
  geo.setIndex(new BufferAttribute(cellIndices(g, { frustum, finer, inset }), 1));
  geo.computeBoundingSphere();
  return geo;
}

/** A wide culling frustum from the fixed camera: wider than any card aspect, deeper than the far level. */
function cullingFrustum(camera: PerspectiveCamera): Frustum {
  const wide = camera.clone();
  wide.fov = 34;
  wide.aspect = 2;
  wide.near = 1;
  wide.far = 400_000;
  wide.updateProjectionMatrix();
  wide.updateMatrixWorld(true);
  return new Frustum().setFromProjectionMatrix(
    new Matrix4().multiplyMatrices(wide.projectionMatrix, wide.matrixWorldInverse),
  );
}

export class Terrain {
  readonly group = new Group();
  readonly uniforms: TerrainUniforms = terrainUniforms();
  private readonly maps: readonly Heightmap[];
  private readonly textures: DataTexture[];
  private readonly materials: MeshLambertMaterial[];
  private readonly meshes: Mesh[] = [];
  private frustum: Frustum | null = null;
  private step = 0;

  /** `maps` finest first (detail, near, mid, far). */
  constructor(maps: readonly Heightmap[]) {
    this.maps = maps;
    this.textures = maps.map(normalTexture);
    this.materials = this.textures.map((t) => terrainMaterial(t, this.uniforms));
  }

  /** Ground height at world (x, z) from the finest level that covers it (no curvature drop). */
  heightAt(x: number, z: number): number {
    const map = this.maps.find((m) => m.contains(x, z)) ?? this.maps[this.maps.length - 1];
    return map.heightAt(x, z);
  }

  /**
   * Builds (or rebuilds) the meshes. `step` is the grid step of the fine levels (1 = every sample); coarse levels
   * always use every sample. Requires: the camera already sits at its final pose (it fixes the culling wedge).
   */
  build(camera: PerspectiveCamera, step: number): void {
    this.frustum ??= cullingFrustum(camera);
    if (step === this.step) return;
    this.step = step;
    for (const mesh of this.meshes.splice(0)) {
      mesh.geometry.dispose();
      this.group.remove(mesh);
    }
    this.maps.forEach((map, i) => {
      // Only the fine levels thin out on cheaper tiers; their per-pixel normals keep the shading crisp.
      const fine = Math.max(map.cellX, map.cellZ) < FINE_CELL;
      const geo = levelGeometry(
        map,
        fine ? step : 1,
        this.frustum as Frustum,
        this.maps[i - 1] ?? null,
      );
      const mesh = new Mesh(geo, this.materials[i]);
      // The far level sits beyond any shadow the sun casts into the frame.
      const last = i === this.maps.length - 1;
      // On the cheapest tier only the fine levels cast shadows (the buttes and the near rims).
      mesh.castShadow = !last && (fine || step < 3);
      mesh.receiveShadow = !last;
      mesh.matrixAutoUpdate = false;
      this.meshes.push(mesh);
      this.group.add(mesh);
    });
  }

  /** Cloud shadows: `coverage` 0..1 and a drift in meters. */
  setClouds(coverage: number, driftX: number, driftZ: number): void {
    this.uniforms.uCloud.value = coverage;
    this.uniforms.uCloudOffset.value.set(driftX, driftZ);
  }

  dispose(): void {
    for (const mesh of this.meshes) mesh.geometry.dispose();
    for (const m of this.materials) m.dispose();
    for (const t of this.textures) t.dispose();
  }
}

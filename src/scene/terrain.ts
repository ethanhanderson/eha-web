// The desert basin seen from a high ridge: a wide valley floor with a dry wash, eroded mesas in the middle
// distance and a ridged mountain range at the horizon. Heights and colors are procedural (no textures);
// the grid is shaped like the camera's view, so detail sits where the eye looks.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  OctahedronGeometry,
  type WebGLProgramParametersWithUniforms,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { mixHex } from "./cycle.ts";
import { type Frame, type Part, seeded, smoothstep } from "./frame.ts";

/** Near and far edge of the terrain (z, meters). The camera stands near z = 900 and looks toward -z. */
const Z_NEAR = 700;
const Z_FAR = -6200;

// --- noise -----------------------------------------------------------------------------------------

function hash2(x: number, y: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function valueNoise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x: number, y: number, octaves: number): number {
  let sum = 0;
  let amp = 0.5;
  let f = 1;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise(x * f, y * f);
    f *= 2.03;
    amp *= 0.5;
  }
  return sum;
}

/** Ridged noise: sharp crests and soft valleys, the shape of eroded desert ranges. */
function ridged(x: number, y: number, octaves: number): number {
  let sum = 0;
  let amp = 0.55;
  let f = 1;
  let weight = 1;
  for (let i = 0; i < octaves; i++) {
    const r = 1 - Math.abs(valueNoise(x * f, y * f) * 2 - 1);
    const s = r * r * weight;
    sum += s * amp;
    weight = Math.min(1, s * 1.6);
    f *= 2.1;
    amp *= 0.5;
  }
  return sum;
}

// --- landforms ----------------------------------------------------------------------------------------

interface MesaSpot {
  x: number;
  z: number;
  r: number;
  h: number;
}

// Mesas and buttes in the middle distance, placed so their silhouettes overlap the mountains a little.
const MESAS: readonly MesaSpot[] = [
  { x: -1150, z: -2500, r: 330, h: 115 },
  { x: -330, z: -3350, r: 240, h: 165 },
  { x: 700, z: -2750, r: 380, h: 95 },
  { x: 150, z: -2250, r: 70, h: 125 },
  { x: 1650, z: -3600, r: 300, h: 150 },
  { x: -2200, z: -3900, r: 480, h: 135 },
  { x: -620, z: -2150, r: 45, h: 80 },
];

/** Center line of the dry wash, winding toward the camera. */
function washX(z: number): number {
  return 180 * Math.sin(z / 620) + 90 * Math.sin(z / 230 + 1.3) - 120;
}

function washDepth(x: number, z: number): number {
  const d = (x - washX(z)) / 18;
  // The wash drains the near basin only; it fades out before the mesas.
  return 3 * Math.exp(-d * d) * smoothstep(-2000, -1400, z);
}

function mesaDistance(spot: MesaSpot, x: number, z: number): number {
  return Math.hypot(x - spot.x, (z - spot.z) * 1.4);
}

/** Mesa height at a point: a talus apron, then a near-vertical wall up to a flat cap with a ragged edge. */
function oneMesa(spot: MesaSpot, x: number, z: number): number {
  const d = mesaDistance(spot, x, z);
  if (d > spot.r * 2) return 0;
  const ragged = (fbm(x * 0.006, z * 0.006, 3) - 0.5) * spot.r * 0.55;
  const top = smoothstep(spot.r + 45, spot.r - 25, d + ragged);
  // A lower bench around the cap, as on real stepped buttes, and a talus apron below it.
  const bench = smoothstep(spot.r * 1.35 + 40, spot.r * 1.35 - 20, d + ragged * 1.3) * 0.55;
  const apron = smoothstep(spot.r * 1.9, spot.r * 1.2, d) * 0.18;
  return spot.h * Math.max(apron, bench, top);
}

function mesaHeight(x: number, z: number): number {
  let h = 0;
  for (const spot of MESAS) h = Math.max(h, oneMesa(spot, x, z));
  return h;
}

function mountainHeight(x: number, z: number): number {
  const far = smoothstep(-3800, -5200, z);
  const side = smoothstep(2400, 3800, Math.abs(x)) * smoothstep(-500, -3000, z);
  const range = Math.max(far, side * 0.6);
  if (range <= 0) return 0;
  // Warp the domain so ridges wander instead of repeating; the broad term sets uneven peak heights.
  const wx = x + (fbm(x * 0.0004, z * 0.0004, 2) - 0.5) * 1800;
  const wz = z + (fbm(x * 0.0004 + 9, z * 0.0004, 2) - 0.5) * 1800;
  const broad = 0.35 + 0.9 * fbm(x * 0.00025 + 2, z * 0.00025, 2);
  return range * broad * (80 + 520 * ridged(wx * 0.0006 + 7.3, wz * 0.0006, 6));
}

/** Terrain height (m) at a ground point. */
export function heightAt(x: number, z: number): number {
  const floor = (fbm(x * 0.0025, z * 0.0025, 4) - 0.5) * 14 + (-z / 6000) * 40;
  return floor + mesaHeight(x, z) + mountainHeight(x, z) - washDepth(x, z);
}

// --- geometry -------------------------------------------------------------------------------------------

/** Half width of the grid at depth z: it widens with distance like the camera's view (plus a margin). */
function halfWidth(z: number): number {
  return 700 + (Z_NEAR - z) * 0.55;
}

const SAND = 0xc9a27a;
const SAND_LIGHT = 0xdcbf98;
const PAVEMENT = 0x9c7b5c;
const WASH = 0xe6d2b0;
const CLIFF = 0x8e4e34;
const RANGE = 0x7d5f52;
const STRATA = [0xa85d3c, 0xc98f62, 0x8a4a32, 0xb7754c];

function groundColor(x: number, z: number, y: number, slope: number): number {
  const patch = fbm(x * 0.004 + 3, z * 0.004, 3);
  let c = mixHex(PAVEMENT, SAND_LIGHT, smoothstep(0.3, 0.7, patch));
  c = mixHex(c, SAND, 0.4);
  c = mixHex(c, WASH, smoothstep(1, 2.8, washDepth(x, z)) * 0.55);
  // Horizontal rock layers on the mesas, banded by height like real sandstone strata.
  const band = STRATA[Math.floor(Math.max(0, y) / 22) % STRATA.length];
  c = mixHex(c, band, smoothstep(25, 45, mesaHeight(x, z)) * 0.85);
  c = mixHex(c, CLIFF, smoothstep(0.45, 0.8, slope) * 0.7);
  return mixHex(c, RANGE, smoothstep(60, 260, mountainHeight(x, z)));
}

/** Builds a view-shaped grid: rows packed toward the camera, columns spread to the view's width. */
export function terrainGeometry(grid: number): BufferGeometry {
  const pos = new Float32Array(grid * grid * 3);
  for (let r = 0; r < grid; r++) {
    // Power curve: more rows near the camera, where each row covers more pixels.
    const z = Z_NEAR + (Z_FAR - Z_NEAR) * Math.pow(r / (grid - 1), 1.7);
    const w = halfWidth(z);
    for (let c = 0; c < grid; c++) {
      const x = (c / (grid - 1) - 0.5) * 2 * w;
      const i = (r * grid + c) * 3;
      pos[i] = x;
      pos[i + 1] = heightAt(x, z);
      pos[i + 2] = z;
    }
  }
  const index: number[] = [];
  for (let r = 0; r < grid - 1; r++) {
    for (let c = 0; c < grid - 1; c++) {
      const a = r * grid + c;
      index.push(a, a + 1, a + grid, a + 1, a + grid + 1, a + grid);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  paint(geo);
  return geo;
}

function paint(geo: BufferGeometry): void {
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const color = new Color();
  for (let i = 0; i < pos.count; i++) {
    const slope = 1 - nrm.getY(i);
    color.setHex(groundColor(pos.getX(i), pos.getZ(i), pos.getY(i), slope));
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  geo.setAttribute("color", new BufferAttribute(colors, 3));
}

// --- cloud shadows ------------------------------------------------------------------------------------

interface CloudUniforms {
  uCloudShadow: { value: number };
  uCloudTime: { value: number };
}

const CLOUD_FRAG = /* glsl */ `
uniform float uCloudShadow;
uniform float uCloudTime;
varying vec2 vGround;
float cHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float cNoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(cHash(i), cHash(i + vec2(1.0, 0.0)), u.x),
             mix(cHash(i + vec2(0.0, 1.0)), cHash(i + vec2(1.0)), u.x), u.y);
}
float cloudShade(vec2 p) {
  float n = cNoise(p) * 0.55 + cNoise(p * 2.1 + 3.7) * 0.3 + cNoise(p * 4.3 + 9.1) * 0.15;
  return smoothstep(0.48, 0.68, n);
}
`;

/** Adds drifting cloud shadows to the ground: a noise mask that dims direct light only. */
function patchCloudShadows(material: MeshStandardMaterial, uniforms: CloudUniforms): void {
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uCloudShadow = uniforms.uCloudShadow;
    shader.uniforms.uCloudTime = uniforms.uCloudTime;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vGround;")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvGround = (modelMatrix * vec4(transformed, 1.0)).xz;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${CLOUD_FRAG}`)
      .replace(
        "#include <lights_fragment_end>",
        `#include <lights_fragment_end>
        // Clouds drift slowly to the north-west; the shadow dims only direct sun, so shade stays soft.
        vec2 cUv = vGround * 0.0011 + vec2(uCloudTime * 0.004, uCloudTime * 0.0015);
        float cShade = uCloudShadow * cloudShade(cUv);
        reflectedLight.directDiffuse *= 1.0 - cShade * 0.7;
        reflectedLight.directSpecular *= 1.0 - cShade * 0.7;`,
      );
  };
}

// --- vegetation ---------------------------------------------------------------------------------------

const BUSHES = 5000;
const SAGUAROS = 350;

function saguaroGeometry(): BufferGeometry {
  const trunk = new CylinderGeometry(0.35, 0.45, 11, 6);
  trunk.translate(0, 5.5, 0);
  const armA = new CylinderGeometry(0.28, 0.28, 3.4, 5);
  armA.translate(1.0, 6.5, 0);
  const armB = new CylinderGeometry(0.26, 0.26, 2.6, 5);
  armB.translate(-0.9, 7.6, 0);
  const merged = mergeGeometries([trunk, armA, armB]);
  trunk.dispose();
  armA.dispose();
  armB.dispose();
  if (!merged) throw new Error("saguaro merge failed");
  return merged;
}

/** True where a plant can grow: the open valley floor, not mesa tops, cliffs or the wash bed. */
function plantable(x: number, z: number): boolean {
  return mesaHeight(x, z) < 6 && mountainHeight(x, z) < 15 && washDepth(x, z) < 0.8;
}

function scatter(mesh: InstancedMesh, seed: number, size: readonly [number, number]): void {
  const rand = seeded(seed);
  const dummy = new Object3D();
  const count = mesh.instanceMatrix.count;
  let placed = 0;
  for (let tries = 0; placed < count && tries < count * 4; tries++) {
    // Denser toward the camera (a product of two uniform numbers), where single plants can be seen.
    const z = -120 + (-3200 + 120) * rand() * rand();
    const x = (rand() * 2 - 1) * halfWidth(z) * 0.8;
    if (!plantable(x, z)) continue;
    dummy.position.set(x, heightAt(x, z) - 0.2, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    const s = size[0] + rand() * (size[1] - size[0]);
    dummy.scale.set(s, s * (0.55 + rand() * 0.3), s);
    dummy.updateMatrix();
    mesh.setMatrixAt(placed++, dummy.matrix);
  }
  mesh.count = placed;
  mesh.userData.max = placed;
}

function makeVegetation(): InstancedMesh[] {
  const bushes = new InstancedMesh(
    new OctahedronGeometry(1, 0),
    new MeshStandardMaterial({ color: 0x6a6646, roughness: 1 }),
    BUSHES,
  );
  scatter(bushes, 17, [1.2, 2.6]);
  const cacti = new InstancedMesh(
    saguaroGeometry(),
    new MeshStandardMaterial({ color: 0x4c5c3a, roughness: 0.9 }),
    SAGUAROS,
  );
  scatter(cacti, 29, [0.8, 1.2]);
  for (const m of [bushes, cacti]) {
    m.castShadow = true;
    m.receiveShadow = true;
  }
  return [bushes, cacti];
}

// --- part ---------------------------------------------------------------------------------------------

export class Terrain implements Part {
  readonly group = new Group();
  private readonly ground: Mesh<BufferGeometry, MeshStandardMaterial>;
  private readonly plants: InstancedMesh[];
  private readonly clouds: CloudUniforms = {
    uCloudShadow: { value: 0 },
    uCloudTime: { value: 0 },
  };
  private grid: number;

  constructor(grid: number) {
    this.grid = grid;
    const material = new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.96,
      metalness: 0,
    });
    patchCloudShadows(material, this.clouds);
    this.ground = new Mesh(terrainGeometry(grid), material);
    this.ground.castShadow = true;
    this.ground.receiveShadow = true;
    this.plants = makeVegetation();
    this.group.add(this.ground, ...this.plants);
  }

  /** Rebuilds the ground at a new grid size and thins the plants (quality tiers). */
  setDetail(grid: number, detail: number): void {
    if (grid !== this.grid) {
      this.grid = grid;
      const old = this.ground.geometry;
      this.ground.geometry = terrainGeometry(grid);
      old.dispose();
    }
    for (const p of this.plants) p.count = Math.floor((p.userData.max as number) * detail);
  }

  update(frame: Frame): void {
    const { weather, weatherAmount } = frame.sky;
    const shadowing = weather === "clouds" ? 1 : weather === "rain" ? 0.8 : 0;
    this.clouds.uCloudShadow.value = shadowing * weatherAmount;
    this.clouds.uCloudTime.value = frame.t;
  }
}

// The sky: three's physical Sky (Rayleigh and Mie scattering, with its own drifting cloud layer) by day,
// plus an additive night layer (deep blue glow, the moon) and a fixed star field.
import {
  AdditiveBlending,
  BackSide,
  BufferGeometry,
  Color,
  CustomBlending,
  Float32BufferAttribute,
  Group,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  Points,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import { Sky as PhysicalSky } from "three/addons/objects/Sky.js";
import type { Weather } from "./cycle.ts";
import { type Frame, type Part, seeded, smoothstep } from "./frame.ts";

const SKY_SCALE = 20_000;
const NIGHT_RADIUS = 9_000;
const STAR_COUNT = 1_400;

interface SkyLook {
  turbidity: number;
  rayleigh: number;
  mie: number;
  coverage: number;
  density: number;
  /** 0..1 opacity of the weather veil (an overcast deck or a dust pall). */
  veil: number;
  /** 0..1 how far the veil reaches down to the horizon. */
  veilLow: number;
}

// Clear desert air: low turbidity, a few thin clouds. Events thicken the air or the cloud deck.
const LOOKS: Record<Weather, SkyLook> = {
  clear: {
    turbidity: 2.4,
    rayleigh: 1.1,
    mie: 0.0028,
    coverage: 0.12,
    density: 0.3,
    veil: 0,
    veilLow: 0,
  },
  clouds: {
    turbidity: 3,
    rayleigh: 1.2,
    mie: 0.004,
    coverage: 0.55,
    density: 0.6,
    veil: 0.2,
    veilLow: 0,
  },
  rain: {
    turbidity: 4,
    rayleigh: 1.3,
    mie: 0.006,
    coverage: 0.7,
    density: 0.85,
    veil: 0.8,
    veilLow: 0.35,
  },
  dust: { turbidity: 9, rayleigh: 2, mie: 0.015, coverage: 0, density: 0.3, veil: 0.6, veilLow: 1 },
};

const NIGHT_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
}`;

// Night glow, the moon and a weather veil over the physical sky. Values are linear HDR radiance.
// Output is premultiplied: the veil covers the sky below it (alpha), glow and moon add on top.
const NIGHT_FRAG = /* glsl */ `
uniform float uNight;
uniform float uMoonVis;
uniform vec3 uMoonDir;
uniform vec3 uVeilColor;
uniform float uVeil;
uniform float uVeilLow;
uniform float uTwilight;
uniform vec3 uSunDir;
varying vec3 vDir;
void main() {
  vec3 dir = normalize(vDir);
  float h = clamp(dir.y, 0.0, 1.0);
  vec3 glow = mix(vec3(0.020, 0.028, 0.050), vec3(0.004, 0.007, 0.018), pow(h, 0.5));
  float ang = acos(clamp(dot(dir, uMoonDir), -1.0, 1.0));
  float disc = 1.0 - smoothstep(0.0085, 0.0095, ang);
  float halo = exp(-ang * 40.0) * 0.08;
  vec3 moon = vec3(1.4, 1.35, 1.2) * disc + vec3(0.25, 0.3, 0.42) * halo;
  // Civil and nautical twilight: the physical sky goes dark as soon as the sun sets, but the real sky keeps
  // a warm band on the sun's side and a blue dome for half an hour. Strongest low and toward the sun.
  vec2 sunXZ = normalize(uSunDir.xz + vec2(1e-4));
  float toward = max(dot(normalize(dir.xz + vec2(1e-4)), sunXZ), 0.0);
  float band = exp(-max(dir.y, 0.0) * 9.0);
  vec3 twilight = vec3(0.55, 0.24, 0.1) * band * (0.25 + 0.75 * pow(toward, 3.0))
    + vec3(0.07, 0.1, 0.2) * (1.0 - band * 0.5);
  // The deck is thickest overhead and thins toward the horizon, where a bright band of clear air remains.
  float veil = uVeil * mix(smoothstep(-0.02, 0.25, dir.y), 1.0, uVeilLow);
  vec3 add = glow * uNight + twilight * uTwilight + moon * uMoonVis * (1.0 - veil);
  gl_FragColor = vec4(uVeilColor * veil + add, veil);
}`;

const STAR_VERT = /* glsl */ `
attribute float aSize;
attribute float aBright;
uniform float uPixelRatio;
varying float vBright;
void main() {
  vBright = aBright;
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
  gl_PointSize = aSize * uPixelRatio;
}`;

const STAR_FRAG = /* glsl */ `
uniform float uOpacity;
varying float vBright;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = 1.0 - smoothstep(0.2, 0.5, d);
  gl_FragColor = vec4(vec3(0.9, 0.93, 1.0) * vBright * a * uOpacity, 1.0);
}`;

function starGeometry(): BufferGeometry {
  const rand = seeded(71);
  const pos: number[] = [];
  const size: number[] = [];
  const bright: number[] = [];
  for (let i = 0; i < STAR_COUNT; i++) {
    const y = 0.02 + rand() * 0.98;
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(1 - y * y);
    const d = NIGHT_RADIUS * 0.95;
    pos.push(Math.cos(a) * r * d, y * d, Math.sin(a) * r * d);
    // Many faint stars and a few bright ones, like a real sky away from city lights.
    const m = Math.pow(rand(), 6);
    size.push(1.2 + m * 2.2);
    // Capped below the halation threshold at night exposure, so stars stay points, not glowing squares.
    bright.push(0.2 + m * 1.1);
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
  geo.setAttribute("aSize", new Float32BufferAttribute(size, 1));
  geo.setAttribute("aBright", new Float32BufferAttribute(bright, 1));
  return geo;
}

function mixLook(target: SkyLook, from: SkyLook, to: SkyLook, k: number): void {
  target.turbidity = from.turbidity + (to.turbidity - from.turbidity) * k;
  target.rayleigh = from.rayleigh + (to.rayleigh - from.rayleigh) * k;
  target.mie = from.mie + (to.mie - from.mie) * k;
  target.coverage = from.coverage + (to.coverage - from.coverage) * k;
  target.density = from.density + (to.density - from.density) * k;
  target.veil = from.veil + (to.veil - from.veil) * k;
  target.veilLow = from.veilLow + (to.veilLow - from.veilLow) * k;
}

export class Sky implements Part {
  readonly group = new Group();
  private readonly physical = new PhysicalSky();
  private readonly night: ShaderMaterial;
  private readonly stars: ShaderMaterial;
  private readonly starPoints: Points;
  private readonly look: SkyLook = { ...LOOKS.clear };

  constructor() {
    this.physical.scale.setScalar(SKY_SCALE);
    this.physical.material.uniforms.mieDirectionalG.value = 0.76;
    this.physical.material.uniforms.cloudElevation.value = 0.55;
    this.night = new ShaderMaterial({
      vertexShader: NIGHT_VERT,
      fragmentShader: NIGHT_FRAG,
      side: BackSide,
      depthWrite: false,
      transparent: true,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
      uniforms: {
        uVeilColor: { value: new Color() },
        uVeil: { value: 0 },
        uTwilight: { value: 0 },
        uSunDir: { value: new Vector3(0, 1, 0) },
        uVeilLow: { value: 0 },
        uNight: { value: 0 },
        uMoonVis: { value: 0 },
        uMoonDir: { value: new Vector3(0, 1, 0) },
      },
    });
    const nightDome = new Mesh(new SphereGeometry(NIGHT_RADIUS, 32, 16), this.night);
    nightDome.renderOrder = 1;
    this.stars = new ShaderMaterial({
      vertexShader: STAR_VERT,
      fragmentShader: STAR_FRAG,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uPixelRatio: { value: 1 }, uOpacity: { value: 0 } },
    });
    this.starPoints = new Points(starGeometry(), this.stars);
    this.starPoints.renderOrder = 2;
    for (const m of [this.physical, nightDome, this.starPoints]) m.frustumCulled = false;
    this.group.add(this.physical, nightDome, this.starPoints);
  }

  setPixelRatio(ratio: number): void {
    this.stars.uniforms.uPixelRatio.value = ratio;
  }

  /** Draws only a share of the stars (quality tiers). The faint ones go first: they are listed in random order. */
  setDetail(detail: number): void {
    this.starPoints.geometry.setDrawRange(0, Math.round(STAR_COUNT * (0.4 + 0.6 * detail)));
  }

  update(frame: Frame): void {
    const { sky } = frame;
    mixLook(this.look, LOOKS.clear, LOOKS[sky.weather], sky.weatherAmount);
    const u = this.physical.material.uniforms;
    u.sunPosition.value.copy(frame.sunDir);
    u.turbidity.value = this.look.turbidity;
    u.rayleigh.value = this.look.rayleigh;
    u.mieCoefficient.value = this.look.mie;
    u.cloudCoverage.value = this.look.coverage;
    u.cloudDensity.value = this.look.density;
    u.time.value = frame.t;
    const n = this.night.uniforms;
    n.uVeil.value = this.look.veil;
    n.uVeilLow.value = this.look.veilLow;
    const deck = sky.weather === "dust" ? 0xb08a64 : 0x8a9098;
    (n.uVeilColor.value as Color)
      .setHex(deck)
      .multiplyScalar(0.01 + (sky.weather === "dust" ? 1.2 : 0.55) * sky.ambient);
    n.uNight.value = sky.stars;
    // Peaks a few degrees below the horizon and fades out by about -12 degrees (dark night).
    const y = frame.sunDir.y;
    n.uTwilight.value =
      smoothstep(-0.21, -0.05, y) * (1 - smoothstep(-0.02, 0.06, y)) * (1 - this.look.veil);
    (n.uSunDir.value as Vector3).copy(frame.sunDir);
    (n.uMoonDir.value as Vector3).copy(frame.moonDir);
    const covered = sky.weather === "clear" ? 0 : sky.weatherAmount * 0.8;
    n.uMoonVis.value = smoothstep(-0.02, 0.03, frame.moonDir.y) * sky.stars * (1 - covered);
    this.stars.uniforms.uOpacity.value = sky.stars * (1 - covered);
  }
}

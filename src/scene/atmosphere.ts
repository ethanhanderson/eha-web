// Sky, sun, moon, stars and aerial perspective from @takram/three-atmosphere (Bruneton's precomputed
// atmospheric scattering). The precomputed tables are generated on the GPU at startup (no download).
// Lighting is "light-source" style: the sun's transmitted color drives a shadow-casting directional light, the
// sky's irradiance drives a light probe, and the aerial perspective effect adds transmittance and in-scatter
// by depth. The moon gets its own (unshadowed) light; a faint night fill keeps a moonless basin readable.
import { addTwinkle } from "./twinkle.ts";
import {
  AerialPerspectiveEffect,
  getECIToECEFRotationMatrix,
  type PrecomputedTextures,
  PrecomputedTexturesGenerator,
  SkyLightProbe,
  SkyMaterial,
  StarsGeometry,
  StarsMaterial,
  SunDirectionalLight,
} from "@takram/three-atmosphere";
import {
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Matrix3,
  Matrix4,
  Mesh,
  type PerspectiveCamera,
  PlaneGeometry,
  Points,
  Vector3,
  type WebGLRenderer,
} from "three";
import { celestialDirections, ecefToWorldRotation, siteFrame } from "./site.ts";

/** Moonlight relative to sunlight. Physically about 2.5e-6 at full moon; the film is pushed hard at night,
 *  so the moon is lifted to read as a bright moonlit night, not as day. */
const MOON_RELATIVE = 0.0011;
/** Share of the modeled aerial perspective (transmittance and in-scatter) applied over the terrain. */
const HAZE = 0.6;

const scratch = new Color();

/** `c * k` in a shared scratch color (valid until the next call). */
function scaled(c: Color, k: number): Color {
  return scratch.copy(c).multiplyScalar(k);
}

function smoothstep(a: number, b: number, x: number): number {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
}

/** Sun and moon directions for one instant, in world and ECEF space. */
export interface Celestial {
  sun: Vector3;
  moon: Vector3;
  sunECEF: Vector3;
  moonECEF: Vector3;
}

export class Atmosphere {
  readonly group = new Group();
  readonly aerial: AerialPerspectiveEffect;
  readonly sun = new SunDirectionalLight({ distance: 30_000 });
  readonly frame: Matrix4 = siteFrame();
  readonly dirs: Celestial = {
    sun: new Vector3(),
    moon: new Vector3(),
    sunECEF: new Vector3(),
    moonECEF: new Vector3(),
  };
  private readonly rotation: Matrix3 = ecefToWorldRotation(this.frame);
  private readonly skyMaterial = new SkyMaterial();
  private readonly skyMesh: Mesh;
  private readonly probe = new SkyLightProbe();
  private readonly moon = new DirectionalLight(0xc8d4ff, 0);
  private readonly fill = new HemisphereLight(0x5a6c9a, 0x2a2018, 0);
  private stars: Points | null = null;
  private readonly starsMaterial = new StarsMaterial({
    background: true,
    // Large enough for the round falloff in twinkle.ts to read as a soft spot, not a single pixel.
    pointSize: 2.6,
    // Film at night sees more stars than the eye at dusk: brighter than the catalog's naked-eye scale.
    intensity: 9,
  });
  private generator: PrecomputedTexturesGenerator | null = null;
  private readonly starsMatrix = new Matrix4();
  /** Scintillation uniforms patched into the stars shader (see twinkle.ts). */
  private readonly twinkle = addTwinkle(this.starsMaterial);

  constructor(camera: PerspectiveCamera, focus: Vector3) {
    this.aerial = new AerialPerspectiveEffect(camera, {
      correctGeometricError: false,
      sky: false,
      sunLight: false,
      skyLight: false,
    });
    for (const target of [
      this.aerial,
      this.skyMaterial,
      this.sun,
      this.probe,
      this.starsMaterial,
    ]) {
      target.worldToECEFMatrix.copy(this.frame);
    }
    // Desert air is cleaner than the model's mid-latitude average: apply part of the haze over the terrain.
    // The sky itself is drawn by SkyMaterial and passes through unchanged.
    this.aerial.blendMode.opacity.value = HAZE;
    this.skyMaterial.groundAlbedo.set(0x6b4a36);
    this.skyMesh = new Mesh(new PlaneGeometry(2, 2), this.skyMaterial);
    this.skyMesh.frustumCulled = false;
    this.sun.target.position.copy(focus);
    this.probe.position.copy(focus);
    this.moon.target.position.copy(focus);
    this.group.add(
      this.skyMesh,
      this.sun,
      this.sun.target,
      this.probe,
      this.moon,
      this.moon.target,
      this.fill,
    );
  }

  /**
   * Generates the scattering tables on the GPU and loads the star catalog (91 kB). Resolves when ready.
   * `higherOrder` is needed only by volumetric clouds.
   */
  async init(
    renderer: WebGLRenderer,
    starsUrl: string,
    higherOrder: boolean,
    signal: AbortSignal,
  ): Promise<void> {
    const starsData = fetch(starsUrl, { signal }).then((r) => (r.ok ? r.arrayBuffer() : null));
    this.generator = new PrecomputedTexturesGenerator(renderer, {
      higherOrderScattering: higherOrder,
    });
    this.setTextures(await this.generator.update());
    const data = await starsData;
    if (data && !signal.aborted) {
      this.stars = new Points(new StarsGeometry(data), this.starsMaterial);
      this.stars.frustumCulled = false;
      // Stars must not write depth: post effects treat a pixel at full depth as sky. Written at the far plane,
      // star pixels read as "terrain at 100 km", so the aerial perspective reddened them and the night-sky glow
      // skipped them (orange or dark dots). Depth testing still hides them behind the terrain.
      this.starsMaterial.depthWrite = false;
      this.stars.renderOrder = 1;
      this.stars.matrixAutoUpdate = false;
      this.group.add(this.stars);
    }
  }

  /** The generated tables, for the clouds effect. */
  get textures(): PrecomputedTextures | null {
    return this.generator?.textures ?? null;
  }

  private setTextures(textures: PrecomputedTextures): void {
    Object.assign(this.aerial, textures);
    Object.assign(this.skyMaterial, textures);
    Object.assign(this.starsMaterial, textures);
    this.sun.transmittanceTexture = textures.transmittanceTexture;
    this.probe.irradianceTexture = textures.irradianceTexture;
  }

  /**
   * Moves sun, moon and stars to `date`. `dim` (0..1) is how much direct light the weather takes away.
   * Returns the sun altitude in degrees.
   */
  update(date: Date, dim: number): number {
    const d = this.dirs;
    celestialDirections(date, this.rotation, d);
    for (const target of [
      this.aerial,
      this.skyMaterial,
      this.sun,
      this.probe,
      this.starsMaterial,
    ]) {
      target.sunDirection.copy(d.sunECEF);
    }
    this.aerial.moonDirection.copy(d.moonECEF);
    this.skyMaterial.moonDirection.copy(d.moonECEF);
    this.sun.update();
    this.probe.update();
    const sunUp = smoothstep(-0.02, 0.03, d.sun.y);
    this.sun.intensity = sunUp * (1 - dim);
    this.updateMoon(sunUp, dim);
    this.updateStars(date);
    return (Math.asin(Math.min(1, Math.max(-1, d.sun.y))) * 180) / Math.PI;
  }

  /** Moonlight follows the real moon: its height and phase (lit fraction from the sun-moon angle). */
  private updateMoon(sunUp: number, dim: number): void {
    const d = this.dirs;
    const phase = (1 - d.sunECEF.dot(d.moonECEF)) / 2;
    const up = smoothstep(0, 0.25, d.moon.y);
    this.moon.position.copy(this.moon.target.position).addScaledVector(d.moon, 30_000);
    this.moon.intensity = MOON_RELATIVE * phase * up * (1 - sunUp) * (1 - dim * 0.8);
    // Starlight and airglow: enough to read the skyline and the butte shapes on a moonless night.
    this.fill.intensity = 0.0025 * (1 - sunUp);
  }

  /**
   * Drives twinkling: `seconds` is real time (scintillation runs at real speed even though the sky runs at 10×),
   * `amount` 0..1 (0 holds the stars steady, e.g. for a reduced-motion still frame).
   */
  setTwinkle(seconds: number, amount: number): void {
    this.twinkle.time.value = seconds;
    this.twinkle.amount.value = amount;
  }

  private updateStars(date: Date): void {
    if (!this.stars) return;
    // Stars are cataloged in an inertial frame; rotate them to ECEF for `date`, then into world space.
    const eciToEcef = getECIToECEFRotationMatrix(date, this.starsMatrix);
    const ecefToWorld = new Matrix4().setFromMatrix3(this.rotation);
    this.stars.matrix.multiplyMatrices(ecefToWorld, eciToEcef);
    this.stars.matrixWorldNeedsUpdate = true;
  }

  /** Radiance of a white, level surface lit by the sun (and moon) and by the sky right now, for weather colors. */
  measure(direct: Color, sky: Color): void {
    const d = this.dirs;
    direct
      .copy(this.sun.color)
      .multiplyScalar((this.sun.intensity * Math.max(0, d.sun.y)) / Math.PI);
    direct.add(scaled(this.moon.color, (this.moon.intensity * Math.max(0, d.moon.y)) / Math.PI));
    // The probe's first spherical-harmonic band is the sky's mean irradiance (three.js: 0.886227 * L0).
    const c = this.probe.sh.coefficients[0];
    sky.setRGB(c.x, c.y, c.z).multiplyScalar(0.886227 / Math.PI);
    sky.add(scaled(this.fill.color, this.fill.intensity));
  }

  /** Share of the haze applied over the terrain: 0.5 for clean air up to about 0.72 for dusty air. */
  setHaze(share: number): void {
    this.aerial.blendMode.opacity.value = share;
  }

  /** Night sky glow: faint blue airglow after dusk, brighter and bluer under a high, full moon. */
  nightGlow(out: Color): Color {
    const night = 1 - smoothstep(-0.2, -0.05, this.dirs.sun.y);
    out.setRGB(0.3, 0.42, 0.9).multiplyScalar(0.00032 * night);
    return out.add(scaled(new Color(0.45, 0.62, 1), this.moon.intensity * 0.06));
  }

  /** Shadow setup for the sun: an orthographic box that covers the visible basin around `focus`. */
  setShadows(mapSize: number, extent: number): void {
    const light = this.sun;
    light.castShadow = true;
    const cam = light.shadow.camera;
    cam.left = -extent;
    cam.right = extent;
    cam.top = extent;
    cam.bottom = -extent;
    cam.near = 1000;
    cam.far = 70_000;
    cam.updateProjectionMatrix();
    light.shadow.bias = -0.0003;
    light.shadow.normalBias = 6;
    if (light.shadow.mapSize.x !== mapSize) {
      light.shadow.mapSize.set(mapSize, mapSize);
      light.shadow.map?.dispose();
      light.shadow.map = null;
    }
  }

  dispose(): void {
    this.aerial.dispose();
    this.skyMaterial.dispose();
    this.skyMesh.geometry.dispose();
    this.starsMaterial.dispose();
    this.stars?.geometry.dispose();
    this.sun.shadow.dispose();
    this.generator?.dispose();
  }
}

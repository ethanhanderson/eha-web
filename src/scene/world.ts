// Composes the desert: camera, lights, sky, terrain, weather and the film pipeline. Fills one Frame per
// render from `skyInto` and hands it to every part. Owns every GPU resource it creates and disposes them.
import {
  HalfFloatType,
  PerspectiveCamera,
  Scene,
  Vector3,
  type WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { emptySky, skyInto, type WeatherSample } from "./cycle.ts";
import { FilmPass } from "./film.ts";
import type { Frame, Part } from "./frame.ts";
import { Lighting } from "./lighting.ts";
import { disposeTree } from "./materials.ts";
import type { Tier } from "./quality.ts";
import { Sky } from "./sky.ts";
import { Terrain } from "./terrain.ts";
import { RainShaft } from "./weather.ts";

/** A high ridge east of the basin, looking west across it with a long lens. */
const CAMERA_POS = new Vector3(0, 245, 900);
const LOOK_AT = new Vector3(-60, 60, -3200);

export class World {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(22, 1.5, 20, 30_000);
  private readonly lighting = new Lighting();
  private readonly sky = new Sky();
  private readonly terrain: Terrain;
  private readonly shaft = new RainShaft();
  private readonly parts: Part[];
  private readonly composer: EffectComposer;
  private readonly film = new FilmPass();
  private readonly frame: Frame = {
    t: 0,
    sky: emptySky(),
    sunDir: new Vector3(),
    moonDir: new Vector3(),
  };

  constructor(renderer: WebGLRenderer, tier: Tier) {
    this.terrain = new Terrain(tier.terrainGrid);
    this.scene.fog = this.lighting.fog;
    this.scene.add(this.lighting.group, this.sky.group, this.terrain.group, this.shaft.mesh);
    this.parts = [this.lighting, this.sky, this.terrain, this.shaft];
    this.camera.position.copy(CAMERA_POS);
    this.camera.lookAt(LOOK_AT);
    // The scene renders into a half-float target, so highlights above 1 survive for halation and tone mapping.
    const rt = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: tier.samples });
    this.composer = new EffectComposer(renderer, rt);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(this.film);
    this.composer.addPass(new OutputPass());
  }

  /**
   * Moves the scene to a time of day and weather. `t` is real seconds since mount (slow drifts);
   * `grainSeed` changes only while the picture moves.
   */
  update(secondsOfDay: number, weather: WeatherSample, t: number, grainSeed: number): void {
    const f = this.frame;
    f.t = t;
    skyInto(secondsOfDay, weather, f.sky);
    f.sunDir.set(f.sky.sunDir.x, f.sky.sunDir.y, f.sky.sunDir.z);
    f.moonDir.set(f.sky.moonDir.x, f.sky.moonDir.y, f.sky.moonDir.z);
    for (const part of this.parts) part.update(f);
    // Push exposure at night, as a cinematographer would, so the moonlit basin still reads.
    this.film.exposure = 0.4 + (1 - f.sky.light) * 0.35 + f.sky.stars * 1.7;
    this.film.seed = grainSeed;
  }

  /** True while something on screen moves on its own (weather), so the loop renders at film rate. */
  get animating(): boolean {
    return this.frame.sky.weatherAmount > 0;
  }

  render(renderer: WebGLRenderer): void {
    if (this.lighting.shadowDirty) {
      renderer.shadowMap.needsUpdate = true;
      this.lighting.shadowDirty = false;
    }
    this.composer.render();
  }

  /** Fits the camera to the card. Narrow (phone) cards get a slightly wider lens so the mesas still fit. */
  resize(width: number, height: number, pixelRatio: number): void {
    const aspect = width / Math.max(1, height);
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 1 ? 30 : 22;
    this.camera.updateProjectionMatrix();
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(width, height);
    this.sky.setPixelRatio(pixelRatio);
  }

  /** Applies a quality tier to the scene side (shadows, terrain grid, plant and star counts, halation). */
  applyTier(tier: Tier): void {
    this.lighting.setShadows(tier.shadowMapSize, tier.shadowRadius);
    this.terrain.setDetail(tier.terrainGrid, tier.detail);
    this.sky.setDetail(tier.detail);
    this.film.blurPasses = tier.halationPasses;
  }

  dispose(): void {
    disposeTree(this.scene);
    this.lighting.dispose();
    for (const pass of this.composer.passes) pass.dispose();
    this.composer.dispose();
  }
}

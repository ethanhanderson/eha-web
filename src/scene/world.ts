// Composes the desert: camera, terrain, atmosphere, weather, clouds and the film pipeline, and owns every GPU
// resource it creates. Pipeline (pmndrs postprocessing, half-float buffers):
//   RenderPass -> EffectPass([clouds], aerial perspective) -> EffectPass(weather, halation, AgX tone map)
//   -> EffectPass(SMAA, film grade + grain) -> screen
import {
  EffectComposer,
  EffectPass,
  RenderPass,
  SMAAEffect,
  SMAAPreset,
  ToneMappingEffect,
  ToneMappingMode,
} from "postprocessing";
import {
  Color,
  Group,
  HalfFloatType,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  Vector3,
  type WebGLRenderer,
} from "three";
import { Atmosphere } from "./atmosphere.ts";
import type { Clouds } from "./clouds.ts";
import { exposureFor, type WeatherLook } from "./cycle.ts";
import { FilmGradeEffect, HalationEffect } from "./film.ts";
import type { Heightmap } from "./heightmap.ts";
import type { Tier } from "./quality.ts";
import {
  CAMERA_EAST,
  CAMERA_LIFT,
  CAMERA_NORTH,
  TARGET_EAST,
  TARGET_HEIGHT,
  TARGET_NORTH,
} from "./site.ts";
import { type Cover, coverTexture, Drainage, placePlants, Vegetation } from "./plants.ts";
import { Terrain } from "./terrain.ts";
import type { SceneVariant } from "./variant.ts";
import { WeatherEffect } from "./weather.ts";

/** Re-render the shadow map only after the sun has turned this far (radians); it moves slowly. */
const SHADOW_STEP = 0.002;
/** Half size of the sun's shadow box (m): it covers the basin from the camera to past the buttes. */
const SHADOW_EXTENT = 9000;
/** Wind for cloud shadows and the cloud deck (m per real second; the scene clock runs 10x). */
const WIND_X = -90;
const WIND_Z = 40;
/** Where the rain shaft stands (world x, z): over the basin beyond the buttes. */
const SHAFT_X = -1500;
const SHAFT_Z = -3500;

export class World {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(13, 1.5, 200, 400_000);
  readonly terrain: Terrain;
  private readonly renderer: WebGLRenderer;
  private readonly atmosphere: Atmosphere;
  private readonly weather: WeatherEffect;
  private readonly halation: HalationEffect;
  private readonly grade = new FilmGradeEffect();
  private readonly smaa = new SMAAEffect({ preset: SMAAPreset.MEDIUM });
  private readonly composer: EffectComposer;
  private readonly clearPass: EffectPass;
  private cloudsPass: EffectPass | null = null;
  private clouds: Clouds | null = null;
  private cloudsLoad: Promise<void> | null = null;
  private disposed = false;
  private tier: Tier;
  private look: WeatherLook = { coverage: 0, rain: 0, dust: 0, dim: 0 };
  private readonly lastShadowSun = new Vector3();
  private readonly direct = new Color();
  private readonly sky = new Color();
  private readonly glow = new Color();
  private width = 1;
  private height = 1;
  private readonly variant: SceneVariant;
  private readonly drainage: Drainage;
  private readonly cover: Cover;
  private readonly nearMap: Heightmap;
  private readonly plantGroup = new Group();
  private vegetation: Vegetation | null = null;
  private plantBudget = -1;

  constructor(
    renderer: WebGLRenderer,
    tier: Tier,
    maps: readonly Heightmap[],
    variant: SceneVariant,
  ) {
    this.renderer = renderer;
    this.tier = tier;
    this.variant = variant;
    this.terrain = new Terrain(maps);
    this.applyVariant();
    const near = maps.find((m) => m.level.name === "near") ?? maps[0];
    this.drainage = new Drainage(near);
    this.nearMap = near;
    this.cover = coverTexture({
      map: near,
      drainage: this.drainage,
      heightAt: (x, z) => this.terrain.heightAt(x, z),
      variant,
    });
    const u = this.terrain.uniforms;
    u.uCover.value = this.cover.texture;
    u.uCoverRect.value.copy(this.cover.rect);
    u.uCoverMean.value.copy(this.cover.mean);
    const target = new Vector3(TARGET_EAST, TARGET_HEIGHT, -TARGET_NORTH);
    this.atmosphere = new Atmosphere(this.camera, this.camera.position.clone().lerp(target, 0.55));
    const shaftBase = new Vector3(SHAFT_X, this.terrain.heightAt(SHAFT_X, SHAFT_Z) - 40, SHAFT_Z);
    this.weather = new WeatherEffect(this.camera, shaftBase);
    this.halation = new HalationEffect(tier.halationLevels);
    this.atmosphere.setHaze(variant.haze);
    this.scene.add(this.terrain.group, this.atmosphere.group, this.plantGroup);

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    // Shadows render only when the sun has moved (see render()).
    renderer.shadowMap.autoUpdate = false;
    this.composer = new EffectComposer(renderer, {
      frameBufferType: HalfFloatType,
      multisampling: 0,
    });
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.clearPass = new EffectPass(this.camera, this.atmosphere.aerial);
    this.composer.addPass(this.clearPass);
    const toneMap = new ToneMappingEffect({ mode: ToneMappingMode.AGX });
    // Weather goes after the clouds' overlay is composited, so nothing paints over the rain shaft.
    this.composer.addPass(new EffectPass(this.camera, this.weather, this.halation, toneMap));
    this.composer.addPass(new EffectPass(this.camera, this.smaa, this.grade));
  }

  /**
   * The visit's small variations: camera on the mesa rim, aimed across the basin at the buttes with a seeded
   * jitter of heading, tilt and height, and the rock's tint, varnish and scrub.
   */
  private applyVariant(): void {
    const v = this.variant;
    const x = CAMERA_EAST;
    const z = -CAMERA_NORTH;
    this.camera.position.set(x, this.terrain.heightAt(x, z) + CAMERA_LIFT + v.lift, z);
    this.camera.lookAt(TARGET_EAST, TARGET_HEIGHT, -TARGET_NORTH);
    this.camera.rotateOnWorldAxis(new Vector3(0, 1, 0), v.yaw);
    this.camera.rotateX(v.pitch);
    this.camera.updateMatrixWorld(true);
    const u = this.terrain.uniforms;
    u.uTint.value = v.tint;
    u.uVarnish.value = v.varnish;
    u.uScrub.value = Math.min(1, v.density * 1.3);
  }

  /** (Re)places the plants for the current tier's budget. */
  private plant(): void {
    this.vegetation?.dispose();
    this.plantGroup.clear();
    const placement = placePlants({
      map: this.nearMap,
      drainage: this.drainage,
      heightAt: (x, z) => this.terrain.heightAt(x, z),
      camera: this.camera,
      variant: this.variant,
      budget: this.tier.plants,
    });
    this.vegetation = new Vegetation(placement, this.tier.shadowMapSize >= 2048);
    this.plantGroup.add(this.vegetation.group);
  }

  /** Generates the atmosphere tables and loads the stars. */
  async init(starsUrl: string, signal: AbortSignal): Promise<void> {
    await this.atmosphere.init(this.renderer, starsUrl, this.tier.clouds, signal);
  }

  /**
   * Moves the scene to an instant and a weather look. `t` is real seconds since mount (drifts);
   * `grainSeed` changes only while the picture moves.
   */
  update(date: Date, look: WeatherLook, t: number, grainSeed: number): void {
    this.look = look;
    const sunAltitude = this.atmosphere.update(date, look.dim);
    this.sunAltitude = sunAltitude;
    const exposure = exposureFor(sunAltitude);
    this.renderer.toneMappingExposure = exposure;
    this.halation.setExposure(exposure);
    // At night the exposure is pushed so far that every star would cross the halation threshold and turn
    // orange; on film only the brightest points get a faint warm halo, so halation backs off after dusk.
    this.halation.setNight(1 - Math.min(1, Math.max(0, (sunAltitude + 2) / 8)));
    this.atmosphere.setTwinkle(t, this.twinkleAmount);
    this.grade.seed = grainSeed;
    this.atmosphere.measure(this.direct, this.sky);
    const driftX = WIND_X * t + this.variant.cloudX;
    const driftZ = WIND_Z * t + this.variant.cloudZ;
    this.terrain.setClouds(Math.min(1, look.coverage * 1.6), driftX, driftZ);
    const volumetric = this.useClouds(look.coverage > 0.001);
    const deck = volumetric ? 0 : Math.min(1, look.coverage * 1.6);
    const glow = this.atmosphere.nightGlow(this.glow);
    this.weather.set({
      dust: look.dust,
      deck,
      direct: this.direct,
      sky: this.sky,
      glow,
      driftX,
      driftZ,
      rain: look.rain,
      t,
    });
    this.clouds?.update(look.coverage, this.atmosphere.dirs.sunECEF);
  }

  /** Turns volumetric clouds on for a cloud event on tiers that allow them; builds them on first use. */
  private useClouds(wanted: boolean): boolean {
    const allowed = wanted && this.tier.clouds && this.atmosphere.textures !== null;
    if (allowed && !this.clouds) this.loadClouds();
    // Until the clouds module has loaded, the cheap cloud deck stands in.
    const on = allowed && this.clouds !== null;
    if (this.cloudsPass) this.cloudsPass.enabled = on;
    this.clearPass.enabled = !on;
    if (!on) this.clouds?.detach();
    return on;
  }

  /** Volumetric clouds live in their own chunk: most visits never see a cloud event on the high tier. */
  private loadClouds(): void {
    this.cloudsLoad ??= import("./clouds.ts")
      .then(({ Clouds: ctor }) => {
        if (!this.disposed) this.buildClouds(ctor);
      })
      .catch(() => {
        // Keep the cloud deck if the chunk fails to load.
      });
  }

  private buildClouds(ctor: typeof Clouds): void {
    const textures = this.atmosphere.textures;
    if (!textures) return;
    this.clouds = new ctor(this.camera, this.atmosphere.aerial, this.atmosphere.frame, textures);
    // Seeded start in the weather texture, so cloud shapes differ from visit to visit.
    this.clouds.effect.localWeatherOffset.set(
      this.variant.cloudX / 40_000 + 0.5,
      this.variant.cloudZ / 40_000 + 0.5,
    );
    this.cloudsPass = new EffectPass(this.camera, this.clouds.effect, this.atmosphere.aerial);
    this.composer.addPass(this.cloudsPass, 2);
    this.composer.setSize(this.width, this.height, false);
  }

  /** True while something on screen moves on its own (weather), so the loop renders at film rate. */
  get animating(): boolean {
    return this.look.coverage > 0 || this.look.rain > 0 || this.look.dust > 0 || this.starry;
  }

  /** Stars are out (sun well below the horizon, sky mostly clear): they twinkle and wheel, so render at film rate. */
  get starry(): boolean {
    return this.sunAltitude < -6 && this.look.coverage < 0.6 && this.twinkleAmount > 0;
  }

  /** 0 holds the stars steady (reduced motion, paused); 1 lets them twinkle. */
  twinkleAmount = 1;
  private sunAltitude = 90;

  /** True while volumetric clouds draw; their temporal filter needs a few frames to settle. */
  get volumetric(): boolean {
    return this.cloudsPass?.enabled ?? false;
  }

  render(): void {
    const sun = this.atmosphere.dirs.sun;
    if (sun.angleTo(this.lastShadowSun) > SHADOW_STEP) {
      this.lastShadowSun.copy(sun);
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.composer.render();
  }

  /** Fits the camera to the card. Narrow (phone) cards get a wider lens so the buttes still fit. */
  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    const aspect = width / Math.max(1, height);
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 1 ? 22 : 13;
    this.camera.updateProjectionMatrix();
    this.composer.setSize(width, height, false);
  }

  /** Applies a quality tier to the scene side (terrain grid, shadows, halation, clouds). */
  applyTier(tier: Tier): void {
    this.tier = tier;
    this.terrain.build(this.camera, tier.terrainStep);
    if (tier.plants !== this.plantBudget) {
      this.plantBudget = tier.plants;
      this.plant();
    }
    this.atmosphere.setShadows(tier.shadowMapSize, SHADOW_EXTENT);
    this.halation.levels = tier.halationLevels;
    this.renderer.shadowMap.needsUpdate = true;
    if (!tier.clouds) this.useClouds(false);
  }

  dispose(): void {
    this.disposed = true;
    this.terrain.dispose();
    this.vegetation?.dispose();
    this.cover.texture.dispose();
    this.atmosphere.dispose();
    this.clouds?.dispose();
    // Passes dispose their effects. The clouds pass shares the aerial perspective effect with the clear pass;
    // disposing it twice is harmless.
    this.composer.dispose();
  }
}

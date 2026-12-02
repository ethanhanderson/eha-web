// Volumetric clouds for weather events on the high tier, from @takram/three-clouds. Built lazily on the first
// clouds or rain event, since most visits never see one. All cloud textures are generated on the GPU by the
// library's procedural generators, and the blue-noise jitter volume is generated here, so nothing is
// downloaded (the library's default texture URLs point at a third-party CDN).
import type { AerialPerspectiveEffect, PrecomputedTextures } from "@takram/three-atmosphere";
import {
  CloudShape,
  CloudShapeDetail,
  CloudsEffect,
  type CloudsEffectChangeEvent,
  LocalWeather,
  Turbulence,
} from "@takram/three-clouds";
import {
  Data3DTexture,
  type Matrix4,
  NearestFilter,
  type PerspectiveCamera,
  RedFormat,
  RepeatWrapping,
  UnsignedByteType,
  type Vector3,
} from "three";

/** Same size as the library's spatio-temporal blue noise (128 x 128 x 64 slices). */
const NOISE_SIZE = 128;
const NOISE_DEPTH = 64;

/** Hashed white noise in place of the 1 MB blue-noise download; the temporal filter hides the difference. */
function jitterNoise(): Data3DTexture {
  const data = new Uint8Array(NOISE_SIZE * NOISE_SIZE * NOISE_DEPTH);
  let s = 0x9e3779b9;
  for (let i = 0; i < data.length; i++) {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    data[i] = s & 255;
  }
  const tex = new Data3DTexture(data, NOISE_SIZE, NOISE_SIZE, NOISE_DEPTH);
  tex.type = UnsignedByteType;
  tex.format = RedFormat;
  tex.minFilter = NearestFilter;
  tex.magFilter = NearestFilter;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.wrapR = RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export class Clouds {
  readonly effect: CloudsEffect;
  private readonly procedural = [
    new LocalWeather(),
    new CloudShape(),
    new CloudShapeDetail(),
    new Turbulence(),
  ];
  private readonly noise = jitterNoise();
  private readonly aerial: AerialPerspectiveEffect;

  constructor(
    camera: PerspectiveCamera,
    aerial: AerialPerspectiveEffect,
    frame: Matrix4,
    textures: PrecomputedTextures,
  ) {
    this.aerial = aerial;
    const effect = new CloudsEffect(camera);
    effect.qualityPreset = "medium";
    effect.worldToECEFMatrix.copy(frame);
    Object.assign(effect, textures);
    const [weather, shape, detail, turbulence] = this.procedural;
    effect.localWeatherTexture = weather;
    effect.shapeTexture = shape as CloudShape;
    effect.shapeDetailTexture = detail as CloudShapeDetail;
    effect.turbulenceTexture = turbulence;
    effect.stbnTexture = this.noise;
    effect.localWeatherVelocity.set(0.0008, 0.0002);
    effect.coverage = 0;
    // Desert storm clouds: cumulus bases about 1 km over the plateau (altitudes are above the ellipsoid), low
    // enough that a long lens aimed just below the horizon still sees them build up over the basin.
    Object.assign(effect.cloudLayers[0], { altitude: 2700, height: 1400 });
    Object.assign(effect.cloudLayers[1], { altitude: 3300, height: 1800 });
    effect.events.addEventListener("change", this.onChange);
    this.effect = effect;
  }

  private readonly onChange = (event: CloudsEffectChangeEvent): void => {
    if (event.property === "atmosphereOverlay") this.aerial.overlay = this.effect.atmosphereOverlay;
    if (event.property === "atmosphereShadow") this.aerial.shadow = this.effect.atmosphereShadow;
    if (event.property === "atmosphereShadowLength")
      this.aerial.shadowLength = this.effect.atmosphereShadowLength;
  };

  update(coverage: number, sunECEF: Vector3): void {
    this.effect.coverage = coverage;
    this.effect.sunDirection.copy(sunECEF);
  }

  /** Detaches the cloud buffers from the aerial perspective, so it renders clear sky again. */
  detach(): void {
    this.aerial.overlay = null;
    this.aerial.shadow = null;
    this.aerial.shadowLength = null;
  }

  dispose(): void {
    this.detach();
    this.effect.events.removeEventListener("change", this.onChange);
    this.effect.dispose();
    for (const p of this.procedural) p.dispose();
    this.noise.dispose();
  }
}

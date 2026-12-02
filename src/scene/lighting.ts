// Sun (or moon) as one shadow-casting directional light, a hemisphere fill from the sky, and distance haze
// (aerial perspective) matched to the horizon. Every value is written fresh from the frame, so nothing compounds.
import { DirectionalLight, FogExp2, Group, HemisphereLight, Vector3 } from "three";
import { mixHex } from "./cycle.ts";
import { type Frame, type Part, smoothstep } from "./frame.ts";

/** Ground point the shadow camera centers on: the middle of the visible basin. */
const SHADOW_FOCUS = new Vector3(0, 0, -2300);
/** Half size of the shadow camera (m). It covers the basin and the mesas, not the far range. */
const SHADOW_EXTENT = 2600;
/** Re-render the shadow map only after the light has turned this far (radians); the sun moves slowly. */
const SHADOW_STEP = 0.003;

export class Lighting implements Part {
  readonly group = new Group();
  readonly fog = new FogExp2(0xffffff, 0.0001);
  private readonly key = new DirectionalLight(0xffffff, 3);
  private readonly fill = new HemisphereLight(0xffffff, 0x8a6a4a, 1);
  private readonly dir = new Vector3();
  private readonly lastShadowDir = new Vector3();
  /** Set when the shadow map needs a new render (the world reads and clears it). */
  shadowDirty = true;

  constructor() {
    this.key.target.position.copy(SHADOW_FOCUS);
    const cam = this.key.shadow.camera;
    cam.left = -SHADOW_EXTENT;
    cam.right = SHADOW_EXTENT;
    cam.top = SHADOW_EXTENT;
    cam.bottom = -SHADOW_EXTENT;
    cam.near = 10;
    cam.far = 12_000;
    cam.updateProjectionMatrix();
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 3;
    this.key.castShadow = true;
    this.group.add(this.key, this.key.target, this.fill);
  }

  setShadows(size: number, radius: number): void {
    this.key.shadow.radius = radius;
    if (this.key.shadow.mapSize.x !== size) {
      this.key.shadow.mapSize.set(size, size);
      this.key.shadow.map?.dispose();
      this.key.shadow.map = null;
    }
    this.shadowDirty = true;
  }

  dispose(): void {
    this.key.shadow.dispose();
  }

  update(frame: Frame): void {
    this.aim(frame);
    this.shade(frame);
    this.haze(frame);
  }

  /** Follows the sun by day and the moon by night, blending through the handover so shadows never jump. */
  private aim(frame: Frame): void {
    const day = smoothstep(-0.06, 0.02, frame.sunDir.y);
    this.dir.copy(frame.moonDir).lerp(frame.sunDir, day);
    // Keep the light a little above the horizon, so the ground is never lit from below.
    this.dir.y = Math.max(this.dir.y, 0.04);
    this.dir.normalize();
    this.key.position.copy(SHADOW_FOCUS).addScaledVector(this.dir, 6000);
    if (this.dir.angleTo(this.lastShadowDir) > SHADOW_STEP) {
      this.lastShadowDir.copy(this.dir);
      this.shadowDirty = true;
    }
  }

  private shade(frame: Frame): void {
    const { sky } = frame;
    // Fade the key light through the few minutes when neither sun nor moon is high enough to cast light.
    // A low moon lights the walls that face it almost flat on; keep it dim until it has climbed.
    const sunUp = smoothstep(-0.01, 0.06, frame.sunDir.y);
    const moonUp = smoothstep(0.02, 0.35, frame.moonDir.y);
    const handover = Math.max(sunUp, moonUp * (1 - sunUp));
    this.key.color.setHex(sky.sunColor);
    this.key.intensity = 5 * sky.light * handover;
    const cover = sky.weather === "clear" ? 0 : sky.weatherAmount;
    this.key.shadow.intensity = 1 - cover * 0.5;
    const night = sky.stars;
    this.fill.color.setHex(mixHex(0xa9c4e4, 0x3a4c78, night));
    this.fill.groundColor.setHex(mixHex(0x8a6a4a, 0x1c1a22, night));
    this.fill.intensity = 0.06 + 1.1 * sky.ambient;
  }

  /** Distance haze. The color follows the horizon and its brightness follows the sky, so far ridges melt into it. */
  private haze(frame: Frame): void {
    const { sky } = frame;
    this.fog.color.setHex(sky.horizon).multiplyScalar(0.02 + 0.6 * sky.ambient);
    this.fog.density = 0.00005 + sky.haze * 0.0002;
  }
}

// A distant rain shaft for the rain event: a soft, streaked curtain under the cloud deck that thins out
// before it reaches the ground (virga), seen across the basin. Dust and cloud events need no geometry:
// the haze, sky and cloud shadows carry them.
import { Color, Mesh, PlaneGeometry, ShaderMaterial } from "three";
import { mixHex } from "./cycle.ts";
import type { Frame, Part } from "./frame.ts";
import { heightAt } from "./terrain.ts";

const SHAFT_X = -380;
const SHAFT_Z = -2300;
const SHAFT_RADIUS = 220;
const SHAFT_HEIGHT = 900;

const SHAFT_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const SHAFT_FRAG = /* glsl */ `
uniform float uAmount;
uniform float uTime;
uniform vec3 uColor;
varying vec2 vUv;
float h1(float x) { return fract(sin(x * 91.7) * 43758.5453); }
float streaks(vec2 uv) {
  float col = floor(uv.x * 90.0);
  float a = h1(col);
  float fall = fract(uv.y * (2.0 + a) + uTime * (0.05 + a * 0.03) + a);
  return 0.78 + 0.22 * smoothstep(0.2, 0.8, fall) * (0.5 + 0.5 * h1(col + 3.1));
}
void main() {
  // Thick under the cloud base and still visible where it meets the ground; soft at the curtain's sides.
  float vertical = (0.75 + 0.25 * smoothstep(0.0, 0.5, vUv.y)) * (1.0 - smoothstep(0.8, 1.0, vUv.y));
  // A rounded curtain: dense in the middle, fading out at both sides, with a slightly ragged edge.
  float sides = pow(max(sin(3.14159 * vUv.x), 0.0), 1.4) * (0.85 + 0.15 * sin(vUv.y * 9.0 + vUv.x * 4.0));
  float a = uAmount * 0.7 * vertical * sides * streaks(vUv);
  gl_FragColor = vec4(uColor, a);
}`;

export class RainShaft implements Part {
  readonly mesh: Mesh;
  private readonly material: ShaderMaterial;

  constructor() {
    this.material = new ShaderMaterial({
      vertexShader: SHAFT_VERT,
      fragmentShader: SHAFT_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uAmount: { value: 0 },
        uTime: { value: 0 },
        uColor: { value: new Color(0x6c7480) },
      },
    });
    // A flat curtain turned toward the camera; from 3 km away a rain shaft has no visible depth.
    const geo = new PlaneGeometry(SHAFT_RADIUS * 2, SHAFT_HEIGHT);
    geo.translate(0, SHAFT_HEIGHT / 2, 0);
    this.mesh = new Mesh(geo, this.material);
    this.mesh.position.set(SHAFT_X, heightAt(SHAFT_X, SHAFT_Z), SHAFT_Z);
    // The camera never moves, so turning the curtain once toward it is enough.
    this.mesh.rotation.y = Math.atan2(-SHAFT_X, 900 - SHAFT_Z);
    this.mesh.visible = false;
    // Draw after the sky layers, so the weather veil does not paint over the curtain.
    this.mesh.renderOrder = 3;
  }

  update(frame: Frame): void {
    const { sky } = frame;
    const amount = sky.weather === "rain" ? sky.weatherAmount : 0;
    this.mesh.visible = amount > 0.01;
    const u = this.material.uniforms;
    u.uAmount.value = amount;
    u.uTime.value = frame.t;
    // Sunlit rain reads as a pale grey veil over the dark basin and as a darker band against the bright sky.
    // Seen through 3 km of air, it takes on some of the horizon haze; at night it is near black.
    (u.uColor.value as Color)
      .setHex(mixHex(0x9aa6b4, sky.horizon, 0.4))
      .multiplyScalar(0.01 + 1.4 * sky.ambient * sky.ambient);
  }
}

// The scene's real place and its local world frame. World axes: +x east, +y up, +z south (so -z is north);
// y is height above sea level in meters, and the origin is the center of Monument Valley's main basin.
// The atmosphere, clouds, sun and moon all work in ECEF; `siteFrame` maps world space onto it.
import { getMoonDirectionECEF, getSunDirectionECEF } from "@takram/three-atmosphere";
import { Ellipsoid, Geodetic, radians } from "@takram/three-geospatial";
import { Matrix3, Matrix4, Vector3 } from "three";

/** World origin (degrees). Must match `center` in public/scene/terrain.json (written by scripts/bake-terrain.mjs). */
export const SITE_LAT = 36.972;
export const SITE_LON = -110.088;
/** Geoid height there (EGM96, m). The origin sits on the geoid, so world y is the DEM's height above sea level. */
const GEOID_UNDULATION = -22;
/** Mean Earth radius (m), for the curvature drop of far terrain. */
export const EARTH_RADIUS = 6_371_000;

/**
 * Camera: above the rim of the mesas south-east of the valley (toward Hunts Mesa), about 10 km out, looking
 * north-west across the basin at Merrick Butte and the Mittens with a long lens. Its height comes from the
 * terrain at load.
 */
export const CAMERA_EAST = 6186;
export const CAMERA_NORTH = -7359;
/** Meters above the ground at the camera spot: a high vantage over the rim, so the basin floor shows. */
export const CAMERA_LIFT = 100;
export const TARGET_EAST = 400;
export const TARGET_NORTH = 1500;
export const TARGET_HEIGHT = 1650;

/** World matrix to ECEF for the site: x east, y up, z south, origin at the site on the geoid. */
export function siteFrame(out = new Matrix4()): Matrix4 {
  const origin = new Geodetic(radians(SITE_LON), radians(SITE_LAT), GEOID_UNDULATION).toECEF();
  const east = new Vector3();
  const north = new Vector3();
  const up = new Vector3();
  Ellipsoid.WGS84.getEastNorthUpVectors(origin, east, north, up);
  return out.makeBasis(east, up, north.negate()).setPosition(origin);
}

/** Rotation from ECEF directions to world directions for a site frame. */
export function ecefToWorldRotation(frame: Matrix4, out = new Matrix3()): Matrix3 {
  return out.setFromMatrix4(frame).transpose();
}

/** Writes the world-space directions toward the sun and the moon at `date`; ECEF copies go to the optional outs. */
export function celestialDirections(
  date: Date,
  rotation: Matrix3,
  out: { sun: Vector3; moon: Vector3; sunECEF: Vector3; moonECEF: Vector3 },
): void {
  getSunDirectionECEF(date, out.sunECEF);
  getMoonDirectionECEF(date, out.moonECEF);
  out.sun.copy(out.sunECEF).applyMatrix3(rotation).normalize();
  out.moon.copy(out.moonECEF).applyMatrix3(rotation).normalize();
}

/** Height drop (m) of the ground at world (x, z) below the origin's tangent plane, from the Earth's curvature. */
export function curvatureDrop(x: number, z: number): number {
  return (x * x + z * z) / (2 * EARTH_RADIUS);
}

// Procedural low-poly models of Monument Valley's plants, one merged geometry per kind with vertex colors.
// They are seen from 2-12 km through a long lens (a few to a few dozen pixels tall), so silhouette, size and
// color matter and fine geometry does not. Sizes are real (m); the base sits at y = 0.
import {
  type BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  SphereGeometry,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { PlantKind } from "./variant.ts";

interface Part {
  geo: BufferGeometry;
  color: number;
}

function paint(geo: BufferGeometry, hex: number): BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const c = new Color(hex);
  const n = g.getAttribute("position").count;
  const data = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) data.set([c.r, c.g, c.b], i * 3);
  g.setAttribute("color", new Float32BufferAttribute(data, 3));
  g.deleteAttribute("uv");
  return g;
}

function merge(parts: Part[]): BufferGeometry {
  const geo = mergeGeometries(parts.map((p) => paint(p.geo, p.color)));
  if (!geo) throw new Error("plants: merge failed");
  geo.computeBoundingSphere();
  return geo;
}

/** A lumpy blob of foliage: an icosahedron squashed and moved. */
function blob(r: number, x: number, y: number, z: number, squash = 0.8): BufferGeometry {
  return new IcosahedronGeometry(r, 0).scale(1, squash, 1).translate(x, y, z);
}

function trunk(r: number, h: number): BufferGeometry {
  return new CylinderGeometry(r * 0.7, r, h, 5).translate(0, h / 2, 0);
}

/** Utah juniper: a short twisted trunk and an irregular, dense, dark crown (4-6 m). */
function juniper(): BufferGeometry {
  const leaf = 0x2f3a26;
  return merge([
    { geo: trunk(0.22, 1.4), color: 0x4a3a2c },
    { geo: blob(1.9, 0, 2.7, 0), color: leaf },
    { geo: blob(1.4, 1.1, 2.0, 0.5), color: 0x29331f },
    { geo: blob(1.2, -0.6, 3.6, -0.4), color: 0x36432b },
  ]);
}

/** Fremont cottonwood along washes: a tall trunk and a broad crown, gold-olive late in the year (12-16 m). */
function cottonwood(): BufferGeometry {
  return merge([
    { geo: trunk(0.45, 6), color: 0x6b5f52 },
    {
      geo: new CylinderGeometry(0.12, 0.25, 4, 4).rotateZ(0.6).translate(1.2, 6.5, 0),
      color: 0x6b5f52,
    },
    { geo: blob(3.6, 0, 9.5, 0, 0.7), color: 0x8a7a3a },
    { geo: blob(2.8, 2.6, 8.2, 1.0, 0.7), color: 0x7d7436 },
    { geo: blob(2.6, -2.4, 8.6, -0.8, 0.7), color: 0x93803e },
    { geo: blob(2.2, 0.6, 11.6, -1.2, 0.7), color: 0x857a3c },
  ]);
}

/** Tamarisk (salt cedar): a feathery, many-stemmed shrub-tree, rusty brown in late autumn (3-5 m). */
function tamarisk(): BufferGeometry {
  const c = 0x7c5e44;
  return merge([
    { geo: new ConeGeometry(1.6, 3.8, 6).translate(0, 1.9, 0), color: c },
    { geo: new ConeGeometry(1.2, 3.0, 6).translate(1.1, 1.5, 0.5), color: 0x84664a },
    { geo: new ConeGeometry(1.1, 2.6, 6).translate(-1.0, 1.3, -0.4), color: 0x735840 },
  ]);
}

/** Big sagebrush: a rounded grey-green shrub (about 1 m). */
function sage(): BufferGeometry {
  return merge([{ geo: blob(0.75, 0, 0.55, 0, 0.75), color: 0x7f846a }]);
}

/** Blackbrush: a low, dark, twiggy shrub (about 0.6 m). */
function blackbrush(): BufferGeometry {
  return merge([{ geo: blob(0.5, 0, 0.32, 0, 0.7), color: 0x4c463d }]);
}

/** Rubber rabbitbrush: a yellow-green, upright shrub (about 1.2 m). */
function rabbitbrush(): BufferGeometry {
  return merge([{ geo: blob(0.65, 0, 0.7, 0, 1.0), color: 0x97905e }]);
}

/** Narrowleaf yucca: a rosette of stiff leaves and one dry flower stalk. */
function yucca(): BufferGeometry {
  const parts: Part[] = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const leaf = new ConeGeometry(0.06, 0.9, 3).translate(0, 0.45, 0).rotateZ(0.55).rotateY(a);
    parts.push({ geo: leaf, color: 0x667348 });
  }
  parts.push({
    geo: new CylinderGeometry(0.02, 0.03, 1.8, 3).translate(0, 0.9, 0),
    color: 0x8a7a5c,
  });
  return merge(parts);
}

/** Whipple cholla: a short trunk with a few jointed, pale spiny arms (about 1.2 m). */
function cholla(): BufferGeometry {
  const c = 0x9a9868;
  const parts: Part[] = [{ geo: trunk(0.09, 0.7), color: c }];
  for (let i = 0; i < 4; i++) {
    const arm = new CylinderGeometry(0.06, 0.07, 0.6, 4)
      .translate(0, 0.3, 0)
      .rotateZ(0.7)
      .rotateY(i * 1.7);
    parts.push({ geo: arm.translate(0, 0.55 + i * 0.08, 0), color: c });
  }
  return merge(parts);
}

/** Prickly pear: a clump of flat oval pads (about 0.6 m). */
function pricklypear(): BufferGeometry {
  const parts: Part[] = [];
  for (let i = 0; i < 6; i++) {
    const pad = new SphereGeometry(0.2, 5, 4).scale(1, 1.25, 0.25).rotateY(i * 1.1);
    parts.push({
      geo: pad.translate(Math.cos(i * 2.3) * 0.25, 0.22 + (i % 3) * 0.18, Math.sin(i * 2.3) * 0.25),
      color: 0x687a44,
    });
  }
  return merge(parts);
}

export const PLANT_MODELS: Record<PlantKind, () => BufferGeometry> = {
  juniper,
  cottonwood,
  tamarisk,
  sage,
  blackbrush,
  rabbitbrush,
  yucca,
  cholla,
  pricklypear,
};

/** Kinds tall enough to cast a shadow worth a shadow-map texel. */
export const TREES: ReadonlySet<PlantKind> = new Set(["juniper", "cottonwood", "tamarisk"]);

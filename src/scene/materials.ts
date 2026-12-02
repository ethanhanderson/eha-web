// Shared cleanup helper: disposes every geometry, material and texture under a root.
import type { Material, Object3D, Texture } from "three";

function disposeMaterial(material: Material, seen: Set<object>): void {
  if (seen.has(material)) return;
  seen.add(material);
  // Textures hang off material properties (map, uniforms); dispose every one we can reach.
  for (const value of Object.values(material)) {
    if (value && typeof value === "object" && "isTexture" in value) (value as Texture).dispose();
  }
  material.dispose();
}

/** Disposes every geometry, material and texture under `root`. Safe to call on shared resources. */
export function disposeTree(root: Object3D): void {
  const seen = new Set<object>();
  root.traverse((node) => {
    const item = node as Object3D & {
      geometry?: { dispose(): void };
      material?: Material | Material[];
    };
    if (item.geometry && !seen.has(item.geometry)) {
      seen.add(item.geometry);
      item.geometry.dispose();
    }
    const mats = Array.isArray(item.material)
      ? item.material
      : item.material
        ? [item.material]
        : [];
    for (const m of mats) disposeMaterial(m, seen);
  });
}

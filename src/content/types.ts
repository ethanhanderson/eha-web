// Content types for the desert scene page. Every visible string comes from a value of these types (I1), so copy
// edits never touch layout code.

/** One override preset in the scene explorer. `value` is seconds since midnight or a weather name. */
export interface ScenePreset<T> {
  value: T;
  label: string;
}

export interface SceneMenuCopy {
  open: string;
  close: string;
  /** Accessible name of the preview panel. */
  label: string;
  timeGroup: string;
  weatherGroup: string;
  times: readonly ScenePreset<number>[];
  weathers: readonly ScenePreset<"clear" | "clouds" | "rain" | "dust">[];
}

/** Fixed interface copy (I1). */
export interface UiCopy {
  /** Page heading, read by assistive tech only; the scene card is the whole page. */
  heading: string;
  actions: Record<"pauseMotion" | "playMotion", string>;
  sceneMenu: SceneMenuCopy;
  /** Data credit for the scene terrain (license requirement, see public/scene/ATTRIBUTION.md). */
  terrainCredit: string;
}

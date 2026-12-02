// Event contract between the page controls and the desert scene. Both sides dispatch and listen on the
// scene host (the hero card element with `[data-scene]`), so neither module imports the other.

export type SceneWeather = "clear" | "clouds" | "rain" | "dust";

/** Detail of `scene:control`. A missing key keeps the current value; `null` returns to the scene's own value. */
export interface SceneControl {
  /** Seconds since local midnight; `null` = live clock. */
  timeOfDay?: number | null;
  /** Held weather at full strength; `null` = the scene's random timeline. */
  weather?: SceneWeather | null;
  paused?: boolean;
}

/** Detail of `scene:state`, sent by the scene when its state changes. */
export interface SceneState {
  timeOfDay: number;
  weather: SceneWeather;
  weatherAmount: number;
  paused: boolean;
  seed: number;
  biome: string;
  tier: string;
}

export const SCENE_CONTROL = "scene:control";
export const SCENE_STATE = "scene:state";

/** Sends one control change to the scene on `host`. */
export function controlScene(host: HTMLElement, detail: SceneControl): void {
  host.dispatchEvent(new CustomEvent<SceneControl>(SCENE_CONTROL, { detail }));
}

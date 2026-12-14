import type { UiCopy } from "./types.ts";

// Fixed interface copy (I1).
export const ui: UiCopy = {
  heading: "Monument Valley, live",
  actions: {
    pauseMotion: "Pause animation",
    playMotion: "Play animation",
  },
  sceneMenu: {
    open: "Change the scene",
    close: "Close and reset the scene",
    label: "Scene",
    timeGroup: "Time",
    weatherGroup: "Weather",
    // Seconds since midnight at the scene's place; December sunrise and sunset there are near 7:20 and 17:10.
    times: [
      { value: 7.5 * 3600, label: "Sunrise" },
      { value: 12 * 3600, label: "Noon" },
      { value: 17.25 * 3600, label: "Sunset" },
      { value: 22 * 3600, label: "Night" },
    ],
    weathers: [
      { value: "clear", label: "Clear" },
      { value: "clouds", label: "Clouds" },
      { value: "rain", label: "Rain" },
      { value: "dust", label: "Dust" },
    ],
  },
  terrainCredit: "Terrain: USGS 3DEP, GMTED2010 and SRTM via AWS Terrain Tiles.",
};

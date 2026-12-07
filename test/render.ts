import { act, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";

// React reads this flag to allow act() outside a test renderer.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

export interface Mounted {
  host: HTMLElement;
  root: Root;
  /** Renders again into the same root (a prop change). */
  update(el: ReactElement): Promise<void>;
  unmount(): Promise<void>;
}

/** Renders `el` into a new element of document.body inside act, so effects and state updates have run. */
export async function mount(el: ReactElement): Promise<Mounted> {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(el));
  return {
    host,
    root,
    update: (next) => act(async () => root.render(next)),
    unmount: async () => {
      await act(async () => root.unmount());
      host.remove();
    },
  };
}

/** The matchMedia stub for tests: `reduce` queries match, so motion is off. */
export function stubMatchMedia(): typeof matchMedia {
  return ((query: string) =>
    ({
      matches: query.includes("reduce"),
      media: query,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
    }) as unknown as MediaQueryList) as typeof matchMedia;
}

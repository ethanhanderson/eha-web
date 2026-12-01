import type { CaseStudy, UiCopy } from "../content/types.ts";

/** Dialog lifecycle. `closing` lasts for the exit transition only. */
export type DialogState = { kind: "closed" } | { kind: "open"; id: string } | { kind: "closing" };

/**
 * Owns the single native <dialog> that shows a case study (I5).
 * Only this class calls showModal()/close() on it. Only one instance may exist (constructor throws on a second).
 * History: an open from the UI pushes one entry `#work/<id>`; a UI close calls history.back() when this class
 * pushed that entry, else history.replaceState to remove the hash. Hash-driven opens/closes touch no history.
 */
export class CaseDialog {
  /**
   * Requires: `studies` ids are unique (I6); no other CaseDialog exists.
   * Ensures: appends one <dialog class="case-dialog"> with a scroll container `.case-dialog__body` to `host`;
   * does not open it.
   */
  constructor(host: HTMLElement, studies: readonly CaseStudy[], ui: UiCopy) {
    throw new Error("not implemented");
  }

  /**
   * Opens the study with `id`.
   * Requires: `id` is a known study id; otherwise throws before any change.
   * Ensures: renders the body, sets `.case-dialog__body` scrollTop to 0, then shows it modal.
   * From closed: locks page scroll once (one lock handle). From open: swaps content, no second lock, no new history entry.
   * From closing: cancels the exit and shows the new study.
   * Focus return target = `trigger`, else the `[data-case-id=id]` button in the bound root, else <main>.
   */
  open(id: string, trigger?: HTMLElement): void {
    throw new Error("not implemented");
  }

  /**
   * Ensures: `openId` is null at once; state becomes closing, then closed when the dialog's animations finish
   * (or after `--dur-base` + 50ms as a fallback, or at once under reduced motion); unlocks scroll once; restores focus.
   * No-op when closed or closing.
   */
  close(): void {
    throw new Error("not implemented");
  }

  /** Ensures: the id currently shown, or null when closed or closing. */
  get openId(): string | null {
    throw new Error("not implemented");
  }

  /**
   * Wires: clicks on `button[data-case-id]` inside `root`; the hash on load and `popstate`
   * (`#work/<known id>` opens; any other hash closes if open; unknown ids are ignored, never thrown);
   * the dialog's `cancel` event (Esc: preventDefault, then close()); backdrop click (pointerdown and click both on the
   * dialog element itself). Requires: not already bound.
   * Ensures: returns a cleanup that removes every listener, closes an open dialog, and releases the scroll lock.
   */
  bind(root: HTMLElement): () => void {
    throw new Error("not implemented");
  }
}

/** Renders the dialog body for one study. Pure: no listeners, no global state. Headings come from `ui` (I1). */
export function renderCaseBody(study: CaseStudy, ui: UiCopy): DocumentFragment {
  throw new Error("not implemented");
}

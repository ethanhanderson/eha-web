import type { CaseStudy } from "../content/types.ts";

/**
 * Owns the single native <dialog> that shows a case study (I5).
 * State: closed | open(id). Only this class calls showModal()/close() on it.
 */
export class CaseDialog {
  /**
   * Requires: `studies` ids are unique (I6).
   * Ensures: appends one <dialog class="case-dialog"> to `host`; does not open it.
   */
  constructor(host: HTMLElement, studies: readonly CaseStudy[]) {
    throw new Error("not implemented");
  }

  /**
   * Opens the study with `id`, rendering its content and resetting the dialog's scroll to the top.
   * Requires: `id` is a known study id; otherwise throws before any change.
   * Ensures: dialog is modal (showModal), page scroll is locked, `location.hash` = `#work/<id>`,
   * and `trigger` (if given) gets focus back on close. If already open, swaps content without a second modal.
   */
  open(id: string, trigger?: HTMLElement): void {
    throw new Error("not implemented");
  }

  /** Ensures: closes with an exit transition, unlocks scroll, clears the hash, restores focus. No-op when closed. */
  close(): void {
    throw new Error("not implemented");
  }

  /** Ensures: the id currently shown, or null when closed. */
  get openId(): string | null {
    throw new Error("not implemented");
  }

  /**
   * Wires card clicks (`[data-case-id]` inside `root`), the hash on load/hashchange, Esc, and backdrop click.
   * Ensures: returns a cleanup that removes every listener it added.
   */
  bind(root: HTMLElement): () => void {
    throw new Error("not implemented");
  }
}

/** Renders the dialog body for one study. Pure: no listeners, no global state. */
export function renderCaseBody(study: CaseStudy): DocumentFragment {
  throw new Error("not implemented");
}

import type { CaseCard, CaseStudy, UiCopy } from "../content/types.ts";
import { h, svg } from "../lib/dom.ts";
import { prefersReducedMotion } from "../lib/motion.ts";
import { lockScroll } from "../lib/scrollLock.ts";
import { renderDevice } from "./deviceFrame.ts";

/** Dialog lifecycle. `closing` lasts for the exit transition only. */
export type DialogState =
  | { kind: "closed" }
  | { kind: "open"; id: string; part: string }
  | { kind: "closing" };

/** Upper bound for the exit wait, in ms, so a stuck animation never traps the dialog. */
const EXIT_FALLBACK_MS = 400;
const HASH_RE = /^#work\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?$/;

/** The one live instance (I5). Cleared by the cleanup that `bind` returns. */
let live: CaseDialog | null = null;
function claim(instance: CaseDialog): void {
  live = instance;
}

/**
 * Owns the single native <dialog> that shows one part of a case study (I5): the detail behind a gallery card's
 * plus button, in Apple's modal style.
 * Only this class calls showModal()/close() on it. Only one instance may exist (constructor throws on a second).
 * History: an open from the UI pushes one entry `#work/<id>/<part>`; a UI close calls history.back() when this class
 * pushed that entry, else history.replaceState to remove the hash. Hash-driven opens/closes touch no history.
 */
export class CaseDialog {
  readonly #studies: ReadonlyMap<string, CaseStudy>;
  readonly #ui: UiCopy;
  readonly #dialog: HTMLDialogElement;
  readonly #body: HTMLElement;
  readonly #eyebrow: HTMLElement;
  #state: DialogState = { kind: "closed" };
  /** Study and part last shown. Kept while closing so focus can return to that card's plus button. */
  #shownId: string | null = null;
  #shownPart: string | null = null;
  #unlock: (() => void) | null = null;
  #pushed = false;
  /** True after this class called history.back(); the next popstate is its echo. */
  #awaitingBack = false;
  #trigger: HTMLElement | null = null;
  #triggerKey: string | null = null;
  #root: HTMLElement | null = null;
  #bound = false;
  #downOnBackdrop = false;
  #removers: Array<() => void> = [];
  #exitToken = 0;
  #exitTimer: ReturnType<typeof setTimeout> | undefined;
  #raf = 0;

  /**
   * Requires: `studies` ids are unique (I6); no other CaseDialog exists.
   * Ensures: appends one <dialog class="case-dialog"> with a scroll container `.case-dialog__body` to `host`;
   * does not open it.
   */
  constructor(host: HTMLElement, studies: readonly CaseStudy[], ui: UiCopy) {
    if (live) throw new Error("CaseDialog: an instance already exists");
    const map = new Map(studies.map((s) => [s.id, s] as const));
    if (map.size !== studies.length) throw new Error("CaseDialog: study ids must be unique");
    this.#studies = map;
    this.#ui = ui;
    const parts = buildShell(ui, studies[0]?.accent);
    this.#dialog = parts.dialog;
    this.#body = parts.body;
    this.#eyebrow = parts.eyebrow;
    host.append(this.#dialog);
    claim(this);
  }

  /**
   * Opens one part of the study with `id`: the card `part`, or the study's first card with detail.
   * Requires: `id` is a known study id and `part`, when given, is one of its cards with detail; otherwise throws
   * before any change.
   * Ensures: renders the body, sets `.case-dialog__body` scrollTop to 0, then shows it modal.
   * From closed: locks page scroll once (one lock handle). From open: swaps content, no second lock, no new history entry.
   * From closing: cancels the exit and shows the new study.
   * Focus return target = `trigger`, else that card's plus button in the bound root, else <main>.
   */
  open(id: string, trigger?: HTMLElement, part?: string): void {
    this.#present(id, part, trigger, true);
  }

  /**
   * Ensures: `openId` is null at once; state becomes closing, then closed when the dialog's animations finish
   * (or after `--dur-base` + 50ms as a fallback, or at once under reduced motion); unlocks scroll once; restores focus.
   * No-op when closed or closing.
   */
  close(): void {
    this.#dismiss(true);
  }

  /** Ensures: the study id currently shown, or null when closed or closing. */
  get openId(): string | null {
    return this.#state.kind === "open" ? this.#state.id : null;
  }

  /** Ensures: the card id currently shown, or null when closed or closing. */
  get openPart(): string | null {
    return this.#state.kind === "open" ? this.#state.part : null;
  }

  /**
   * Wires: clicks on `button[data-case-id]` (with `data-case-part`) inside `root`; the hash on load and `popstate`
   * (`#work/<known id>[/<part>]` opens; any other hash closes if open; unknown ids are ignored, never thrown);
   * the dialog's `cancel` event (Esc: preventDefault, then close()); backdrop click (pointerdown and click both on the
   * dialog element itself). Requires: not already bound.
   * Ensures: returns a cleanup that removes every listener, closes an open dialog, and releases the scroll lock.
   */
  bind(root: HTMLElement): () => void {
    if (this.#bound) throw new Error("CaseDialog: already bound");
    this.#bound = true;
    this.#root = root;
    this.#listen(root, "click", (e) => this.#onRootClick(e));
    this.#listen(window, "popstate", () => this.#syncFromHash());
    this.#listen(this.#dialog, "cancel", (e) => {
      e.preventDefault();
      this.close();
    });
    this.#listen(this.#dialog, "pointerdown", (e) => {
      this.#downOnBackdrop = e.target === this.#dialog;
    });
    this.#listen(this.#dialog, "click", (e) => this.#onDialogClick(e));
    this.#syncFromHash();
    return () => this.#dispose();
  }

  // ---- state transitions -------------------------------------------------

  #require(id: string, part: string | undefined): { study: CaseStudy; card: CaseCard } {
    const study = this.#studies.get(id);
    if (!study) throw new Error(`CaseDialog: unknown case study "${id}"`);
    const card = study.cards.find((c) => c.detail && (part === undefined || c.id === part));
    if (!card) throw new Error(`CaseDialog: unknown part "${part ?? ""}" of "${id}"`);
    return { study, card };
  }

  #knows(id: string, part: string | undefined): boolean {
    const study = this.#studies.get(id);
    return !!study?.cards.some((c) => c.detail && (part === undefined || c.id === part));
  }

  /** Shows one part. `fromUi` is true for clicks and API calls, false for hash-driven opens (no history change). */
  #present(
    id: string,
    part: string | undefined,
    trigger: HTMLElement | undefined,
    fromUi: boolean,
  ): void {
    const { study, card } = this.#require(id, part);
    const key = `${id}/${card.id}`;
    const prev = this.#state;
    if (prev.kind === "open" && prev.id === id && prev.part === card.id) return;
    if (prev.kind === "closing") this.#cancelExit();
    if (prev.kind === "open") {
      if (fromUi) replaceHash(key);
    } else {
      this.#acquire(key, trigger, fromUi, prev.kind === "closed");
    }
    this.#state = { kind: "open", id, part: card.id };
    this.#shownId = id;
    this.#shownPart = card.id;
    this.#render(study, card);
    this.#reveal();
  }

  /** Takes the scroll lock (once), records the focus-return trigger, and pushes the history entry. */
  #acquire(
    key: string,
    trigger: HTMLElement | undefined,
    fromUi: boolean,
    fromClosed: boolean,
  ): void {
    this.#unlock ??= lockScroll();
    if (trigger) {
      this.#trigger = trigger;
      this.#triggerKey = key;
    } else if (fromClosed) {
      this.#trigger = null;
      this.#triggerKey = null;
    }
    if (fromUi && fromClosed && currentHash() !== `#work/${key}`) {
      pushHash(key);
      this.#pushed = true;
    }
  }

  #render(study: CaseStudy, card: CaseCard): void {
    const parts = study.cards.filter((c) => c.detail);
    const next = parts[(parts.indexOf(card) + 1) % parts.length];
    this.#dialog.setAttribute("data-accent", study.accent);
    this.#eyebrow.textContent = study.name;
    this.#body.replaceChildren(
      renderPartBody(study, card, this.#ui, next && next.id !== card.id ? next : undefined),
    );
    this.#body.scrollTop = 0;
  }

  #reveal(): void {
    const dialog = this.#dialog;
    dialog.classList.remove("is-closing");
    if (!dialog.open) nativeShow(dialog);
    this.#cancelFrame();
    const markOpen = (): void => {
      if (this.#state.kind === "open") dialog.classList.add("is-open");
    };
    if (typeof requestAnimationFrame === "function") this.#raf = requestAnimationFrame(markOpen);
    else markOpen();
    this.#body.focus({ preventScroll: true });
  }

  #dismiss(fromUi: boolean): void {
    if (this.#state.kind !== "open") return;
    if (fromUi) this.#unwindHistory();
    else this.#pushed = false;
    this.#state = { kind: "closing" };
    this.#cancelFrame();
    this.#dialog.classList.remove("is-open");
    this.#dialog.classList.add("is-closing");
    this.#awaitExit();
  }

  #unwindHistory(): void {
    if (this.#pushed) {
      this.#pushed = false;
      if (typeof history !== "undefined" && typeof history.back === "function") {
        this.#awaitingBack = true;
        history.back();
      }
    } else if (currentHash().startsWith("#work/")) {
      removeHash();
    }
  }

  #awaitExit(): void {
    const dialog = this.#dialog;
    const token = ++this.#exitToken;
    if (prefersReducedMotion() || typeof dialog.getAnimations !== "function") {
      this.#finish();
      return;
    }
    const done = (): void => {
      if (token === this.#exitToken && this.#state.kind === "closing") this.#finish();
    };
    this.#exitTimer = setTimeout(done, EXIT_FALLBACK_MS);
    const pending = dialog.getAnimations({ subtree: true }).map((a) => a.finished);
    void Promise.allSettled(pending).then(done);
  }

  #cancelExit(): void {
    this.#exitToken += 1;
    clearTimeout(this.#exitTimer);
    this.#dialog.classList.remove("is-closing");
  }

  #cancelFrame(): void {
    if (this.#raf && typeof cancelAnimationFrame === "function") cancelAnimationFrame(this.#raf);
    this.#raf = 0;
  }

  /** Completes a close: native close, scroll unlock, focus return. */
  #finish(): void {
    this.#exitToken += 1;
    clearTimeout(this.#exitTimer);
    this.#cancelFrame();
    this.#state = { kind: "closed" };
    this.#dialog.classList.remove("is-open", "is-closing");
    nativeClose(this.#dialog);
    this.#unlock?.();
    this.#unlock = null;
    this.#restoreFocus();
    this.#trigger = null;
    this.#triggerKey = null;
  }

  #focusTarget(): HTMLElement | null {
    const id = this.#shownId;
    const part = this.#shownPart;
    if (this.#trigger?.isConnected && this.#triggerKey === `${id}/${part}`) return this.#trigger;
    const card =
      id && part
        ? this.#root?.querySelector<HTMLElement>(
            `button[data-case-id="${id}"][data-case-part="${part}"]`,
          )
        : null;
    return card ?? document.querySelector<HTMLElement>("main");
  }

  #restoreFocus(): void {
    const target = this.#focusTarget();
    if (!target) return;
    if (!target.matches("a[href], button, input, select, textarea, [tabindex]")) {
      target.setAttribute("tabindex", "-1");
    }
    target.focus({ preventScroll: true });
  }

  // ---- events ------------------------------------------------------------

  #listen(target: EventTarget, type: string, fn: (e: Event) => void): void {
    target.addEventListener(type, fn);
    this.#removers.push(() => target.removeEventListener(type, fn));
  }

  #onRootClick(e: Event): void {
    if (!(e.target instanceof Element)) return;
    const card = e.target.closest<HTMLElement>("button[data-case-id]");
    const id = card?.dataset.caseId;
    const part = card?.dataset.casePart;
    if (card && id && this.#root?.contains(card) && this.#knows(id, part))
      this.open(id, card, part);
  }

  #onDialogClick(e: Event): void {
    const target = e.target;
    if (target === this.#dialog) {
      if (this.#downOnBackdrop) this.close();
      this.#downOnBackdrop = false;
      return;
    }
    if (!(target instanceof Element)) return;
    if (target.closest(".case-dialog__close")) {
      this.close();
      return;
    }
    const nextPart = target.closest<HTMLElement>("[data-case-next]")?.dataset.caseNext;
    const state = this.#state;
    if (nextPart && state.kind === "open" && this.#knows(state.id, nextPart))
      this.#present(state.id, nextPart, undefined, true);
  }

  #syncFromHash(): void {
    if (this.#awaitingBack) {
      // The echo of our own history.back(). If a study was reopened meanwhile, keep it open.
      this.#awaitingBack = false;
      if (this.#state.kind === "open") {
        pushHash(`${this.#state.id}/${this.#state.part}`);
        this.#pushed = true;
        return;
      }
    }
    const match = HASH_RE.exec(currentHash());
    if (!match) {
      this.#dismiss(false);
      return;
    }
    const id = match[1]!;
    const part = match[2];
    if (this.#knows(id, part)) this.#present(id, part, undefined, false);
  }

  #dispose(): void {
    if (live !== this) return;
    for (const remove of this.#removers) remove();
    this.#removers = [];
    this.#cancelExit();
    if (this.#state.kind !== "closed") this.#finish();
    this.#unlock?.();
    this.#unlock = null;
    this.#dialog.remove();
    live = null;
  }
}

// ---- shell and history helpers ------------------------------------------

function buildShell(
  ui: UiCopy,
  accent: string | undefined,
): { dialog: HTMLDialogElement; body: HTMLElement; eyebrow: HTMLElement } {
  const eyebrow = h("span", { class: "case-dialog__eyebrow" });
  const close = h(
    "button",
    { type: "button", class: "case-dialog__close", "aria-label": ui.actions.close },
    closeIcon(),
  );
  const body = h("div", { class: "case-dialog__body", tabindex: "-1" });
  const dialog = h(
    "dialog",
    { class: "case-dialog", "aria-labelledby": "case-dialog-title", "data-accent": accent },
    h(
      "div",
      { class: "case-dialog__sheet" },
      h("div", { class: "case-dialog__chrome" }, eyebrow, close),
      body,
    ),
  );
  return { dialog, body, eyebrow };
}

function closeIcon(): SVGElement {
  return svg(
    "svg",
    {
      width: "16",
      height: "16",
      viewBox: "0 0 16 16",
      fill: "none",
      "aria-hidden": "true",
      focusable: "false",
    },
    svg("path", {
      d: "M3.5 3.5l9 9M12.5 3.5l-9 9",
      stroke: "currentColor",
      "stroke-width": "1.5",
      "stroke-linecap": "round",
    }),
  );
}

/** happy-dom and old browsers may lack the native dialog API. Fall back to the `open` attribute. */
function nativeShow(dialog: HTMLDialogElement): void {
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
}

function nativeClose(dialog: HTMLDialogElement): void {
  if (!dialog.open) return;
  if (typeof dialog.close === "function") dialog.close();
  else dialog.removeAttribute("open");
}

function currentHash(): string {
  return typeof location === "undefined" ? "" : location.hash;
}

function hasHistory(): boolean {
  return typeof history !== "undefined" && typeof history.pushState === "function";
}

function pushHash(id: string): void {
  if (hasHistory()) history.pushState(null, "", `#work/${id}`);
}

function replaceHash(id: string): void {
  if (hasHistory()) history.replaceState(history.state, "", `#work/${id}`);
}

/** Removes the hash without a scroll jump and without a new entry. */
function removeHash(): void {
  if (hasHistory()) history.replaceState(history.state, "", location.pathname + location.search);
}

// ---- body rendering -----------------------------------------------------

/**
 * Renders one part of a study in Apple's modal style: a large heading, an optional framed screen, the part's text
 * (process as numbered steps), and, for results, the facts and links. A pager leads to the study's next part.
 * Pure: no listeners, no global state. Headings come from content (I1).
 */
export function renderPartBody(
  study: CaseStudy,
  card: CaseCard,
  ui: UiCopy,
  next?: CaseCard,
): DocumentFragment {
  const detail = card.detail!;
  const shot = detail.shot === undefined ? undefined : study.shots[detail.shot];
  const fragment = document.createDocumentFragment();
  fragment.append(
    h(
      "article",
      { class: "case" },
      h("h2", { id: "case-dialog-title", class: "case__title" }, detail.heading),
      shot ? h("div", { class: "case__stage" }, renderDevice(shot, { caption: true })) : null,
      detail.part === "process"
        ? renderSteps(study.process)
        : h(
            "div",
            { class: "case__prose" },
            ...(detail.part === "objective" ? [study.objective] : study.results).map((text) =>
              h("p", {}, text),
            ),
          ),
      detail.facts ? renderMeta(study, ui) : null,
      detail.facts ? renderFacts(study) : null,
      detail.facts ? renderLinks(study) : null,
    ),
  );
  if (next) fragment.append(renderPager(next, ui));
  return fragment;
}

function metaItem(term: string, value: string): HTMLElement {
  return h("div", { class: "case__meta-item" }, h("dt", {}, term), h("dd", {}, value));
}

function renderMeta(study: CaseStudy, ui: UiCopy): HTMLElement {
  const heads = ui.caseHeadings;
  return h(
    "dl",
    { class: "case__meta" },
    metaItem(heads.role, study.role),
    metaItem(heads.platform, study.platform),
    metaItem(heads.stack, study.stack.join(", ")),
  );
}

function renderFacts(study: CaseStudy): HTMLElement | null {
  if (study.facts.length === 0) return null;
  return h(
    "ul",
    { class: "case__facts" },
    ...study.facts.map((fact) =>
      h(
        "li",
        {},
        h("strong", { class: "case__fact-value" }, fact.value),
        h("span", { class: "case__fact-label" }, fact.label),
      ),
    ),
  );
}

function renderSteps(steps: readonly string[]): HTMLElement {
  return h(
    "ol",
    { class: "case__steps" },
    ...steps.map((text, index) =>
      h(
        "li",
        { class: "case__step" },
        h("span", { class: "case__step-n", "aria-hidden": "true" }, String(index + 1)),
        h("p", {}, text),
      ),
    ),
  );
}

function renderLinks(study: CaseStudy): HTMLElement | null {
  if (study.links.length === 0) return null;
  return h(
    "p",
    { class: "case__links" },
    ...study.links.map((link) =>
      h(
        "a",
        { class: "link-arrow", href: link.href, target: "_blank", rel: "noopener noreferrer" },
        link.label,
        h("span", { "aria-hidden": "true" }, " ↗"),
      ),
    ),
  );
}

function renderPager(next: CaseCard, ui: UiCopy): HTMLElement {
  return h(
    "nav",
    { class: "case__pager", "aria-label": ui.casePager },
    h(
      "button",
      { type: "button", class: "case__next", "data-case-next": next.id },
      h("span", { class: "case__next-label" }, ui.actions.nextPart),
      h("span", { class: "case__next-name" }, next.detail!.heading),
    ),
  );
}

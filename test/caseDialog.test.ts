import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { CaseDialog } from "../src/components/caseDialog.ts";
import { caseStudies } from "../src/content/caseStudies.ts";
import { ui } from "../src/content/ui.ts";

// I5: one dialog, opened only through CaseDialog. Each test binds and cleans up so no instance leaks.
describe("CaseDialog", () => {
  let cleanup: (() => void) | undefined;
  beforeEach(() => {
    cleanup?.();
    cleanup = undefined;
    document.body.replaceChildren();
  });

  it("appends exactly one closed dialog with a scroll body", () => {
    const d = new CaseDialog(document.body, caseStudies, ui);
    cleanup = d.bind(document.body);
    expect(document.querySelectorAll("dialog").length).toBe(1);
    expect(document.querySelector("dialog")!.open).toBe(false);
    expect(document.querySelector("dialog .case-dialog__body")).not.toBeNull();
  });

  it("refuses a second instance while one is bound", () => {
    const d = new CaseDialog(document.body, caseStudies, ui);
    cleanup = d.bind(document.body);
    expect(() => new CaseDialog(document.body, caseStudies, ui)).toThrow();
  });

  it("throws on an unknown id before any change", () => {
    const d = new CaseDialog(document.body, caseStudies, ui);
    cleanup = d.bind(document.body);
    expect(() => d.open("nope")).toThrow();
    expect(d.openId).toBeNull();
  });

  it("opens, swaps, and closes", () => {
    const d = new CaseDialog(document.body, caseStudies, ui);
    cleanup = d.bind(document.body);
    d.open(caseStudies[0]!.id);
    expect(d.openId).toBe(caseStudies[0]!.id);
    d.open(caseStudies[1]!.id);
    expect(d.openId).toBe(caseStudies[1]!.id);
    expect(document.querySelectorAll("dialog").length).toBe(1);
    d.close();
    expect(d.openId).toBeNull();
  });

  afterEach(() => {
    history.replaceState(null, "", location.pathname);
  });

  it("ignores an unknown hash without throwing", () => {
    location.hash = "#work/does-not-exist";
    const d = new CaseDialog(document.body, caseStudies, ui);
    expect(() => {
      cleanup = d.bind(document.body);
    }).not.toThrow();
    expect(d.openId).toBeNull();
    expect(document.querySelector("dialog")!.open).toBe(false);
  });

  it("closes on Esc (cancel) and releases the scroll lock", async () => {
    const d = new CaseDialog(document.body, caseStudies, ui);
    cleanup = d.bind(document.body);
    d.open(caseStudies[0]!.id);
    expect(document.documentElement.style.overflow).toBe("hidden");
    const cancel = new Event("cancel", { cancelable: true });
    document.querySelector("dialog")!.dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
    expect(d.openId).toBeNull();
    await vi.waitFor(() => expect(document.documentElement.style.overflow).toBe(""));
    expect(document.querySelector("dialog")!.open).toBe(false);
  });

  it("cleanup closes an open dialog and releases the scroll lock", () => {
    const d = new CaseDialog(document.body, caseStudies, ui);
    const stop = d.bind(document.body);
    d.open(caseStudies[0]!.id);
    const dialog = document.querySelector("dialog")!;
    expect(dialog.open).toBe(true);
    stop();
    expect(dialog.open).toBe(false);
    expect(d.openId).toBeNull();
    expect(document.documentElement.style.overflow).toBe("");
    // The singleton is free again.
    const again = new CaseDialog(document.body, caseStudies, ui);
    cleanup = again.bind(document.body);
  });

  it("opens a card's part and swaps to the next part from the pager", () => {
    const d = new CaseDialog(document.body, caseStudies, ui);
    cleanup = d.bind(document.body);
    const study = caseStudies[0]!;
    const parts = study.cards.filter((c) => c.detail);
    d.open(study.id, undefined, parts[0]!.id);
    expect(d.openPart).toBe(parts[0]!.id);
    const next = document.querySelector<HTMLButtonElement>("[data-case-next]")!;
    expect(next.dataset.caseNext).toBe(parts[1]!.id);
    next.click();
    expect(d.openId).toBe(study.id);
    expect(d.openPart).toBe(parts[1]!.id);
    expect(document.querySelector(".case__title")!.textContent).toBe(parts[1]!.detail!.heading);
    expect(document.querySelectorAll("dialog").length).toBe(1);
  });

  it("throws on an unknown part before any change", () => {
    const d = new CaseDialog(document.body, caseStudies, ui);
    cleanup = d.bind(document.body);
    expect(() => d.open(caseStudies[0]!.id, undefined, "nope")).toThrow();
    expect(d.openId).toBeNull();
  });
});

import { describe, expect, it } from "vite-plus/test";
import { h } from "../src/lib/dom.ts";

// I8: strings are text, never parsed as HTML.
describe("h", () => {
  it("sets string children as text", () => {
    const el = h("p", {}, "<b>x</b>");
    expect(el.querySelector("b")).toBeNull();
    expect(el.textContent).toBe("<b>x</b>");
  });
  it("skips falsy children and sets attributes", () => {
    const el = h("a", { href: "/x", class: "a b", hidden: false }, null, "ok", false);
    expect(el.getAttribute("href")).toBe("/x");
    expect(el.className).toBe("a b");
    expect(el.hasAttribute("hidden")).toBe(false);
    expect(el.textContent).toBe("ok");
  });
});

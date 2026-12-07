import { createCn } from "cn/config";

/**
 * `cn` that knows the brand theme names, so a merge keeps them. The plain `cn` reads `text-caption` as a color and
 * `rounded-card` as unknown, so it drops a brand size next to a registry size (or keeps both). Every component imports
 * this one (verify.sh). Keep these lists in step with the `--text-*`, `--radius-*`, `--shadow-*` and `--spacing-*`
 * names in src/styles/tokens.css.
 */
export const cn = createCn({
  extend: {
    theme: {
      text: [
        "display",
        "headline",
        "heading",
        "title",
        "title-sm",
        "subtitle",
        "statement",
        "stat",
        "stat-sm",
        "chip",
        "body",
        "caption",
        "label",
      ],
      radius: ["card", "inner", "pill", "badge"],
      shadow: ["ring", "ring-strong", "lift", "sheet"],
      spacing: [
        "card",
        "group",
        "gutter",
        "hero",
        "hero-end",
        "hero-name",
        "intro",
        "page",
        "tile",
      ],
    },
  },
});

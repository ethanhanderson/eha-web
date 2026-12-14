# CAVEATS

- C1 — I1 is only partly checked: the verifier flags 3-word capitalized literals in sections/components, not shorter copy.
- C8 — There is no Playwright e2e test (reduced motion, expand and collapse, viewport fit). These were checked by hand in a browser. Playwright is not installed on this Mac.
- C10 — `src/icons/nucleo.ts` is generated and still holds icons that the page no longer uses. Regenerate it with only the used names if bundle size matters.

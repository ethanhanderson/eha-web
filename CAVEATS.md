# CAVEATS

- C1 — I1 is only partly checked: the verifier flags 3-word capitalized literals in sections/components, not shorter copy. Waits for a lint rule if copy drift shows up.
- C2 — I7 (no invented facts) is prose only; it needs a human read of `caseStudies.ts` against the worksheet.
- C3 — Device frames are not Apple's official bezels yet: the iPhone frame is Simulator chrome and the display frame is a plain placeholder, because the Apple bezel DMGs need Ethan to accept their license. Sunday Manager uses his lifestyle mockup photo, because the app needs a login.
- C6 — `ui.availability` ("Open to junior roles, January 2027") is my wording; Ethan has not confirmed it.
- C8 — The planned Playwright e2e test (dialog history, focus, 390px overflow, reduced motion) is not written; these were checked by hand in a browser. Playwright is not installed on this Mac.

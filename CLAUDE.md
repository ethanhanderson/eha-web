# Commands

This repo uses Vite+ (`vp`) instead of calling pnpm, Vite, or Vitest directly. Docs: `node_modules/vite-plus/docs`.

- Install: `vp install`
- Dev server: `vp dev` (http://localhost:5420)
- One test file: `vp test test/hero.test.ts`
- Before finishing: `vp check`, `vp test`, `sh scripts/verify.sh`, `vp build`

# Not in the code

- A push to `main` deploys www.ehadev.com through Vercel. Other branches get a preview deployment.
- `main` (the published portfolio) and `3d-scene` (the desert scene) share no history, so neither can merge into the other.
- Older docs in this branch call it `bento-desert`. That is the same branch, renamed to `3d-scene`.

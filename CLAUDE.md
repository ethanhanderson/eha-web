# Commands

This repo uses Vite+ (`vp`) instead of calling pnpm, Vite, or Vitest directly. Docs: `node_modules/vite-plus/docs`.

- Install: `vp install`
- Dev server: `vp dev` (http://localhost:5421)
- One test file: `vp test test/content.test.ts`
- Before finishing: `vp check`, `vp test`, `sh scripts/verify.sh`, `vp build`

# Not in the code

- A push to `main` deploys www.ehadev.com through Vercel. Other branches get a preview deployment.
- `main` (the published portfolio) and `3d-scene` (the desert scene) share no history, so neither can merge into the other.
- `DESIGN.md` and `REPO_MAP.md` mention the branches `shadcn-base`, `shader-poster`, and `bento-desert`. `shadcn-base` became `main`, `bento-desert` became `3d-scene`, and `shader-poster` was retired.

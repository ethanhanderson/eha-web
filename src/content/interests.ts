import type { InterestGroup, PhotoSet } from "./types.ts";

// Sources (I7): ehadev.com (the three tool groups) and the capabilities README
// (07-Capabilities-Format/README-profile-updated.md). Nothing here is invented.
// Logos come from simple-icons; Better Auth and Codex have none there, so they use a Nucleo icon.
export const interests: readonly InterestGroup[] = [
  {
    id: "frontend",
    title: "Front end",
    items: [
      { name: "Next.js", logo: "nextjs" },
      { name: "Vue.js", logo: "vue" },
      { name: "React", logo: "react" },
      { name: "shadcn/ui", logo: "shadcn" },
      { name: "Tailwind CSS", logo: "tailwind" },
      { name: "Vercel", logo: "vercel" },
    ],
  },
  {
    id: "backend",
    title: "Back end",
    items: [
      { name: "Node.js", logo: "node" },
      { name: "Express.js", logo: "express" },
      { name: "Supabase", logo: "supabase" },
      { name: "PostgreSQL", logo: "postgresql" },
      { name: "MongoDB", logo: "mongodb" },
      { name: "Postman", logo: "postman" },
      { name: "Better Auth", icon: "shield-check" },
    ],
  },
  {
    id: "mobile",
    title: "Mobile",
    items: [
      { name: "Swift", logo: "swift" },
      { name: "SwiftUI", logo: "swift" },
      { name: "Xcode", logo: "xcode" },
      { name: "Expo", logo: "expo" },
      { name: "React Native", logo: "react" },
    ],
  },
  {
    // The agent tools Ethan builds products with (Ethan, 2026-12-03), checked on each maker's site: Claude Code
    // (claude.com/product/claude-code), Codex (openai.com/codex), Cursor (cursor.com), OpenCode (opencode.ai), Rex by
    // Superlogical (superlogical.com/rex), Paper (paper.design), and pen.dev (pen.dev, formerly Pencil). Codex has no
    // free brand mark and pen.dev's is an image, so they use Nucleo icons.
    id: "ai",
    title: "AI agents",
    items: [
      { name: "Claude Code", logo: "claude" },
      { name: "Codex", icon: "code" },
      { name: "Cursor", logo: "cursor" },
      { name: "OpenCode", logo: "opencode" },
      { name: "Rex", logo: "rex" },
      { name: "Paper", logo: "paper" },
      { name: "pen.dev", icon: "pen-nib" },
    ],
  },
];

// Ethan's own photos, cropped to 16:10 and mixed: iPhone shots from his Photos library (2023-2026)
// and Sony a6100 shots from his Lightroom library. Alt text describes each frame; no place names are claimed.
export const photoSet: PhotoSet = {
  title: "Outside",
  lead: "Photos I took on my phone and my Sony a6100.",
  photos: [
    {
      src: "/photos/red-mountain.webp",
      alt: "A red rock mountain lit by low sun above desert scrub.",
    },
    {
      src: "/photos/snowy-peak.webp",
      alt: "A rocky mountain peak streaked with snow above a green valley and a lone spruce.",
    },
    {
      src: "/photos/palm-dusk.webp",
      alt: "Palm tree silhouettes against a pink and blue dusk sky.",
    },
    {
      src: "/photos/valley-cabins.webp",
      alt: "Two old log cabins in a wide mountain valley, with forest and a distant peak under summer clouds.",
    },
    {
      src: "/photos/canyon-overlook.webp",
      alt: "A wide canyon of red sandstone cliffs and green forest under a blue sky.",
    },
    {
      src: "/photos/ponderosa-pines.webp",
      alt: "Tall ponderosa pines in a sunny clearing of dry grass.",
    },
    {
      src: "/photos/launch-trail.webp",
      alt: "The glowing plume of a rocket launch spreads across the night sky above a tiled roof.",
    },
    {
      src: "/photos/twin-peaks.webp",
      alt: "Twin snow-streaked peaks under a clear blue sky, above a dense spruce forest.",
    },
    {
      src: "/photos/overpass-sunset.webp",
      alt: "A divided road with streetlights runs toward the horizon under an orange sunset sky.",
    },
    {
      src: "/photos/spruce-ridge.webp",
      alt: "A tall spruce in the foreground of a forested ridge under bright white clouds.",
    },
    {
      src: "/photos/palo-verde-peak.webp",
      alt: "The curved green branches of a palo verde tree frame a desert peak and saguaros.",
    },
    {
      src: "/photos/sandstone-overhang.webp",
      alt: "A red sandstone overhang with layered rock and green brush against a blue sky.",
    },
    {
      src: "/photos/canal-night.webp",
      alt: "A canal at night reflects warm streetlights under a hazy moon.",
    },
    {
      src: "/photos/spruce-slope.webp",
      alt: "Dark spruce trees on a green slope below a rocky, snow-patched mountain.",
    },
    {
      src: "/photos/ridge-sunset.webp",
      alt: "A dark forested ridge with a winding road below a band of orange sunset light.",
    },
    {
      src: "/photos/alpine-range.webp",
      alt: "A jagged alpine range with snowfields above slopes of spruce and aspen.",
    },
  ].map((p) => ({ ...p, width: 1600, height: 1000 })),
};

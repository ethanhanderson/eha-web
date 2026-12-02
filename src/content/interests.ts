import type { InterestGroup, PhotoSet } from "./types.ts";

// Sources (I7): ehadev.com (the three tool groups) and the capabilities README
// (07-Capabilities-Format/README-profile-updated.md). Nothing here is invented.
// Logos come from simple-icons; Cursor and Better Auth have none there, so they use a Nucleo icon.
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
      { name: "Cursor", icon: "sparkle" },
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
];

// Ethan's own photos from his Lightroom library (Sony a6100), color-balanced and cropped to 16:10.
// Alt text describes what is in each frame; no place names are claimed.
export const photoSet: PhotoSet = {
  title: "Outside",
  lead: "Photos I took in the mountains, on a Sony a6100.",
  photos: [
    {
      src: "/photos/snowy-peak.webp",
      alt: "A rocky mountain peak streaked with snow above a green valley and a lone spruce.",
    },
    {
      src: "/photos/valley-cabins.webp",
      alt: "Two old log cabins in a wide mountain valley, with forest and a distant peak under summer clouds.",
    },
    {
      src: "/photos/twin-peaks.webp",
      alt: "Twin snow-streaked peaks under a clear blue sky, above a dense spruce forest.",
    },
    {
      src: "/photos/ponderosa-pines.webp",
      alt: "Tall ponderosa pines in a sunny clearing of dry grass.",
    },
    {
      src: "/photos/spruce-ridge.webp",
      alt: "A tall spruce in the foreground of a forested ridge under bright white clouds.",
    },
    {
      src: "/photos/spruce-slope.webp",
      alt: "Dark spruce trees on a green slope below a rocky, snow-patched mountain.",
    },
    {
      src: "/photos/sandstone-overhang.webp",
      alt: "A red sandstone overhang with layered rock and green brush against a blue sky.",
    },
    {
      src: "/photos/alpine-range.webp",
      alt: "A jagged alpine range with snowfields above slopes of spruce and aspen.",
    },
  ].map((p) => ({ ...p, width: 1600, height: 1000 })),
};

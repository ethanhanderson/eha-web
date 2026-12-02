import type { InterestGroup } from "./types.ts";

// Sources (I7): ehadev.com (Interests list and the three tool groups) and the capabilities README
// (07-Capabilities-Format/README-profile-updated.md, "Interests"). Nothing here is invented.
export const interests: readonly InterestGroup[] = [
  {
    id: "interests",
    title: "Interests",
    items: [
      { name: "Front end" },
      { name: "Back end" },
      { name: "Relational databases" },
      { name: "Application design" },
      { name: "UI design" },
      { name: "UX design" },
      { name: "Native apps" },
      { name: "Verifiable AI coding" },
      { name: "Church production tools" },
    ],
  },
  {
    id: "frontend",
    title: "Front end",
    items: ["Next.js", "Vue.js", "React", "shadcn/ui", "Tailwind CSS", "Vercel", "Cursor"].map(
      (name) => ({ name }),
    ),
  },
  {
    id: "backend",
    title: "Back end",
    items: [
      "Node.js",
      "Express.js",
      "Supabase",
      "PostgreSQL",
      "MongoDB",
      "Postman",
      "Better Auth",
    ].map((name) => ({ name })),
  },
  {
    id: "mobile",
    title: "Mobile",
    items: ["Swift", "SwiftUI", "Xcode", "Expo", "React Native"].map((name) => ({ name })),
  },
];

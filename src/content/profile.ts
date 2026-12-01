import type { Profile } from "./types.ts";

// Source: 01-Brand-Identity/03-brand-toolkit.md, 07-Capabilities-Format/README-profile-updated.md,
// 06-Stationery-Resume/html/creative-resume.html. The phone number is left out on purpose.
export const profile: Profile = {
  name: "Ethan Anderson",
  role: "Junior Web Developer",
  location: "Phoenix, AZ",
  timeZone: "America/Phoenix",
  intro:
    "I build AI-assisted web apps for collaborative teams, then review, test, and correct them before they ship.",
  about: [
    "I practice AI-assisted web development for collaborative teams. My work is precise and direct, and teammates can feel assured because the impact is reliable. What sets it apart is that it’s verifiable: I ship with AI speed, then review, test, and correct before anything leaves my desk.",
    "Right now I’m building with TypeScript, React, and Next.js on Supabase and PostgreSQL, plus Swift and SwiftUI for native apps. I’m finishing a BS in Web Development at ASU, expected December 2026.",
    "I’m moving from web into desktop and native apps, and I care most about tools for church and live-production teams.",
  ],
  positioning: "AI-assisted web development for collaborative teams.",
  attributes: ["Precise", "Direct", "Assured", "Reliable", "Verifiable"],
  email: "ethan@ehadev.com",
  links: [
    { label: "GitHub", href: "https://github.com/ethanhanderson" },
    { label: "LinkedIn", href: "https://linkedin.com/in/ehadev" },
  ],
  education: [
    { school: "Arizona State University", degree: "BS, Web Development", year: "2026" },
    { school: "Mesa Community College", degree: "AAS, Web Development", year: "2024" },
  ],
  experience: [
    {
      org: "Chick-fil-A",
      role: "Back-of-House Team Leader",
      dates: "2021 – Present",
      summary:
        "Promoted to Team Leader within the first year. I run peak-volume kitchen flow, train new hires, and improve prep so the line stays ahead of tickets.",
    },
  ],
  skills: [
    { group: "Languages", items: ["HTML", "CSS", "JavaScript", "TypeScript", "Swift"] },
    { group: "Frontend", items: ["React", "Next.js", "Vue.js", "Tailwind CSS", "SwiftUI"] },
    { group: "Backend", items: ["Node.js", "Express.js", "Supabase", "Better-Auth"] },
    { group: "Data", items: ["PostgreSQL", "MySQL", "MongoDB"] },
    { group: "Workflow", items: ["Git", "Vercel", "XCTest", "Cursor", "MCP"] },
  ],
};

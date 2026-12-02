/** Section anchors. The nav, the scroll-spy, and the sections all use these (one name per concept). */
export const SECTION_IDS = {
  intro: "intro",
  work: "work",
  skills: "skills",
  process: "process",
  about: "about",
  contact: "contact",
} as const;

export type SectionId = (typeof SECTION_IDS)[keyof typeof SECTION_IDS];

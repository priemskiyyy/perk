import type { Section } from "src/types/Section";
import type { SectionId } from "src/types/SectionId";

export const SECTIONS: Record<SectionId, Section> = {
  app: { number: 1, title: "Unlock a feature", label: "Try it" },
  accounts: { number: 2, title: "One account at a time", label: "Accounts" },
  evidence: { number: 3, title: "Only what can be proven", label: "Evidence" },
  lab: { number: 4, title: "Break your API", label: "Lab" },
  timeline: { number: 5, title: "Watch it happen", label: "Timeline" },
};

export const SECTION_IDS: SectionId[] = [
  "app",
  "accounts",
  "evidence",
  "lab",
  "timeline",
];

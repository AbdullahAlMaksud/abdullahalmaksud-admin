import type { CvEntry, CvSection } from "@/lib/api/cv";

export function classicEntryHeading(section: CvSection, entry: CvEntry) {
  return section.type === "experience" && entry.organization
    ? entry.organization
    : entry.title;
}

export function classicEntryDetails(section: CvSection, entry: CvEntry) {
  return [
    section.type === "experience" && entry.organization
      ? entry.title
      : entry.organization,
    entry.location,
  ]
    .filter(Boolean)
    .join(" | ");
}

export const cvEntryDates = (entry: CvEntry) =>
  [entry.startDate, entry.endDate].filter(Boolean).join(" - ");

export const classicLabeledRow = (section: CvSection, entry: CvEntry) =>
  ["skills", "custom"].includes(section.type) &&
  !!entry.title &&
  !!entry.description &&
  !entry.organization &&
  !entry.location &&
  !entry.startDate &&
  !entry.endDate &&
  !entry.url &&
  !entry.bullets.some(Boolean);

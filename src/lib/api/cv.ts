import { apiClient } from "./client";

export type CvFocus = "it" | "design" | "writing" | "custom";
export type CvSectionType =
  | "summary"
  | "experience"
  | "education"
  | "skills"
  | "projects"
  | "publications"
  | "languages"
  | "custom";
export interface CvEntry {
  id: string;
  title: string;
  organization: string;
  location: string;
  startDate: string;
  endDate: string;
  url: string;
  description: string;
  bullets: string[];
}
export interface CvSection {
  id: string;
  type: CvSectionType;
  title: string;
  visible: boolean;
  startOnNewPage?: boolean;
  entries: CvEntry[];
}
export interface CvDocument {
  name: string;
  focus: CvFocus;
  language: "en" | "bn";
  profile: {
    fullName: string;
    headerNote?: string;
    headline: string;
    email: string;
    phone: string;
    location: string;
    website: string;
    photoPath: string;
    links: { label: string; url: string }[];
  };
  sections: CvSection[];
  layout: {
    theme: "sans" | "serif" | "compact" | "classic";
    pageSize: "A4" | "LETTER";
    showPhoto: boolean;
    showPageNumbers: boolean;
  };
}
export interface CvRecord extends CvDocument {
  id: string;
  revision: number;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  sync: {
    status: "pending" | "synced" | "failed";
    revision?: number;
    path?: string;
    repository?: string;
    message?: string;
  };
}
export const getCvs = (archived = false) =>
  apiClient.get<{ data: CvRecord[] }>(
    `/api/v1/cvs${archived ? "?archived=true" : ""}`,
  );
export const saveCv = (document: CvDocument, current?: CvRecord | null) =>
  current
    ? apiClient.put<{ data: CvRecord }>(`/api/v1/cvs/${current.id}`, {
        ...document,
        expectedRevision: current.revision,
      })
    : apiClient.post<{ data: CvRecord }>("/api/v1/cvs", document);
export const syncCv = (id: string) =>
  apiClient.post<{ data: CvRecord }>(`/api/v1/cvs/${id}/sync`);
export const duplicateCv = (id: string, name: string) =>
  apiClient.post<{ data: CvRecord }>(`/api/v1/cvs/${id}/duplicate`, { name });
export const archiveCv = (record: CvRecord) =>
  apiClient.post<{ data: CvRecord }>(
    `/api/v1/cvs/${record.id}/${record.archived ? "restore" : "archive"}`,
    { expectedRevision: record.revision },
  );

export interface ResumeSelection {
  version: number;
  active: boolean;
  cvId: string | null;
  cvRevision?: number;
  cvName?: string;
  publishedAt?: string;
}
export const getResumeSelection = () =>
  apiClient.get<{ data: ResumeSelection }>("/api/v1/cvs/publication");
export const publishCvResume = (
  record: CvRecord,
  pdf: Blob,
  version: number,
) => {
  const body = new FormData();
  body.append("pdf", pdf, "resume.pdf");
  body.append("expectedRevision", String(record.revision));
  body.append("expectedVersion", String(version));
  return apiClient.post<{ data: ResumeSelection }>(
    `/api/v1/cvs/${record.id}/publication`,
    body,
  );
};
export const removeCvResume = (version: number) =>
  apiClient.delete<{ data: ResumeSelection }>("/api/v1/cvs/publication", {
    body: JSON.stringify({ expectedVersion: version }),
  });

export const cvSectionTypes: CvSectionType[] = [
  "summary",
  "experience",
  "education",
  "skills",
  "projects",
  "publications",
  "languages",
  "custom",
];
export const cvSectionNames = {
  en: {
    summary: "Profile",
    experience: "Experience",
    education: "Education",
    skills: "Skills",
    projects: "Projects",
    publications: "Publications",
    languages: "Languages",
    custom: "Additional information",
  },
  bn: {
    summary: "পরিচিতি",
    experience: "অভিজ্ঞতা",
    education: "শিক্ষা",
    skills: "দক্ষতা",
    projects: "প্রজেক্ট",
    publications: "প্রকাশনা",
    languages: "ভাষা",
    custom: "অন্যান্য তথ্য",
  },
};
export const newCvEntry = (): CvEntry => ({
  id: crypto.randomUUID(),
  title: "",
  organization: "",
  location: "",
  startDate: "",
  endDate: "",
  url: "",
  description: "",
  bullets: [],
});
export const newCvSection = (
  type: CvSectionType,
  language: "en" | "bn" = "en",
): CvSection => ({
  id: crypto.randomUUID(),
  type,
  title: cvSectionNames[language][type],
  visible: true,
  entries: [newCvEntry()],
});
export function newCv(focus: CvFocus = "it"): CvDocument {
  const sectionOrder: CvSectionType[] =
    focus === "writing"
      ? [
          "summary",
          "publications",
          "experience",
          "education",
          "skills",
          "languages",
        ]
      : focus === "design"
        ? ["summary", "projects", "experience", "skills", "education"]
        : ["summary", "experience", "projects", "skills", "education"];
  return {
    name:
      focus === "writing"
        ? "Writing applications"
        : focus === "design"
          ? "Design applications"
          : focus === "custom"
            ? "New CV"
            : "IT applications",
    focus,
    language: "en",
    profile: {
      fullName: "Abdullah Al Maksud",
      headline: "",
      email: "",
      phone: "",
      location: "",
      website: "https://abdullahalmaksud.com",
      photoPath: "",
      links: [],
    },
    sections: sectionOrder.map((type) => newCvSection(type)),
    layout: {
      theme:
        focus === "writing" ? "serif" : focus === "design" ? "compact" : "sans",
      pageSize: "A4",
      showPhoto: false,
      showPageNumbers: false,
    },
  };
}
export const cvEntryHasContent = (entry: CvEntry) =>
  Boolean(
    entry.title ||
    entry.organization ||
    entry.location ||
    entry.startDate ||
    entry.endDate ||
    entry.url ||
    entry.description ||
    entry.bullets.some(Boolean),
  );

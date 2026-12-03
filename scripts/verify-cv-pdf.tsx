import React from "react";
import fs from "node:fs";
import path from "node:path";
import { renderToBuffer } from "@react-pdf/renderer";
import {
  CvPdfDocument,
  registerCvFonts,
} from "../src/components/modules/cv/cv-pdf-document";
import { newCv, newCvEntry, type CvDocument } from "../src/lib/api/cv";

const root = path.resolve(
  process.cwd().endsWith("AbdullahAlMaksudServer")
    ? ".."
    : process.cwd().endsWith("AbdullahAlMaksudAdmin")
      ? ".."
      : ".",
);
const output = path.join(root, ".bilingual-work/cv-pdfs");
fs.mkdirSync(output, { recursive: true });
registerCvFonts(path.join(root, "AbdullahAlMaksudAdmin/public/fonts"));
const base = newCv("it");
base.profile = {
  ...base.profile,
  fullName: "CV Rendering Verification",
  headline: "Frontend Engineer",
  email: "verification@example.test",
  location: "Dhaka, Bangladesh",
  links: [{ label: "GitHub", url: "https://github.com/example" }],
};
base.sections = base.sections.map((section) => ({
  ...section,
  entries: [
    {
      ...newCvEntry(),
      title:
        section.type === "experience"
          ? "Verification Engineer"
          : section.type === "education"
            ? "Verification qualification"
            : "",
      organization: ["experience", "education"].includes(section.type)
        ? "Fixture institution"
        : "",
      description:
        section.type === "summary"
          ? "A manual CV fixture for verifying single-column typography, readable hierarchy, section wrapping and clean PDF output."
          : section.type === "skills"
            ? "React, Next.js, TypeScript, accessible interface development."
            : "",
      bullets:
        section.type === "experience"
          ? [
              "Built and verified a manual CV workflow with independent application versions.",
              "Validated data persistence, private Markdown export and image options.",
            ]
          : [],
    },
  ],
}));
const cases: Array<{ name: string; cv: CvDocument; photo?: string }> = [];
cases.push({ name: "sans-a4", cv: structuredClone(base) });
const photo = structuredClone(base);
photo.layout.theme = "serif";
photo.layout.showPhoto = true;
photo.profile.photoPath = "images/profile/fixture.png";
cases.push({
  name: "serif-with-photo",
  cv: photo,
  photo: `data:image/png;base64,${fs.readFileSync(path.join(root, ".bilingual-work/upload-fixtures/cover-1.png")).toString("base64")}`,
});
const compact = structuredClone(base);
compact.layout.theme = "compact";
compact.layout.pageSize = "LETTER";
cases.push({ name: "compact-letter", cv: compact });
const long = structuredClone(base);
long.layout.showPageNumbers = true;
long.sections[1]!.entries = Array.from({ length: 12 }, (_, i) => ({
  ...newCvEntry(),
  title: `Verification role ${i + 1}`,
  organization: "Fixture organization",
  startDate: "2023",
  endDate: "Present",
  bullets: Array.from(
    { length: 4 },
    (_, j) =>
      `Verification responsibility ${i + 1}.${j + 1}: maintain clear source records, review manual changes, test predictable document output, and preserve every saved application version.`,
  ),
}));
cases.push({ name: "long-cv", cv: long });
const bn = structuredClone(base);
bn.language = "bn";
bn.profile.fullName = "আব্দুল্লাহ আল মাকসুদ";
bn.profile.headline = "ফ্রন্টএন্ড ইঞ্জিনিয়ার";
bn.sections = [
  {
    id: "bn-profile",
    type: "summary",
    title: "পরিচিতি",
    visible: true,
    entries: [
      {
        ...newCvEntry(),
        description:
          "বাংলা ও English লেখা দিয়ে একটি সাধারণ CV পরীক্ষা করা হচ্ছে। React, Next.js এবং TypeScript ব্যবহার করে ওয়েব অ্যাপ্লিকেশন তৈরি করি।",
      },
    ],
  },
  {
    id: "bn-skills",
    type: "skills",
    title: "দক্ষতা",
    visible: true,
    entries: [
      {
        ...newCvEntry(),
        bullets: [
          "ইন্টারফেস তৈরি ও পরীক্ষা",
          "প্রযুক্তি বিষয়ক লেখা ও সম্পাদনা",
        ],
      },
    ],
  },
];
cases.push({ name: "bengali", cv: bn });
// Exercise pre-base vowels, split vowels, mark positioning and wrapping in
// mixed-language CVs, including documents whose selected language is English.
const mixed = structuredClone(bn);
mixed.language = "en";
mixed.sections[0].entries[0].description = Array(6)
  .fill("শিক্ষার্থী ক্ষুদ্র প্রকল্পে কৌতূহল ও প্রযুক্তি নিয়ে কোড লেখেন। React CV.")
  .join(" ");
cases.push({ name: "bengali-wrapped", cv: mixed });
const classic = structuredClone(base);
classic.layout.theme = "classic";
classic.profile.headerNote = "Curriculum vitae of";
classic.sections[4].startOnNewPage = true;
cases.push({ name: "classic-page-break", cv: classic });
const classicPhoto = structuredClone(photo);
classicPhoto.layout.theme = "classic";
cases.push({ name: "classic-photo", cv: classicPhoto, photo: cases[1].photo });
const classicBn = structuredClone(bn);
classicBn.layout.theme = "classic";
cases.push({ name: "classic-bengali", cv: classicBn });
const classicLong = structuredClone(long);
classicLong.layout.theme = "classic";
cases.push({ name: "classic-long", cv: classicLong });
async function main() {
  for (const item of cases) {
    const buffer = await renderToBuffer(
      <CvPdfDocument cv={item.cv} photoSource={item.photo} />,
    );
    fs.writeFileSync(path.join(output, `${item.name}.pdf`), buffer);
    console.log(JSON.stringify({ name: item.name, bytes: buffer.length }));
  }
  fs.writeFileSync(
    path.join(output, "fixtures.json"),
    JSON.stringify(
      cases.map((item) => ({
        name: item.name,
        pageSize: item.cv.layout.pageSize,
        showPhoto: item.cv.layout.showPhoto,
      })),
      null,
      2,
    ),
  );
}
void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

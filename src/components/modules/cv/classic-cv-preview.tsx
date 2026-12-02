import { cvEntryHasContent, type CvDocument } from "@/lib/api/cv";
import { resolveAssetUrl } from "@/lib/asset-url";
import {
  classicEntryDetails,
  classicEntryHeading,
  classicLabeledRow,
  cvEntryDates,
} from "./classic-cv-layout";

export function ClassicCvPreview({
  cv,
  bengali,
}: {
  cv: CvDocument;
  bengali: boolean;
}) {
  const { profile } = cv;
  const contacts = [profile.location, profile.phone, profile.email].filter(
    Boolean,
  );
  const links = [
    ...profile.links,
    ...(profile.website
      ? [
          {
            label: profile.website
              .replace(/^https?:\/\//, "")
              .replace(/\/$/, ""),
            url: profile.website,
          },
        ]
      : []),
  ];
  return (
    <article
      className="mx-auto w-full min-w-[640px] max-w-[794px] bg-white text-[#111] shadow-sm"
      style={{
        padding: "74.7px",
        fontFamily: bengali
          ? "var(--font-purno-face), sans-serif"
          : "Arial, Helvetica, sans-serif",
        fontSize: "10.3pt",
        lineHeight: 1.24,
        overflowWrap: "anywhere",
      }}
    >
      <header className="mb-[34.7px] text-center">
        {cv.layout.showPhoto && profile.photoPath && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={resolveAssetUrl(profile.photoPath)}
            alt=""
            className="mx-auto mb-3 h-[102px] w-[83px] object-contain"
          />
        )}
        {profile.headerNote && (
          <p className="mb-[6.7px] italic" style={{ fontSize: "10.5pt" }}>
            {profile.headerNote}
          </p>
        )}
        <h1
          className="mb-1 font-bold"
          style={{ fontSize: "17.5pt", lineHeight: 1.15 }}
        >
          {profile.fullName}
        </h1>
        {profile.headline && (
          <p style={{ fontSize: "10.5pt" }}>{profile.headline}</p>
        )}
        {(contacts.length > 0 || links.length > 0) && (
          <p
            className="mt-[18.7px]"
            style={{ fontSize: "9pt", lineHeight: 1.5 }}
          >
            {contacts.join("  •  ")}
            {contacts.length > 0 && links.length > 0 ? "  •  " : ""}
            {links.map((link, i) => (
              <span key={`${link.url}-${i}`}>
                {i > 0 ? " | " : ""}
                <a
                  href={link.url}
                  className="underline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {link.label}
                </a>
              </span>
            ))}
          </p>
        )}
      </header>
      {cv.sections
        .filter((s) => s.visible && s.entries.some(cvEntryHasContent))
        .map((section) => (
          <section
            key={section.id}
            style={{
              marginTop: section.startOnNewPage
                ? 48
                : section.type === "summary"
                  ? 0
                  : 20,
              breakBefore: section.startOnNewPage ? "page" : undefined,
            }}
          >
            {section.type !== "summary" && (
              <h2
                className="mb-[5.3px] border-b border-[#999] pb-3 font-bold"
                style={{ fontSize: "12pt" }}
              >
                {section.title.toLocaleUpperCase(cv.language)}
              </h2>
            )}
            {section.entries
              .filter(cvEntryHasContent)
              .map((entry, index, entries) => {
                const heading = classicEntryHeading(section, entry),
                  details = classicEntryDetails(section, entry),
                  dates = cvEntryDates(entry);
                if (classicLabeledRow(section, entry))
                  return (
                    <div key={entry.id} className="mb-[2.7px] flex gap-4">
                      <strong className="w-[154.7px] shrink-0">
                        {entry.title}:
                      </strong>
                      <p className="min-w-0 flex-1 whitespace-pre-line">
                        {entry.description}
                      </p>
                    </div>
                  );
                return (
                  <div
                    key={entry.id}
                    className={
                      index === entries.length - 1 ? undefined : "mb-[14.7px]"
                    }
                  >
                    {(heading || dates) && (
                      <div className="flex items-baseline justify-between gap-4">
                        <h3
                          className="min-w-0 font-bold"
                          style={{ fontSize: "10.8pt" }}
                        >
                          {heading}
                        </h3>
                        {dates && (
                          <p className="shrink-0" style={{ fontSize: "9pt" }}>
                            {dates}
                          </p>
                        )}
                      </div>
                    )}
                    {details && (
                      <p
                        className="mb-2 mt-[2.7px] text-[#444]"
                        style={{ fontSize: "9.5pt" }}
                      >
                        {details}
                      </p>
                    )}
                    {entry.url && (
                      <p className="mb-2" style={{ fontSize: "9.5pt" }}>
                        <a
                          href={entry.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline"
                        >
                          {entry.url.replace(/^https?:\/\//, "")}
                        </a>
                      </p>
                    )}
                    {entry.description && (
                      <p className="mb-1 whitespace-pre-line">
                        {entry.description}
                      </p>
                    )}
                    {entry.bullets.filter(Boolean).length > 0 && (
                      <ul className="list-disc pl-[41px]">
                        {entry.bullets.filter(Boolean).map((bullet, i) => (
                          <li
                            key={i}
                            className="mb-[2.7px] whitespace-pre-line"
                          >
                            {bullet}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
          </section>
        ))}
    </article>
  );
}

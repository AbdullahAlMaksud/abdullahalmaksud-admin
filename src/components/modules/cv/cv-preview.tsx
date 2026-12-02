import { cvEntryHasContent, type CvDocument } from "@/lib/api/cv";
import { resolveAssetUrl } from "@/lib/asset-url";
import { ClassicCvPreview } from "./classic-cv-preview";

export function CvPreview({ cv }: { cv: CvDocument }) {
  const compact = cv.layout.theme === "compact";
  const bengali = /[\u0980-\u09ff]/.test(
    JSON.stringify([cv.profile, cv.sections]),
  );
  const profile = cv.profile;
  if (cv.layout.theme === "classic")
    return <ClassicCvPreview cv={cv} bengali={bengali} />;
  return (
    <article
      className="mx-auto w-full max-w-[794px] bg-white text-[#111] shadow-sm"
      style={{
        padding: compact ? "44px 48px" : "56px 58px",
        fontFamily: bengali
          ? "var(--font-purno-face), sans-serif"
          : cv.layout.theme === "serif"
            ? "'Times New Roman', Times, serif"
            : "Arial, Helvetica, sans-serif",
        fontSize: compact ? "10pt" : "10.5pt",
        lineHeight: 1.4,
      }}
    >
      <header className="space-y-1">
        {profile.headerNote && <p>{profile.headerNote}</p>}
        {cv.layout.showPhoto && profile.photoPath && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={resolveAssetUrl(profile.photoPath)}
            alt=""
            className="mb-3 h-[102px] w-[83px] object-contain object-left"
          />
        )}
        <h1
          style={{
            fontSize: compact ? "22pt" : "25pt",
            fontWeight: 700,
            lineHeight: 1.15,
          }}
        >
          {profile.fullName}
        </h1>
        {profile.headline && (
          <p style={{ fontSize: "12pt" }}>{profile.headline}</p>
        )}
        <p style={{ fontSize: "9.5pt" }}>
          {[profile.email, profile.phone, profile.location]
            .filter(Boolean)
            .join(" | ")}
        </p>
        <p style={{ fontSize: "9.5pt" }}>
          {[
            profile.website.replace(/^https?:\/\//, ""),
            ...profile.links.map((link) => link.label),
          ]
            .filter(Boolean)
            .join(" | ")}
        </p>
      </header>
      {cv.sections
        .filter(
          (section) =>
            section.visible && section.entries.some(cvEntryHasContent),
        )
        .map((section) => (
          <section key={section.id} style={{ marginTop: compact ? 16 : 21 }}>
            <h2 style={{ fontSize: "12pt", fontWeight: 700, marginBottom: 8 }}>
              {section.title}
            </h2>
            {section.entries.filter(cvEntryHasContent).map((entry) => (
              <div key={entry.id} className="mb-3">
                {entry.title && <h3 className="font-bold">{entry.title}</h3>}
                <p style={{ fontSize: "9.5pt" }}>
                  {[
                    entry.organization,
                    entry.location,
                    [entry.startDate, entry.endDate]
                      .filter(Boolean)
                      .join(" - "),
                  ]
                    .filter(Boolean)
                    .join(" | ")}
                </p>
                {entry.url && (
                  <p className="break-words" style={{ fontSize: "9.5pt" }}>
                    {entry.url.replace(/^https?:\/\//, "")}
                  </p>
                )}
                {entry.description && (
                  <p className="mt-1 whitespace-pre-line">
                    {entry.description}
                  </p>
                )}
                {entry.bullets.filter(Boolean).map((bullet, index) => (
                  <p key={index} className="mt-0.5 pl-2">
                    - {bullet}
                  </p>
                ))}
              </div>
            ))}
          </section>
        ))}
    </article>
  );
}

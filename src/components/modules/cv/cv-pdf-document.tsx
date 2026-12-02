import React from "react";
import {
  Document,
  Font,
  Image as PdfImage,
  Link,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import { cvEntryHasContent, type CvDocument } from "@/lib/api/cv";
import { ClassicCvPdf } from "./classic-cv-pdf";

export function registerCvFonts(base = "/fonts") {
  Font.register({
    family: "PurnoCV",
    fonts: [
      { src: `${base}/Purno Regular.ttf`, fontWeight: 400 },
      { src: `${base}/Purno Bold.ttf`, fontWeight: 700 },
    ],
  });
}
export const cvUsesBengali = (cv: CvDocument) =>
  /[\u0980-\u09ff]/.test(
    JSON.stringify([
      cv.profile,
      cv.sections.filter((section) => section.visible),
    ]),
  );

export function CvPdfDocument({
  cv,
  photoSource,
}: {
  cv: CvDocument;
  photoSource?: string;
}) {
  const bengali = cvUsesBengali(cv);
  if (cv.layout.theme === "classic")
    return <ClassicCvPdf cv={cv} photoSource={photoSource} bengali={bengali} />;
  const serif = cv.layout.theme === "serif";
  const compact = cv.layout.theme === "compact";
  const family = bengali ? "PurnoCV" : serif ? "Times-Roman" : "Helvetica";
  const bold = bengali ? "PurnoCV" : serif ? "Times-Bold" : "Helvetica-Bold";
  const styles = StyleSheet.create({
    page: {
      paddingTop: compact ? 34 : 42,
      paddingBottom: 40,
      paddingHorizontal: compact ? 38 : 44,
      fontFamily: family,
      fontSize: compact ? 10 : 10.5,
      color: "#111111",
    },
    name: {
      fontFamily: bold,
      fontWeight: bengali ? 700 : 400,
      fontSize: compact ? 22 : 25,
      lineHeight: 1.15,
      marginBottom: 4,
    },
    headline: { fontSize: compact ? 11 : 12, marginBottom: 5 },
    contact: { fontSize: compact ? 9 : 9.5, lineHeight: 1.5 },
    link: { color: "#111111", textDecoration: "none" },
    photo: {
      width: 62,
      height: 76,
      objectFit: "contain",
      objectPosition: "left",
      marginBottom: 10,
    },
    section: { marginTop: compact ? 12 : 16 },
    sectionTitle: {
      fontFamily: bold,
      fontWeight: bengali ? 700 : 400,
      fontSize: compact ? 11 : 12,
      marginBottom: 6,
    },
    entry: { marginBottom: compact ? 6 : 8 },
    entryTitle: {
      fontFamily: bold,
      fontWeight: bengali ? 700 : 400,
      fontSize: compact ? 10 : 10.5,
    },
    details: { fontSize: compact ? 9 : 9.5, marginBottom: 3 },
    paragraph: { marginBottom: 4 },
    bullet: { paddingLeft: 8, marginBottom: 4 },
    pageNumber: {
      // Keep inherited lineHeight unset: dynamic fixed text is remeasured on each page.
      position: "absolute",
      bottom: 20,
      left: 0,
      right: 0,
      textAlign: "center",
      fontSize: 8,
      height: 12,
      color: "#555555",
    },
  });
  const profile = cv.profile;
  const sections = cv.sections.filter(
    (section) => section.visible && section.entries.some(cvEntryHasContent),
  );
  return (
    <Document
      title={profile.fullName}
      author={profile.fullName}
      subject={profile.headline}
      language={cv.language}
    >
      <Page size={cv.layout.pageSize} style={styles.page} wrap>
        <View wrap={false}>
          {profile.headerNote && (
            <Text style={styles.headline}>{profile.headerNote}</Text>
          )}
          {cv.layout.showPhoto && photoSource && (
            <PdfImage src={photoSource} style={styles.photo} />
          )}
          <Text style={styles.name}>{profile.fullName}</Text>
          {profile.headline && (
            <Text style={styles.headline}>{profile.headline}</Text>
          )}
          {[profile.email, profile.phone, profile.location].some(Boolean) && (
            <Text style={styles.contact}>
              {[profile.email, profile.phone, profile.location]
                .filter(Boolean)
                .join(" | ")}
            </Text>
          )}
          {(profile.website || profile.links.length > 0) && (
            <Text style={styles.contact}>
              {profile.website && (
                <Link src={profile.website} style={styles.link}>
                  {profile.website.replace(/^https?:\/\//, "")}
                </Link>
              )}
              {profile.links.map((link, index) => (
                <React.Fragment key={`${link.url}-${index}`}>
                  {profile.website || index > 0 ? " | " : ""}
                  <Link src={link.url} style={styles.link}>
                    {link.label}
                  </Link>
                </React.Fragment>
              ))}
            </Text>
          )}
        </View>
        {sections.map((section, index) => (
          <View
            key={section.id}
            style={styles.section}
            break={index > 0 && !!section.startOnNewPage}
          >
            <Text style={styles.sectionTitle} minPresenceAhead={60}>
              {section.title}
            </Text>
            {section.entries.filter(cvEntryHasContent).map((entry) => (
              <View key={entry.id} style={styles.entry}>
                {(entry.title ||
                  entry.organization ||
                  entry.location ||
                  entry.startDate ||
                  entry.endDate) && (
                  <View wrap={false} minPresenceAhead={40}>
                    {entry.title && (
                      <Text style={styles.entryTitle}>{entry.title}</Text>
                    )}
                    {[
                      entry.organization,
                      entry.location,
                      entry.startDate,
                      entry.endDate,
                    ].some(Boolean) && (
                      <Text style={styles.details}>
                        {[
                          entry.organization,
                          entry.location,
                          [entry.startDate, entry.endDate]
                            .filter(Boolean)
                            .join(" - "),
                        ]
                          .filter(Boolean)
                          .join(" | ")}
                      </Text>
                    )}
                  </View>
                )}
                {entry.url && (
                  <Text style={styles.details}>
                    <Link src={entry.url} style={styles.link}>
                      {entry.url.replace(/^https?:\/\//, "")}
                    </Link>
                  </Text>
                )}
                {entry.description && (
                  <Text style={styles.paragraph} orphans={2} widows={2}>
                    {entry.description}
                  </Text>
                )}
                {entry.bullets.filter(Boolean).map((bullet, index) => (
                  <Text
                    key={index}
                    style={styles.bullet}
                    orphans={2}
                    widows={2}
                  >
                    - {bullet}
                  </Text>
                ))}
              </View>
            ))}
          </View>
        ))}
        {cv.layout.showPageNumbers && (
          <Text
            style={styles.pageNumber}
            fixed
            render={({ pageNumber, totalPages }) =>
              `${pageNumber} / ${totalPages}`
            }
          />
        )}
      </Page>
    </Document>
  );
}

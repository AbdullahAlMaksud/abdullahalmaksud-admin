import React from "react";
import {
  Document,
  Image as PdfImage,
  Link,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import { cvEntryHasContent, type CvDocument } from "@/lib/api/cv";
import {
  classicEntryDetails,
  classicEntryHeading,
  classicLabeledRow,
  cvEntryDates,
} from "./classic-cv-layout";

export function ClassicCvPdf({
  cv,
  photoSource,
  bengali,
}: {
  cv: CvDocument;
  photoSource?: string;
  bengali: boolean;
}) {
  const font = bengali ? "PurnoCV" : "Helvetica";
  const bold = bengali ? "PurnoCV" : "Helvetica-Bold";
  const styles = StyleSheet.create({
    page: {
      paddingTop: 56,
      paddingBottom: 48,
      paddingHorizontal: 56,
      fontFamily: font,
      fontSize: 10.3,
      color: "#111",
    },
    header: { textAlign: "center", marginBottom: 26 },
    note: {
      fontFamily: bengali ? font : "Helvetica-Oblique",
      fontSize: 10.5,
      marginBottom: 5,
    },
    name: {
      fontFamily: bold,
      fontWeight: bengali ? 700 : 400,
      fontSize: 17.5,
      lineHeight: 1.15,
      marginBottom: 3,
    },
    headline: { fontSize: 10.5 },
    contact: { fontSize: 9, marginTop: 14, lineHeight: 1.5 },
    link: { color: "#111", textDecoration: "underline" },
    photo: {
      alignSelf: "center",
      width: 62,
      height: 76,
      objectFit: "contain",
      marginBottom: 10,
    },
    section: { marginTop: 15 },
    sectionTitle: {
      fontFamily: bold,
      fontWeight: bengali ? 700 : 400,
      fontSize: 12,
      borderBottomWidth: 1,
      borderBottomColor: "#999",
      paddingBottom: 9,
      marginBottom: 4,
    },
    entry: { marginBottom: 11 },
    row: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "baseline",
      gap: 12,
    },
    heading: {
      fontFamily: bold,
      fontWeight: bengali ? 700 : 400,
      fontSize: 10.8,
      flexShrink: 1,
    },
    dates: { fontSize: 9, flexShrink: 0 },
    details: { fontSize: 9.5, color: "#444", marginTop: 2, marginBottom: 6 },
    paragraph: { marginBottom: 3 },
    label: {
      fontFamily: bold,
      fontWeight: bengali ? 700 : 400,
      width: 116,
      flexShrink: 0,
    },
    value: { flex: 1 },
    bulletParagraph: {
      marginLeft: 17,
      marginBottom: 2,
    },
    pageNumber: {
      position: "absolute",
      bottom: 20,
      left: 0,
      right: 0,
      textAlign: "center",
      fontSize: 8,
      height: 12,
      color: "#555",
    },
  });
  const { profile } = cv;
  const sections = cv.sections.filter(
    (s) => s.visible && s.entries.some(cvEntryHasContent),
  );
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
    <Document
      title={profile.fullName}
      author={profile.fullName}
      subject={profile.headline}
      language={cv.language}
    >
      <Page size={cv.layout.pageSize} style={styles.page} wrap>
        <View style={styles.header} wrap={false}>
          {cv.layout.showPhoto && photoSource && (
            <PdfImage src={photoSource} style={styles.photo} />
          )}
          {profile.headerNote && (
            <Text style={styles.note}>{profile.headerNote}</Text>
          )}
          <Text style={styles.name}>{profile.fullName}</Text>
          {profile.headline && (
            <Text style={styles.headline}>{profile.headline}</Text>
          )}
          {(contacts.length > 0 || links.length > 0) && (
            <Text style={styles.contact}>
              {contacts.join("  •  ")}
              {contacts.length > 0 && links.length > 0 ? "  •  " : ""}
              {links.map((link, i) => (
                <React.Fragment key={`${link.url}-${i}`}>
                  {i > 0 ? " | " : ""}
                  <Link src={link.url} style={styles.link}>
                    {link.label}
                  </Link>
                </React.Fragment>
              ))}
            </Text>
          )}
        </View>
        {sections.map((section, sectionIndex) => (
          <React.Fragment key={section.id}>
            {section.type !== "summary" && (
              <View
                style={section.startOnNewPage ? undefined : styles.section}
                break={sectionIndex > 0 && !!section.startOnNewPage}
                wrap={false}
                minPresenceAhead={55}
              >
                <Text style={styles.sectionTitle}>
                  {section.title.toLocaleUpperCase(cv.language)}
                </Text>
              </View>
            )}
            {section.entries
              .filter(cvEntryHasContent)
              .map((entry, index, entries) => {
                const heading = classicEntryHeading(section, entry),
                  details = classicEntryDetails(section, entry),
                  dates = cvEntryDates(entry);
                if (classicLabeledRow(section, entry))
                  return (
                    <View
                      key={entry.id}
                      style={{ ...styles.row, marginBottom: 2 }}
                      wrap={false}
                    >
                      <Text style={styles.label}>{entry.title}:</Text>
                      <Text style={styles.value}>{entry.description}</Text>
                    </View>
                  );
                return (
                  <View
                    key={entry.id}
                    wrap={
                      entry.description.length +
                        entry.bullets.join(" ").length >
                      2000
                    }
                    break={
                      section.type === "summary" &&
                      sectionIndex > 0 &&
                      index === 0 &&
                      !!section.startOnNewPage
                    }
                    style={
                      index === entries.length - 1 ? undefined : styles.entry
                    }
                  >
                    {(heading || dates || details) && (
                      <View wrap={false} minPresenceAhead={35}>
                        {(heading || dates) && (
                          <View style={styles.row}>
                            <Text style={styles.heading}>{heading}</Text>
                            {dates && <Text style={styles.dates}>{dates}</Text>}
                          </View>
                        )}
                        {details && (
                          <Text style={styles.details}>{details}</Text>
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
                    {entry.bullets.filter(Boolean).map((bullet, i) => (
                      <Text
                        key={i}
                        style={styles.bulletParagraph}
                        orphans={2}
                        widows={2}
                      >
                        • {bullet}
                      </Text>
                    ))}
                  </View>
                );
              })}
          </React.Fragment>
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

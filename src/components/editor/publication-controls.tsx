"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { apiClient } from "@/lib/api/client";
import type { LocalizedRecord, ContentLocale } from "@/lib/api/types";

type RecordWithPublication = LocalizedRecord & {
  isPublished?: boolean;
  publishedAt?: string;
  featured?: boolean;
  isFeatured?: boolean;
};
export function PublicationControls<T extends RecordWithPublication>({
  kind,
  record,
  onUpdated,
}: {
  kind: "projects" | "blogs" | "case-studies";
  record: T;
  onUpdated: (record: T) => void;
}) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  async function change(locale: ContentLocale, publish: boolean) {
    setBusy(true);
    try {
      const path = `/api/v1/content/${kind}/${record.id || record._id}`;
      const latest = await apiClient.get<{ data: T }>(
        `${path}?locale=${locale}`,
      );
      if (publish && latest.data.localization?.[locale]?.needsUpdate) {
        toast.error(t("listPublication.reviewFirst"));
        return;
      }
      const response = await apiClient.post<{ data: T }>(
        `${path}/${locale}/${publish ? "publish" : "unpublish"}`,
        {
          expectedRevision: latest.data.expectedRevision,
          expectedSourceRevision: latest.data.sourceRevision,
        },
      );
      const currentLocale = record.locale || "bn";
      const localization = response.data.localization;
      const flags = response.data.featuredLocales;
      onUpdated({
        ...record,
        localization,
        featuredLocales: flags,
        featured: flags?.[currentLocale],
        isFeatured: flags?.[currentLocale],
        isPublished: !!localization?.[currentLocale]?.isPublished,
        expectedRevision: localization?.[currentLocale]?.revision,
        ...(locale === currentLocale
          ? { publishedAt: response.data.publishedAt }
          : {}),
      });
      toast.success(
        t(
          publish
            ? "contentWorkflow.publishedSuccess"
            : "contentWorkflow.unpublishedSuccess",
        ),
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t("contentWorkflow.actionError"),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-col gap-1 py-1">
      {(["bn", "en"] as const).map((locale) => {
        const state = record.localization?.[locale];
        const published =
          state?.isPublished ??
          (record.locale === locale && !!record.isPublished);
        const unavailable = !!record.localization && !state?.hasDraft;
        return (
          <label
            key={locale}
            className="flex min-h-7 items-center gap-2 text-[11px]"
          >
            <span className="w-5 shrink-0 font-semibold">
              {t(`featured.${locale}Code`)}
            </span>
            <select
              value={published ? "published" : "draft"}
              disabled={busy || unavailable}
              aria-label={t("listPublication.label", {
                language: t(`contentWorkflow.${locale}`),
                title: record.title,
              })}
              title={
                unavailable
                  ? t("featured.draftRequired")
                  : t("listPublication.savedDraft")
              }
              onChange={(e) =>
                void change(locale, e.target.value === "published")
              }
              className="h-7 min-w-0 flex-1 rounded-md border border-input bg-background px-2 text-xs text-foreground disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <option value="draft">{t("contentWorkflow.draft")}</option>
              <option value="published">
                {t("contentWorkflow.published")}
              </option>
            </select>
          </label>
        );
      })}
    </div>
  );
}

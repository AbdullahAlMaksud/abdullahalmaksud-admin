"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { apiClient, ApiError } from "@/lib/api/client";
import type { LocalizedRecord } from "@/lib/api/types";

type FeatureRecord = LocalizedRecord & {
  featured?: boolean;
  isFeatured?: boolean;
  featuredLocales?: Record<"bn" | "en", boolean>;
};

export function FeaturedColumnHeader() {
  const { t } = useTranslation();
  return (
    <Link
      href="/dashboard/settings?tab=featured"
      title={t("featured.settings")}
      className="underline underline-offset-4"
    >
      {t("featured.column")}
    </Link>
  );
}

export function FeaturedToggles<T extends FeatureRecord>({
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
  async function toggle(locale: "bn" | "en", featured: boolean) {
    setBusy(true);
    try {
      const response = await apiClient.patch<{ data: T }>(
        `/api/v1/${kind}/${record.id || record._id}`,
        { locale, featured },
      );
      const flags = response.data.featuredLocales!;
      const currentLocale = record.locale || "bn";
      onUpdated({
        ...record,
        featuredLocales: flags,
        featured: flags[currentLocale],
        isFeatured: flags[currentLocale],
      });
      toast.success(t(featured ? "featured.added" : "featured.removed"));
    } catch (error) {
      const data =
        error instanceof ApiError
          ? (error.data as { code?: string; limit?: number })
          : null;
      toast.error(
        data?.code === "FEATURED_LIMIT_REACHED"
          ? t("featured.limitError", { limit: data.limit })
          : error instanceof Error
            ? error.message
            : t("featured.error"),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-col gap-2 py-1">
      {(["bn", "en"] as const).map((locale) => {
        const checked =
          record.featuredLocales?.[locale] ??
          !!(record.featured ?? record.isFeatured);
        const unavailable =
          record.localization && !record.localization[locale]?.hasDraft;
        return (
          <button
            key={locale}
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={t("featured.toggle", {
              language: t(`contentWorkflow.${locale}`),
              title: record.title,
            })}
            title={
              unavailable
                ? t("featured.draftRequired")
                : t(checked ? "featured.unfeature" : "featured.feature")
            }
            disabled={busy || !!unavailable}
            onClick={() => void toggle(locale, !checked)}
            className="inline-flex w-fit items-center gap-2 text-[10px] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            <span className="w-5 font-medium">
              {t(`featured.${locale}Code`)}
            </span>
            <span
              aria-hidden="true"
              className={`relative h-4 w-7 rounded-full border transition-colors ${checked ? "border-foreground bg-foreground" : "border-border bg-muted"}`}
            >
              <span
                className={`absolute top-0.5 size-2.5 rounded-full transition-transform ${checked ? "translate-x-3.5 bg-background" : "translate-x-0.5 bg-muted-foreground"}`}
              />
            </span>
          </button>
        );
      })}
    </div>
  );
}

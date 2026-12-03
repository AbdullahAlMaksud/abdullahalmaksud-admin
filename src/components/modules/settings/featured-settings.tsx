"use client";

import { Skeleton } from "@/components/ui/skeleton"

import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { apiClient, ApiError } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

const kinds = ["projects", "case-studies", "blogs"] as const;
type Limits = Record<"bn" | "en", Record<(typeof kinds)[number], number>>;
type Settings = { limits: Limits; counts: Limits; version: number };
export function FeaturedSettings() {
  const { t } = useTranslation();
  const [data, setData] = useState<Settings | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setError("");
    try {
      const response = await apiClient.get<{ data: Settings }>(
        "/api/v1/content/featured-settings?admin=true",
      );
      setData(response.data);
      setError("");
    } catch {
      setError(t("featured.loadError"));
    }
  }, [t]);
  useEffect(() => {
    void load();
  }, [load]);
  async function save() {
    if (!data) return;
    setBusy(true);
    setError("");
    try {
      const response = await apiClient.put<{ data: Settings }>(
        "/api/v1/content/featured-settings",
        { limits: data.limits, expectedVersion: data.version },
      );
      setData(response.data);
      toast.success(t("featured.settingsSaved"));
    } catch (e) {
      const detail =
        e instanceof ApiError
          ? (e.data as {
              code?: string;
              limit?: number;
              count?: number;
              locale?: string;
              kind?: string;
            })
          : null;
      setError(
        detail?.code === "FEATURED_LIMIT_TOO_LOW"
          ? t("featured.reduceFirst", {
              language: t(`contentWorkflow.${detail.locale}`),
              kind: t(`featured.${detail.kind}`),
              count: detail.count,
              limit: detail.limit,
            })
          : detail?.code === "FEATURED_SETTINGS_CHANGED"
            ? t("featured.changed")
            : t("featured.error"),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("featured.settings")}</CardTitle>
        <CardDescription>{t("featured.hint")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {data ? (
          <div className="grid max-w-2xl grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] items-center gap-4">
            <span />{" "}
            <span className="text-sm font-medium">
              {t("contentWorkflow.bn")}
            </span>
            <span className="text-sm font-medium">
              {t("contentWorkflow.en")}
            </span>
            {kinds.map((kind) => (
              <div key={kind} className="contents">
                <span className="text-sm">{t(`featured.${kind}`)}</span>
                {(["bn", "en"] as const).map((locale) => (
                  <div key={locale} className="space-y-1">
                    <Input
                      type="number"
                      min={0}
                      max={20}
                      step={1}
                      value={data.limits[locale][kind]}
                      aria-label={t("featured.limitLabel", {
                        language: t(`contentWorkflow.${locale}`),
                        kind: t(`featured.${kind}`),
                      })}
                      disabled={busy}
                      onChange={(e) =>
                        setData({
                          ...data,
                          limits: {
                            ...data.limits,
                            [locale]: {
                              ...data.limits[locale],
                              [kind]:
                                e.target.value === ""
                                  ? 0
                                  : Number(e.target.value),
                            },
                          },
                        })
                      }
                    />
                    <p className="text-xs text-muted-foreground">
                      {t("featured.selected", {
                        count: data.counts[locale][kind],
                      })}
                    </p>
                  </div>
                ))}
              </div>
            ))}
          </div>
        ) : (
          !error && (
            <div role="status" aria-label={t("common.loading")} className="grid max-w-2xl grid-cols-3 items-center gap-4">
              <span /><Skeleton className="h-4 w-14" /><Skeleton className="h-4 w-14" />
              {kinds.map(kind => <div key={kind} className="contents">
                <Skeleton className="h-4 w-2/3" />
                {[0, 1].map(column => <div key={column} className="space-y-2"><Skeleton className="h-9 w-full" /><Skeleton className="h-3 w-1/2" /></div>)}
              </div>)}
            </div>
          )
        )}
        <div className="flex gap-2">
          <Button disabled={!data || busy} onClick={() => void save()}>
            {t("common.save")}
          </Button>
          <Button variant="outline" disabled={busy} onClick={() => void load()}>
            {t("contentWorkflow.retry")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

"use client";

import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
} from "react";
import { useTranslation } from "react-i18next";
import { apiClient } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Check, Languages, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { FullScreenLoader } from "@/components/ui/full-screen-loader";
import type {
  ContentLocale,
  LocalizedRecord,
  TranslationJob,
} from "@/lib/api/types";
import { WorkflowFooterContext } from "./workflow-footer-context";
import { MarkdownPreview } from "./markdown-preview";
import { blocksToMarkdown } from "./markdown-source";

export type ContentEditorProps<T extends LocalizedRecord> = {
  record: T | null;
  locale: ContentLocale;
  onSaved: (record: T) => void;
  onDirty: () => void;
  editorProps: unknown;
};
type Props<T extends LocalizedRecord> = {
  kind: "blogs" | "case-studies" | "projects";
  initialRecord?: T | null;
  Editor: ComponentType<ContentEditorProps<T>>;
  editorProps: unknown;
};

function LanguageEditor<T extends LocalizedRecord>({
  Editor,
  ...props
}: ContentEditorProps<T> & { Editor: ComponentType<ContentEditorProps<T>> }) {
  return <Editor {...props} />;
}
const CachedLanguageEditor = memo(LanguageEditor) as typeof LanguageEditor;

export function LocalizedContentEditor<T extends LocalizedRecord>({
  kind,
  initialRecord,
  Editor,
  editorProps,
}: Props<T>) {
  const { t } = useTranslation();
  const [id, setId] = useState(initialRecord?.id || initialRecord?._id || "");
  const [locale, setLocale] = useState<ContentLocale>("bn");
  const [englishOpen, setEnglishOpen] = useState(false);
  const [record, setRecord] = useState<T | null>(null);
  const [loading, setLoading] = useState(!!id);
  const [error, setError] = useState("");
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [running, setRunning] = useState(false);
  const [job, setJob] = useState<TranslationJob | null>(null);
  const [source, setSource] = useState<T | null>(null);
  const [cached, setCached] = useState<
    Partial<Record<ContentLocale, T | null>>
  >({});
  const cache = useRef<Partial<Record<ContentLocale, T | null>>>({});
  const [generation, setGeneration] = useState({ bn: 0, en: 0 });
  const shell = useRef<HTMLDivElement>(null);
  const scrollOffsets = useRef({ bn: 0, en: 0 });
  const alive = useRef(true);
  const advancing = useRef(false);
  const dirtyRef = useRef(false);
  const selectedLocale = useRef<ContentLocale>("bn");
  const loadSerial = useRef(0);
  const translateText = useRef(t);
  useEffect(() => {
    translateText.current = t;
  }, [t]);
  const setChanged = useCallback((value: boolean) => {
    dirtyRef.current = value;
    setDirty(value);
  }, []);
  const markDirty = useCallback(() => setChanged(true), [setChanged]);
  const store = useCallback(
    (target: ContentLocale, value: T | null, invalidateOther = false) => {
      const next = { ...cache.current, [target]: value };
      // A save can also change shared metadata and translation provenance.
      if (invalidateOther) delete next[target === "bn" ? "en" : "bn"];
      cache.current = next;
      setCached(next);
    },
    [],
  );
  useLayoutEffect(() => {
    const scroller = shell.current?.closest<HTMLElement>(
      '[data-slot="dashboard-content"]',
    );
    if (scroller) scroller.scrollTop = scrollOffsets.current[locale];
  }, [locale, loading]);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      advancing.current = false;
    };
  }, []);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);
  const load = useCallback(
    async (target: ContentLocale, contentId = id, refresh = false) => {
      if (target === "en") setEnglishOpen(true);
      setLocale(target);
      selectedLocale.current = target;
      const serial = ++loadSerial.current;
      setError("");
      if (
        !refresh &&
        Object.prototype.hasOwnProperty.call(cache.current, target)
      ) {
        setRecord(cache.current[target] || null);
        setChanged(false);
        setLoading(false);
        return;
      }
      if (!contentId) {
        setLocale(target);
        setRecord(null);
        setChanged(false);
        store(target, null);
        setLoading(false);
        return;
      }
      setLoading(true);
      setRecord(cache.current[target] || null);
      try {
        const response = await apiClient.get<{ data: T }>(
          `/api/v1/content/${kind}/${contentId}?locale=${target}`,
        );
        if (!alive.current || serial !== loadSerial.current) return;
        setRecord(response.data);
        store(target, response.data);
        if (response.data.localization?.en?.hasDraft) setEnglishOpen(true);
        setLocale(target);
        setChanged(false);
        if (refresh) setGeneration((x) => ({ ...x, [target]: x[target] + 1 }));
      } catch (e) {
        if (alive.current && serial === loadSerial.current)
          setError(
            e instanceof Error
              ? e.message
              : translateText.current("contentWorkflow.loadError"),
          );
      } finally {
        if (alive.current && serial === loadSerial.current) setLoading(false);
      }
    },
    [id, kind, setChanged, store],
  );
  useEffect(() => {
    void load(selectedLocale.current);
  }, [load]);
  useEffect(() => {
    if (!id) return;
    void apiClient
      .get<{ data: TranslationJob | null }>(
        `/api/v1/content/${kind}/${id}/translations?sourceLocale=bn`,
      )
      .then((r) => {
        if (alive.current)
          setJob(
            r.data?.sourceLocale === "bn" && r.data.targetLocale === "en"
              ? r.data
              : null,
          );
      })
      .catch(() => {});
  }, [id, kind]);
  const changeLocale = (next: ContentLocale) => {
    if (next === locale || busy || running || loading) return;
    if (dirty && !window.confirm(t("contentWorkflow.discardChanges"))) return;
    const scroller = shell.current?.closest<HTMLElement>(
      '[data-slot="dashboard-content"]',
    );
    if (scroller) scrollOffsets.current[locale] = scroller.scrollTop;
    // Only an explicitly discarded draft is reset; ordinary tab changes keep the editor.
    if (dirty) setGeneration((x) => ({ ...x, [locale]: x[locale] + 1 }));
    setSource(null);
    void load(next);
  };
  const syncPending = useCallback(
    async (saved: T) => {
      const contentId = saved.id || saved._id;
      const target = saved.locale || selectedLocale.current;
      if (!contentId) return;
      for (const stage of ["draft", "published"] as const) {
        if (saved.localization?.[target]?.sync?.[stage]?.status !== "pending")
          continue;
        try {
          const response = await apiClient.post<{ data: T }>(
            `/api/v1/content/${kind}/${contentId}/${target}/sync`,
            { stage },
          );
          if (alive.current) {
            const current = cache.current[target];
            if (
              current &&
              current.expectedRevision === response.data.expectedRevision
            ) {
              const updated = {
                ...current,
                localization: response.data.localization,
              };
              store(target, updated);
              if (selectedLocale.current === target) setRecord(updated);
            }
          }
        } catch {
          if (alive.current)
            toast.error(
              translateText.current("contentWorkflow.exportRetryNeeded"),
            );
          break;
        }
      }
    },
    [kind, store],
  );
  const onSaved = useCallback(
    (saved: T) => {
      const target = saved.locale || selectedLocale.current;
      setId((current) => saved.id || saved._id || current);
      store(target, saved, true);
      if (selectedLocale.current === target) {
        setRecord(saved);
        setChanged(false);
      }
      void syncPending(saved);
    },
    [setChanged, store, syncPending],
  );
  const operation = async (
    action: "publish" | "unpublish" | "sync" | "independent",
    extra: object = {},
  ) => {
    if (!id || !record || dirty) {
      toast.error(t("contentWorkflow.saveFirst"));
      return;
    }
    if (
      action === "publish" &&
      record.localization?.[locale]?.needsUpdate &&
      !window.confirm(t("contentWorkflow.publishStale"))
    )
      return;
    setBusy(true);
    try {
      if (
        action === "independent" &&
        job?.targetLocale === locale &&
        !["completed", "cancelled", "conflict"].includes(job.state)
      ) {
        await apiClient.post(`/api/v1/content/translations/${job.id}/cancel`);
      }
      const r = await apiClient.post<{ data: T }>(
        `/api/v1/content/${kind}/${id}/${locale}/${action}`,
        {
          expectedRevision: record.expectedRevision,
          expectedSourceRevision: record.sourceRevision,
          ...extra,
        },
      );
      setRecord(r.data);
      if (action === "independent") setJob(null);
      store(locale, r.data, action !== "sync");
      if (action !== "sync") void syncPending(r.data);
      toast.success(
        t(
          action === "sync"
            ? "contentWorkflow.syncFinished"
            : action === "independent"
              ? "contentWorkflow.independentSaved"
              : action === "publish"
                ? "contentWorkflow.publishedSuccess"
                : "contentWorkflow.unpublishedSuccess",
        ),
      );
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : t("contentWorkflow.actionError"),
      );
    } finally {
      setBusy(false);
    }
  };
  const runJob = async (initial: TranslationJob) => {
    if (initial.sourceLocale !== "bn" || initial.targetLocale !== "en") return;
    if (advancing.current) return;
    advancing.current = true;
    setRunning(true);
    let current = initial;
    try {
      while (alive.current && advancing.current) {
        const r = await apiClient.post<{ data: TranslationJob }>(
          `/api/v1/content/translations/${current.id}/advance`,
        );
        if (!alive.current) break;
        current = r.data;
        setJob(current);
        if (current.state === "completed") {
          advancing.current = false;
          if (!dirtyRef.current) {
            await load(current.targetLocale, id, true);
            const translated = cache.current[current.targetLocale];
            if (translated) await syncPending(translated);
          }
          toast.success(t("contentWorkflow.translationReady"));
          break;
        }
        if (["retry", "conflict", "cancelled"].includes(current.state)) break;
        await new Promise((resolve) =>
          setTimeout(resolve, current.state === "running" ? 1200 : 150),
        );
      }
    } catch (e) {
      if (alive.current)
        toast.error(
          e instanceof Error ? e.message : t("contentWorkflow.actionError"),
        );
    } finally {
      advancing.current = false;
      if (alive.current) setRunning(false);
    }
  };
  const translate = async () => {
    if (!record || !id || dirty) {
      toast.error(t("contentWorkflow.saveFirst"));
      return;
    }
    if (locale !== "en" || !record.localization?.bn?.hasDraft) {
      toast.error(t("contentWorkflow.englishSourceRequired"));
      return;
    }
    const sourceLocale = "bn";
    const targetLocale = "en";
    if (
      record.localization?.[targetLocale]?.hasDraft &&
      !window.confirm(t("contentWorkflow.replaceDraft"))
    )
      return;
    setBusy(true);
    try {
      const saved = await apiClient.get<{ data: T }>(
        `/api/v1/content/${kind}/${id}?locale=${sourceLocale}`,
      );
      const r = await apiClient.post<{ data: TranslationJob }>(
        `/api/v1/content/${kind}/${id}/translations`,
        {
          sourceLocale,
          targetLocale,
          expectedSourceRevision: saved.data.draftRevisionHash,
          expectedTargetRevision: record.expectedRevision || 0,
        },
      );
      setJob(r.data);
      void runJob(r.data);
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : t("contentWorkflow.actionError"),
      );
    } finally {
      setBusy(false);
    }
  };
  const compare = async () => {
    if (source) {
      setSource(null);
      return;
    }
    try {
      const r = await apiClient.get<{ data: T }>(
        `/api/v1/content/${kind}/${id}?locale=bn`,
      );
      setSource(r.data);
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : t("contentWorkflow.loadError"),
      );
    }
  };
  const cancel = async () => {
    if (!job) return;
    advancing.current = false;
    setBusy(true);
    try {
      const r = await apiClient.post<{ data: TranslationJob }>(
        `/api/v1/content/translations/${job.id}/cancel`,
      );
      setJob(r.data);
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : t("contentWorkflow.actionError"),
      );
    } finally {
      setBusy(false);
    }
  };
  const local = record?.localization?.[locale];
  const englishJob =
    job?.sourceLocale === "bn" &&
    job.targetLocale === "en" &&
    !(
      local?.contentMode === "independent" &&
      ["completed", "cancelled"].includes(job.state)
    )
      ? job
      : null;
  const canTranslate = Boolean(id && record?.localization?.bn?.hasDraft);
  const controlsDisabled = busy || running || loading;
  const retryDraftExport = () => void operation("sync", { stage: "draft" });
  const retryPublishedExport = () =>
    void operation("sync", { stage: "published" });
  const footer = {
    status: (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 gap-2 text-xs"
            aria-label={t("contentWorkflow.statusMenu")}
          >
            <span className="size-1.5 bg-current" aria-hidden="true" />
            {t(
              local?.isPublished
                ? "contentWorkflow.published"
                : "contentWorkflow.draft",
            )}
            {dirty && (
              <span className="text-muted-foreground">
                · {t("contentWorkflow.unsaved")}
              </span>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="max-w-80 rounded-none">
          <DropdownMenuLabel>
            {t("contentWorkflow.statusMenu")}
          </DropdownMenuLabel>
          {locale === "en" &&
            (local?.needsUpdate || local?.publishedNeedsUpdate) && (
              <div className="px-2 py-1.5 text-xs text-muted-foreground">
                {t("contentWorkflow.needsUpdate")}
              </div>
            )}
          {local &&
            (["draft", "published"] as const)
              .filter((stage) =>
                stage === "draft" ? local.hasDraft : local.isPublished,
              )
              .map((stage) => (
                <div key={stage} className="px-2 py-1.5 text-xs">
                  {t("contentWorkflow." + stage)} ·{" "}
                  {t(
                    "contentWorkflow.sync_" +
                      (local.sync?.[stage]?.status || "pending"),
                  )}
                  {local.sync?.[stage]?.status !== "synced" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={controlsDisabled || dirty}
                      onClick={
                        stage === "draft"
                          ? retryDraftExport
                          : retryPublishedExport
                      }
                    >
                      {t("contentWorkflow.retryExport")}
                    </Button>
                  )}
                </div>
              ))}
          {local?.contentMode === "translation" && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={controlsDisabled || dirty}
                onSelect={() => void operation("independent")}
              >
                {t("contentWorkflow.writeIndependently")}
              </DropdownMenuItem>
            </>
          )}
          {local?.isPublished && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={controlsDisabled || dirty}
                onSelect={() => void operation("unpublish")}
              >
                {t("contentWorkflow.unpublish")}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    ),
    actions: (
      <Button
        type="button"
        size="sm"
        className="h-8 text-xs"
        disabled={controlsDisabled || dirty || !id || !local?.hasDraft}
        onClick={() => void operation("publish")}
      >
        {t("contentWorkflow.publish")}
      </Button>
    ),
  };
  const panel = (
    <div className="flex flex-col gap-4">
      {locale === "en" ? (
        <section
          className="space-y-4 border border-border bg-card p-5 sm:p-6"
          aria-label={t("contentWorkflow.englishPrompt")}
        >
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center border bg-muted/40">
              <Languages className="size-4" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h2 className="text-base font-semibold">
                {t("contentWorkflow.englishPrompt")}
              </h2>
              <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
                {t("contentWorkflow.englishDescription")}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canTranslate && (
              <>
                <Button
                  type="button"
                  size="sm"
                  disabled={controlsDisabled || dirty || !canTranslate}
                  onClick={() => void translate()}
                >
                  <Sparkles className="size-4" aria-hidden="true" />
                  {t("contentWorkflow.translateWithAI")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={controlsDisabled}
                  onClick={() => void compare()}
                >
                  {t("contentWorkflow.compareBengali")}
                </Button>
              </>
            )}
          </div>
          {englishJob && (
            <div
              className="space-y-3 border-t pt-4"
              role="status"
              aria-live="polite"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span>
                  {t("contentWorkflow.progress", {
                    done: englishJob.completed,
                    total: englishJob.total,
                  })}
                </span>
                <span className="font-medium">
                  {t(
                    "contentWorkflow.job_" +
                      (running ? "running" : englishJob.state),
                  )}
                </span>
              </div>
              <progress
                value={englishJob.completed}
                max={Math.max(1, englishJob.total)}
                className="h-1.5 w-full accent-foreground"
                aria-label={t("contentWorkflow.translationProgress")}
              />
              {englishJob.error && (
                <p className="text-sm text-destructive">{englishJob.error}</p>
              )}
              {englishJob.nextRetryAt && englishJob.state === "retry" && (
                <p className="text-sm text-muted-foreground">
                  {t("contentWorkflow.retryAfter", {
                    time: new Date(englishJob.nextRetryAt).toLocaleTimeString(),
                  })}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                {running ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      advancing.current = false;
                    }}
                  >
                    {t("contentWorkflow.pause")}
                  </Button>
                ) : (
                  !["completed", "cancelled", "conflict"].includes(
                    englishJob.state,
                  ) && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy || dirty || loading}
                      onClick={() => void runJob(englishJob)}
                    >
                      {t("contentWorkflow.resume")}
                    </Button>
                  )
                )}
                {!["completed", "cancelled", "finalizing"].includes(
                  englishJob.state,
                ) && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => void cancel()}
                  >
                    {t("contentWorkflow.cancel")}
                  </Button>
                )}
              </div>
            </div>
          )}
        </section>
      ) : null}

      {locale === "en" && source && (
        <section
          className="max-h-[65vh] space-y-3 overflow-auto border bg-card p-5"
          aria-label={t("contentWorkflow.compareBengali")}
        >
          <h2 className="font-semibold">
            {source.title || t("contentWorkflow.noDraft")}
          </h2>
          <MarkdownPreview source={blocksToMarkdown(source.content)} />
        </section>
      )}
      {error ? (
        <div role="alert" className="border p-5">
          <p>{error}</p>
          <Button type="button" onClick={() => void load(locale, id, true)}>
            {t("contentWorkflow.retry")}
          </Button>
        </div>
      ) : loading ? (
        Object.keys(cached).length === 0 ? (
          <FullScreenLoader label={t("contentWorkflow.loading")} />
        ) : (
          <div role="status" className="p-6 text-sm text-muted-foreground">
            {t("contentWorkflow.loading")}
          </div>
        )
      ) : null}
    </div>
  );
  return (
    <Tabs
      ref={shell}
      value={locale}
      activationMode="manual"
      onValueChange={(value) => changeLocale(value as ContentLocale)}
      className="min-h-full flex-1 gap-0"
    >
      <div className="flex min-w-0 items-center justify-between border-b border-border bg-card px-3 sm:px-4">
        <TabsList
          variant="line"
          aria-label={t("contentWorkflow.languageTabs")}
          className="group-data-[orientation=horizontal]/tabs:h-12 gap-0 p-0"
        >
          <TabsTrigger
            value="bn"
            disabled={controlsDisabled}
            className="h-12 rounded-none px-5 text-sm after:bottom-0"
          >
            {t("contentWorkflow.bn")}
          </TabsTrigger>
          {englishOpen && (
            <TabsTrigger
              value="en"
              disabled={controlsDisabled}
              className="h-12 rounded-none px-5 text-sm after:bottom-0"
            >
              {t("contentWorkflow.en")}
            </TabsTrigger>
          )}
        </TabsList>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              disabled={controlsDisabled}
              className="size-9 shrink-0 rounded-none"
              aria-label={t("contentWorkflow.addLanguage")}
              title={t("contentWorkflow.addLanguage")}
            >
              <Plus className="size-4" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-48 rounded-none">
            <DropdownMenuLabel>
              {t("contentWorkflow.chooseLanguage")}
            </DropdownMenuLabel>
            {(["bn", "en"] as const).map((language) => (
              <DropdownMenuItem
                key={language}
                onSelect={() => changeLocale(language)}
              >
                <Languages className="size-4" aria-hidden="true" />
                <span>{t("contentWorkflow." + language)}</span>
                {locale === language && (
                  <Check className="ml-auto size-4" aria-hidden="true" />
                )}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {(["bn", "en"] as const).map((language) => (
        <TabsContent
          key={language}
          value={language}
          forceMount
          aria-hidden={locale !== language}
          inert={locale !== language}
          className="m-0 flex flex-col data-[state=inactive]:hidden"
        >
          <WorkflowFooterContext.Provider
            value={locale === language ? footer : null}
          >
            {locale === language && panel}
            {Object.prototype.hasOwnProperty.call(cached, language) && (
              <div
                key={`${language}-${generation[language]}`}
                className="flex min-w-0 flex-1 flex-col"
                inert={locale !== language || running || busy || loading}
                onChange={markDirty}
              >
                <CachedLanguageEditor
                  Editor={Editor}
                  record={cached[language] || null}
                  locale={language}
                  onSaved={onSaved}
                  onDirty={markDirty}
                  editorProps={editorProps}
                />
              </div>
            )}
          </WorkflowFooterContext.Provider>
        </TabsContent>
      ))}
    </Tabs>
  );
}

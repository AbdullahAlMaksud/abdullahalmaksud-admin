"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useTranslation } from "react-i18next";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  Eye,
  Loader2,
  MoreHorizontal,
  Plus,
  Save,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ImageUpload } from "@/components/ui/image-upload";
import { FullScreenLoader } from "@/components/ui/full-screen-loader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { StickyActionFooter } from "@/components/dashboard-01/components/sticky-action-bar";
import { apiClient } from "@/lib/api/client";
import {
  archiveCv,
  cvSectionTypes,
  duplicateCv,
  getCvs,
  getResumeSelection,
  publishCvResume,
  removeCvResume,
  type ResumeSelection,
  newCv,
  newCvEntry,
  newCvSection,
  saveCv,
  syncCv,
  type CvDocument,
  type CvEntry,
  type CvFocus,
  type CvRecord,
  type CvSection,
} from "@/lib/api/cv";
import { CvPreview } from "./cv-preview";

const documentOf = ({
  name,
  focus,
  language,
  profile,
  sections,
  layout,
}: CvDocument): CvDocument =>
  structuredClone({ name, focus, language, profile, sections, layout });
function Field({
  label,
  value,
  onChange,
  multiline = false,
  rows = 3,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
}) {
  const id = useId();
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id} className="text-xs">
        {label}
      </Label>
      {multiline ? (
        <textarea
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          rows={rows}
          placeholder={placeholder}
          className="w-full rounded-md border bg-background px-3 py-2 text-sm leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      ) : (
        <Input
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="h-9"
        />
      )}
    </div>
  );
}
function IconButton({
  label,
  children,
  onClick,
  disabled,
}: {
  label: string;
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <Button
      type="button"
      size="icon"
      variant="ghost"
      className="size-7"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </Button>
  );
}
const reordered = <T,>(items: T[], index: number, offset: number) => {
  const next = [...items];
  const target = index + offset;
  if (target < 0 || target >= next.length) return items;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
};
function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export function CvStudio() {
  const { t } = useTranslation();
  const [versions, setVersions] = useState<CvRecord[]>([]);
  const [record, setRecord] = useState<CvRecord | null>(null);
  const [publication, setPublication] = useState<ResumeSelection>({
    version: 0,
    active: false,
    cvId: null,
  });
  const [draft, setDraft] = useState<CvDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [preview, setPreview] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const dirtyRef = useRef(false);
  const alive = useRef(true);
  const busy = saving || syncing || pdfBusy || photoBusy;
  const markDirty = (value: boolean) => {
    dirtyRef.current = value;
    setDirty(value);
  };
  const edit = (next: CvDocument) => {
    setDraft(next);
    markDirty(true);
  };
  const applyRecord = (next: CvRecord) => {
    setRecord(next);
    setDraft(documentOf(next));
    markDirty(false);
    setError("");
  };
  const updateList = (next: CvRecord) =>
    setVersions((current) => [
      next,
      ...current.filter((item) => item.id !== next.id),
    ]);
  useEffect(() => {
    alive.current = true;
    const warn = (event: BeforeUnloadEvent) => {
      if (dirtyRef.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      alive.current = false;
      window.removeEventListener("beforeunload", warn);
    };
  }, []);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  useEffect(() => {
    const guard = (event: MouseEvent) => {
      if (
        !dirtyRef.current ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const link = (event.target as Element | null)?.closest("a[href]");
      if (
        !(link instanceof HTMLAnchorElement) ||
        link.target === "_blank" ||
        link.hasAttribute("download")
      )
        return;
      const next = new URL(link.href, location.href);
      if (
        next.origin !== location.origin ||
        (next.pathname === location.pathname && next.search === location.search)
      )
        return;
      if (!window.confirm(t("cv.discard"))) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    document.addEventListener("click", guard, true);
    return () => document.removeEventListener("click", guard, true);
  }, [t]);
  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [response, publicResume] = await Promise.all([
        getCvs(true),
        getResumeSelection(),
      ]);
      if (!alive.current) return;
      setVersions(response.data);
      setPublication(publicResume.data);
      const first = response.data.find((item) => !item.archived);
      setRecord(first || null);
      setDraft(first ? documentOf(first) : newCv());
      dirtyRef.current = false;
      setDirty(false);
      setError("");
    } catch (e) {
      if (alive.current) setError(e instanceof Error ? e.message : "");
    } finally {
      if (alive.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  const canLeave = () => !dirty || window.confirm(t("cv.discard"));
  const makeNew = (focus: CvFocus) => {
    if (!canLeave()) return;
    setRecord(null);
    setDraft(newCv(focus));
    markDirty(false);
    setError("");
  };
  const syncSaved = async (saved: CvRecord) => {
    setSyncing(true);
    try {
      const response = await syncCv(saved.id);
      if (!alive.current) return;
      setVersions((current) =>
        current.map((item) =>
          item.id === response.data.id &&
          item.revision === response.data.revision
            ? { ...item, sync: response.data.sync }
            : item,
        ),
      );
      setRecord((current) =>
        current?.id === response.data.id &&
        current.revision === response.data.revision
          ? { ...current, sync: response.data.sync }
          : current,
      );
      if (response.data.sync.status === "failed")
        toast.error(t("cv.syncFailed"));
    } catch {
      if (alive.current) toast.error(t("cv.syncFailed"));
    } finally {
      if (alive.current) setSyncing(false);
    }
  };
  const persist = async () => {
    if (!draft) throw new Error(t("cv.noDocument"));
    setSaving(true);
    setError("");
    try {
      const response = await saveCv(draft, record);
      if (!alive.current) return response.data;
      applyRecord(response.data);
      updateList(response.data);
      toast.success(t("cv.saved"));
      await syncSaved(response.data);
      return response.data;
    } catch (e) {
      const message = e instanceof Error ? e.message : t("cv.saveError");
      if (alive.current) {
        setError(message);
        toast.error(message);
      }
      throw e;
    } finally {
      if (alive.current) setSaving(false);
    }
  };
  const pick = async (id: string) => {
    if (!canLeave()) return;
    if (id === "new") return;
    try {
      setLoading(true);
      const response = await apiClient.get<{ data: CvRecord }>(
        `/api/v1/cvs/${id}`,
      );
      applyRecord(response.data);
      updateList(response.data);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("cv.loadError"));
    } finally {
      setLoading(false);
    }
  };
  const duplicate = async () => {
    if (!record || dirty) return;
    setSaving(true);
    try {
      const response = await duplicateCv(
        record.id,
        `${record.name} - ${t("cv.copy")}`,
      );
      applyRecord(response.data);
      updateList(response.data);
      await syncSaved(response.data);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("cv.saveError"));
    } finally {
      setSaving(false);
    }
  };
  const toggleArchived = async () => {
    if (!record || dirty) return;
    setSaving(true);
    try {
      const response = await archiveCv(record);
      applyRecord(response.data);
      updateList(response.data);
      if (response.data.archived) setShowArchived(true);
      setPublication((await getResumeSelection()).data);
      await syncSaved(response.data);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("cv.saveError"));
    } finally {
      setSaving(false);
    }
  };
  const pdfAction = async (showPreview: boolean) => {
    if (!draft) return;
    setPdfBusy(true);
    try {
      const saved = dirty || !record ? await persist() : record;
      const { generateCvPdf } = await import("./generate-cv-pdf");
      const blob = await generateCvPdf(documentOf(saved));
      if (!alive.current) return;
      if (showPreview) {
        setPreview(URL.createObjectURL(blob));
        setPreviewOpen(true);
      } else
        downloadBlob(
          blob,
          `${saved.profile.fullName}-${saved.focus}.pdf`.replace(
            /[<>:"/\\|?*]/g,
            "-",
          ),
        );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("cv.pdfError"));
    } finally {
      if (alive.current) setPdfBusy(false);
    }
  };
  const markdown = async () => {
    if (!record || dirty) return;
    try {
      const text = await apiClient.get<string>(
        `/api/v1/cvs/${record.id}/markdown`,
      );
      downloadBlob(
        new Blob([text], { type: "text/markdown;charset=utf-8" }),
        `${record.focus}-cv.md`,
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("cv.loadError"));
    }
  };

  const publishPublic = async () => {
    if (!draft || record?.archived) return;
    setPdfBusy(true);
    try {
      const saved = dirty || !record ? await persist() : record;
      const { generateCvPdf } = await import("./generate-cv-pdf");
      const pdf = await generateCvPdf(documentOf(saved));
      const response = await publishCvResume(saved, pdf, publication.version);
      if (alive.current) {
        setPublication(response.data);
        toast.success(t("cv.publicSaved"));
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("cv.pdfError"));
      try {
        setPublication((await getResumeSelection()).data);
      } catch {
        /* Keep current selection until reloaded. */
      }
    } finally {
      if (alive.current) setPdfBusy(false);
    }
  };
  const removePublic = async () => {
    setPdfBusy(true);
    try {
      setPublication((await removeCvResume(publication.version)).data);
      toast.success(t("cv.publicRemoved"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("cv.saveError"));
      try {
        setPublication((await getResumeSelection()).data);
      } catch {
        /* Keep current selection until reloaded. */
      }
    } finally {
      setPdfBusy(false);
    }
  };

  if (loading) return <FullScreenLoader label={t("cv.loading")} />;
  if (!draft)
    return (
      <div className="space-y-3 p-6" role="alert">
        <p>{error || t("cv.loadError")}</p>
        <Button onClick={() => void load()}>{t("cv.retry")}</Button>
      </div>
    );
  const profile = draft.profile;
  const updateProfile = (key: keyof typeof profile, value: string) =>
    edit({ ...draft, profile: { ...profile, [key]: value } });
  const updateSection = (id: string, changes: Partial<CvSection>) =>
    edit({
      ...draft,
      sections: draft.sections.map((section) =>
        section.id === id ? { ...section, ...changes } : section,
      ),
    });
  const updateEntry = (
    section: CvSection,
    id: string,
    changes: Partial<CvEntry>,
  ) =>
    updateSection(section.id, {
      entries: section.entries.map((entry) =>
        entry.id === id ? { ...entry, ...changes } : entry,
      ),
    });
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <div className="sticky top-0 z-30 flex flex-wrap items-center gap-2 border-b bg-background px-4 py-3 lg:px-6">
        <Select
          value={record?.id || "new"}
          onValueChange={(id) => void pick(id)}
          disabled={busy}
        >
          <SelectTrigger
            aria-label={t("cv.version")}
            className="w-[min(100%,300px)]"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {!record && <SelectItem value="new">{draft.name}</SelectItem>}
            {versions
              .filter(
                (item) =>
                  showArchived || !item.archived || item.id === record?.id,
              )
              .map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.name}
                  {item.archived ? ` (${t("cv.archived")})` : ""}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" disabled={busy}>
              <Plus className="size-4" />
              {t("cv.new")}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {(["it", "design", "writing", "custom"] as const).map((focus) => (
              <DropdownMenuItem key={focus} onSelect={() => makeNew(focus)}>
                {t("cv.focus_" + focus)}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <label className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
          <Checkbox
            checked={showArchived}
            onCheckedChange={(value) => setShowArchived(!!value)}
          />
          {t("cv.showArchived")}
        </label>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label={t("cv.actions")}
            >
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              disabled={!record || dirty || busy}
              onSelect={() => void duplicate()}
            >
              <Copy className="size-4" />
              {t("cv.duplicate")}
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!record || dirty || busy}
              onSelect={() => void markdown()}
            >
              {t("cv.markdown")}
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!record || busy}
              onSelect={() => record && void pick(record.id)}
            >
              {t("cv.reload")}
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!record || dirty || busy}
              onSelect={() => void toggleArchived()}
            >
              {t(record?.archived ? "cv.restore" : "cv.archive")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-3 text-xs lg:px-6">
        <div className="min-w-0 flex-1">
          <p className="font-medium">
            {t("cv.publicResume")}:{" "}
            {publication.active ? publication.cvName : t("cv.publicNone")}
          </p>
          <p className="mt-1 text-muted-foreground">
            {publication.active &&
            publication.cvId === record?.id &&
            publication.cvRevision !== record?.revision
              ? t("cv.publicUpdateHint")
              : t("cv.publicHint")}
          </p>
        </div>
        {publication.active && (
          <>
            <Button size="sm" variant="ghost" asChild>
              <a
                href="https://abdullahalmaksud.com/resume.pdf"
                target="_blank"
                rel="noopener noreferrer"
              >
                {t("cv.publicView")}
              </a>
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => void removePublic()}
            >
              {t("cv.publicRemove")}
            </Button>
          </>
        )}
        <Button
          size="sm"
          variant="outline"
          disabled={busy || !!record?.archived}
          onClick={() => void publishPublic()}
        >
          {t(
            publication.active && publication.cvId === record?.id
              ? "cv.publicUpdate"
              : "cv.publicSelect",
          )}
        </Button>
      </div>
      {error && (
        <p role="alert" className="border-b px-6 py-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <Tabs
        defaultValue="content"
        className="flex-1 gap-0"
        inert={saving || pdfBusy || photoBusy}
      >
        <TabsList variant="line" className="mx-4 my-3 lg:mx-6">
          <TabsTrigger value="content">{t("cv.content")}</TabsTrigger>
          <TabsTrigger value="layout">{t("cv.layout")}</TabsTrigger>
          <TabsTrigger value="preview">{t("cv.preview")}</TabsTrigger>
        </TabsList>
        <TabsContent
          value="content"
          className="m-0 space-y-6 px-4 pb-8 lg:px-6"
        >
          <div className="grid max-w-4xl gap-4 sm:grid-cols-2">
            <Field
              label={t("cv.versionName")}
              value={draft.name}
              onChange={(name) => edit({ ...draft, name })}
            />
            <div className="space-y-1.5">
              <Label className="text-xs">{t("cv.focus")}</Label>
              <Select
                value={draft.focus}
                onValueChange={(focus) =>
                  edit({ ...draft, focus: focus as CvFocus })
                }
              >
                <SelectTrigger className="w-full" aria-label={t("cv.focus")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(["it", "design", "writing", "custom"] as const).map(
                    (value) => (
                      <SelectItem key={value} value={value}>
                        {t("cv.focus_" + value)}
                      </SelectItem>
                    ),
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>
          <section className="max-w-4xl space-y-4 border-t pt-5">
            <h2 className="font-semibold">{t("cv.profile")}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  "fullName",
                  "headline",
                  "headerNote",
                  "email",
                  "phone",
                  "location",
                  "website",
                ] as const
              ).map((key) => (
                <Field
                  key={key}
                  label={t("cv." + key)}
                  value={profile[key] || ""}
                  onChange={(value) => updateProfile(key, value)}
                />
              ))}
            </div>
            <div className="max-w-sm">
              <ImageUpload
                compact
                label={t("cv.photo")}
                value={profile.photoPath}
                onUploadingChange={setPhotoBusy}
                onChange={(photoPath) => {
                  setDraft((current) =>
                    current
                      ? {
                          ...current,
                          profile: { ...current.profile, photoPath },
                          layout: {
                            ...current.layout,
                            showPhoto: photoPath
                              ? current.layout.showPhoto
                              : false,
                          },
                        }
                      : current,
                  );
                  markDirty(true);
                }}
                module="profile"
                folderKey={`cv-${record?.id || "draft"}`}
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold">{t("cv.links")}</h3>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    edit({
                      ...draft,
                      profile: {
                        ...profile,
                        links: [...profile.links, { label: "", url: "" }],
                      },
                    })
                  }
                >
                  <Plus className="size-3" />
                  {t("cv.add")}
                </Button>
              </div>
              {profile.links.map((link, index) => (
                <div key={index} className="flex items-end gap-2">
                  <div className="grid flex-1 gap-2 sm:grid-cols-2">
                    <Field
                      label={t("cv.linkLabel")}
                      value={link.label}
                      onChange={(label) =>
                        edit({
                          ...draft,
                          profile: {
                            ...profile,
                            links: profile.links.map((item, i) =>
                              i === index ? { ...item, label } : item,
                            ),
                          },
                        })
                      }
                    />
                    <Field
                      label={t("cv.url")}
                      value={link.url}
                      onChange={(url) =>
                        edit({
                          ...draft,
                          profile: {
                            ...profile,
                            links: profile.links.map((item, i) =>
                              i === index ? { ...item, url } : item,
                            ),
                          },
                        })
                      }
                    />
                  </div>
                  <IconButton
                    label={t("cv.remove")}
                    onClick={() =>
                      edit({
                        ...draft,
                        profile: {
                          ...profile,
                          links: profile.links.filter((_, i) => i !== index),
                        },
                      })
                    }
                  >
                    <X className="size-3.5" />
                  </IconButton>
                </div>
              ))}
            </div>
          </section>
          <section className="max-w-4xl space-y-3 border-t pt-5">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">{t("cv.sections")}</h2>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Plus className="size-3.5" />
                    {t("cv.addSection")}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {cvSectionTypes.map((type) => (
                    <DropdownMenuItem
                      key={type}
                      onSelect={() =>
                        edit({
                          ...draft,
                          sections: [
                            ...draft.sections,
                            newCvSection(type, draft.language),
                          ],
                        })
                      }
                    >
                      {t("cv.section_" + type)}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            {draft.sections.map((section, index) => (
              <div key={section.id} className="space-y-3 border p-3 sm:p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Checkbox
                    checked={section.visible}
                    aria-label={t("cv.includeSection")}
                    onCheckedChange={(visible) =>
                      updateSection(section.id, { visible: !!visible })
                    }
                  />
                  <Input
                    aria-label={t("cv.sectionTitle")}
                    className="h-8 min-w-0 flex-1 font-semibold"
                    value={section.title}
                    onChange={(event) =>
                      updateSection(section.id, { title: event.target.value })
                    }
                  />
                  <div className="flex">
                    <IconButton
                      label={t("cv.moveUp")}
                      disabled={index === 0}
                      onClick={() =>
                        edit({
                          ...draft,
                          sections: reordered(draft.sections, index, -1),
                        })
                      }
                    >
                      <ArrowUp className="size-3.5" />
                    </IconButton>
                    <IconButton
                      label={t("cv.moveDown")}
                      disabled={index === draft.sections.length - 1}
                      onClick={() =>
                        edit({
                          ...draft,
                          sections: reordered(draft.sections, index, 1),
                        })
                      }
                    >
                      <ArrowDown className="size-3.5" />
                    </IconButton>
                    <IconButton
                      label={t("cv.removeSection")}
                      onClick={() =>
                        edit({
                          ...draft,
                          sections: draft.sections.filter(
                            (item) => item.id !== section.id,
                          ),
                        })
                      }
                    >
                      <X className="size-3.5" />
                    </IconButton>
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Checkbox
                    checked={!!section.startOnNewPage}
                    onCheckedChange={(startOnNewPage) =>
                      updateSection(section.id, {
                        startOnNewPage: !!startOnNewPage,
                      })
                    }
                  />
                  {t("cv.startOnNewPage")}
                </label>
                {section.entries.map((entry, entryIndex) => (
                  <details
                    key={entry.id}
                    open={section.type === "summary" || undefined}
                    className="border-t pt-3"
                  >
                    <summary className="cursor-pointer text-sm font-medium">
                      {entry.title ||
                        entry.organization ||
                        t("cv.entry", { number: entryIndex + 1 })}
                    </summary>
                    <div className="space-y-3 pt-3">
                      {["skills", "languages"].includes(section.type) && (
                        <Field
                          label={t("cv.entryTitle")}
                          value={entry.title}
                          onChange={(title) =>
                            updateEntry(section, entry.id, { title })
                          }
                        />
                      )}
                      {!["summary", "skills", "languages"].includes(
                        section.type,
                      ) && (
                        <>
                          <div className="grid gap-3 sm:grid-cols-2">
                            <Field
                              label={t("cv.entryTitle")}
                              value={entry.title}
                              onChange={(title) =>
                                updateEntry(section, entry.id, { title })
                              }
                            />
                            <Field
                              label={t("cv.organization")}
                              value={entry.organization}
                              onChange={(organization) =>
                                updateEntry(section, entry.id, { organization })
                              }
                            />
                          </div>
                          <div className="grid gap-3 sm:grid-cols-3">
                            <Field
                              label={t("cv.startDate")}
                              value={entry.startDate}
                              onChange={(startDate) =>
                                updateEntry(section, entry.id, { startDate })
                              }
                            />
                            <Field
                              label={t("cv.endDate")}
                              value={entry.endDate}
                              onChange={(endDate) =>
                                updateEntry(section, entry.id, { endDate })
                              }
                            />
                            <Field
                              label={t("cv.location")}
                              value={entry.location}
                              onChange={(location) =>
                                updateEntry(section, entry.id, { location })
                              }
                            />
                          </div>
                          <Field
                            label={t("cv.url")}
                            value={entry.url}
                            onChange={(url) =>
                              updateEntry(section, entry.id, { url })
                            }
                          />
                        </>
                      )}
                      <Field
                        label={t("cv.description")}
                        value={entry.description}
                        multiline
                        rows={section.type === "summary" ? 4 : 3}
                        onChange={(description) =>
                          updateEntry(section, entry.id, { description })
                        }
                      />
                      {section.type !== "summary" && (
                        <Field
                          label={t("cv.bullets")}
                          value={entry.bullets.join("\n")}
                          multiline
                          onChange={(value) =>
                            updateEntry(section, entry.id, {
                              bullets: value.split(/\r?\n/),
                            })
                          }
                        />
                      )}
                      <div className="flex justify-end">
                        <IconButton
                          label={t("cv.moveUp")}
                          disabled={entryIndex === 0}
                          onClick={() =>
                            updateSection(section.id, {
                              entries: reordered(
                                section.entries,
                                entryIndex,
                                -1,
                              ),
                            })
                          }
                        >
                          <ArrowUp className="size-3.5" />
                        </IconButton>
                        <IconButton
                          label={t("cv.moveDown")}
                          disabled={entryIndex === section.entries.length - 1}
                          onClick={() =>
                            updateSection(section.id, {
                              entries: reordered(
                                section.entries,
                                entryIndex,
                                1,
                              ),
                            })
                          }
                        >
                          <ArrowDown className="size-3.5" />
                        </IconButton>
                        <IconButton
                          label={t("cv.removeEntry")}
                          onClick={() =>
                            updateSection(section.id, {
                              entries: section.entries.filter(
                                (item) => item.id !== entry.id,
                              ),
                            })
                          }
                        >
                          <X className="size-3.5" />
                        </IconButton>
                      </div>
                    </div>
                  </details>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    updateSection(section.id, {
                      entries: [...section.entries, newCvEntry()],
                    })
                  }
                >
                  <Plus className="size-3.5" />
                  {t("cv.addEntry")}
                </Button>
              </div>
            ))}
          </section>
        </TabsContent>
        <TabsContent value="layout" className="m-0 space-y-5 px-4 pb-8 lg:px-6">
          <div className="max-w-xl space-y-5">
            <div className="space-y-1.5">
              <Label>{t("cv.theme")}</Label>
              <Select
                value={draft.layout.theme}
                onValueChange={(theme) =>
                  edit({
                    ...draft,
                    layout: {
                      ...draft.layout,
                      theme: theme as CvDocument["layout"]["theme"],
                    },
                  })
                }
              >
                <SelectTrigger aria-label={t("cv.theme")} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(["classic", "sans", "serif", "compact"] as const).map(
                    (value) => (
                      <SelectItem key={value} value={value}>
                        {t("cv.theme_" + value)}
                      </SelectItem>
                    ),
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("cv.pageSize")}</Label>
              <Select
                value={draft.layout.pageSize}
                onValueChange={(pageSize) =>
                  edit({
                    ...draft,
                    layout: {
                      ...draft.layout,
                      pageSize: pageSize as "A4" | "LETTER",
                    },
                  })
                }
              >
                <SelectTrigger aria-label={t("cv.pageSize")} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="A4">{t("cv.a4")}</SelectItem>
                  <SelectItem value="LETTER">{t("cv.letter")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("cv.language")}</Label>
              <Select
                value={draft.language}
                onValueChange={(language) =>
                  edit({ ...draft, language: language as "en" | "bn" })
                }
              >
                <SelectTrigger aria-label={t("cv.language")} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">{t("contentWorkflow.en")}</SelectItem>
                  <SelectItem value="bn">{t("contentWorkflow.bn")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={draft.layout.showPhoto}
                disabled={!profile.photoPath}
                onCheckedChange={(showPhoto) =>
                  edit({
                    ...draft,
                    layout: { ...draft.layout, showPhoto: !!showPhoto },
                  })
                }
              />
              {t("cv.showPhoto")}
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={draft.layout.showPageNumbers}
                onCheckedChange={(showPageNumbers) =>
                  edit({
                    ...draft,
                    layout: {
                      ...draft.layout,
                      showPageNumbers: !!showPageNumbers,
                    },
                  })
                }
              />
              {t("cv.pageNumbers")}
            </label>
          </div>
        </TabsContent>
        <TabsContent
          value="preview"
          className="m-0 overflow-x-auto bg-muted/30 p-4 pb-8 lg:p-6"
        >
          <CvPreview cv={draft} />
        </TabsContent>
      </Tabs>
      <StickyActionFooter
        left={
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>
              {dirty
                ? t("cv.unsaved")
                : t(record ? "cv.savedLabel" : "cv.newLabel")}
            </span>
            {record && (
              <>
                <span>·</span>
                <span>
                  {t(
                    "cv.sync_" +
                      (syncing ? "pending" : record.sync?.status || "pending"),
                  )}
                </span>
                {record.sync?.status !== "synced" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy || dirty}
                    onClick={() => void syncSaved(record)}
                  >
                    {t("cv.retrySync")}
                  </Button>
                )}
              </>
            )}
          </div>
        }
        right={
          <>
            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => void persist().catch(() => {})}
            >
              {saving ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Save className="size-3.5" />
              )}
              {t("common.save")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => void pdfAction(true)}
            >
              <Eye className="size-3.5" />
              {t("cv.pdfPreview")}
            </Button>
            <Button
              size="sm"
              disabled={busy}
              onClick={() => void pdfAction(false)}
            >
              {pdfBusy ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Download className="size-3.5" />
              )}
              {t("cv.download")}
            </Button>
          </>
        }
      />
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="h-[90dvh] max-w-[calc(100%-2rem)] grid-rows-[auto_minmax(0,1fr)] rounded-none sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>{t("cv.pdfPreview")}</DialogTitle>
          </DialogHeader>
          <iframe
            src={preview}
            title={t("cv.pdfPreview")}
            className="h-full min-h-0 w-full flex-1 border-0"
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

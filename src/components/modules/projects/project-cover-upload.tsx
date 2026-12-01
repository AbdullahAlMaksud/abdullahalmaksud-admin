"use client";

import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Cloud, ImageIcon, Loader2, Star, Upload, X } from "lucide-react";
import { apiClient } from "@/lib/api/client";
import { resolveAssetUrl } from "@/lib/asset-url";
import { Button } from "@/components/ui/button";
import { BlobMediaDialog } from "@/components/ui/blob-media-dialog";
import { toast } from "sonner";

export function ProjectCoverUpload({
  value,
  onChange,
  folderKey,
}: {
  value: string[];
  onChange: (paths: string[]) => void;
  folderKey: string;
}) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState("");
  const upload = async (files: File[]) => {
    if (!files.length || uploading) return;
    setUploading(true);
    let next = [...value];
    let added = 0;
    const errors: string[] = [];
    try {
      for (const [index, file] of files.entries()) {
        setProgress(`${index + 1}/${files.length}`);
        try {
          if (
            !file.type.startsWith("image/") &&
            !/\.(png|jpe?g|webp|avif|gif|svg)$/i.test(file.name)
          )
            throw new Error(t("projectCovers.imageOnly"));
          if (file.size > 10 * 1024 * 1024)
            throw new Error(t("projectCovers.fileSize"));
          const path = await apiClient.upload(file, "project", folderKey);
          next = [...new Set([...next, path])];
          onChange(next);
          added++;
        } catch (error) {
          errors.push(
            `${file.name}: ${error instanceof Error ? error.message : t("projectCovers.failed")}`,
          );
        }
      }
      if (added) toast.success(t("projectCovers.uploaded", { count: added }));
      if (errors.length)
        toast.error(
          t("projectCovers.someFailed", {
            count: errors.length,
            error: errors[0],
          }),
        );
    } finally {
      setUploading(false);
      setProgress("");
      if (input.current) input.current.value = "";
    }
  };
  return (
    <section
      className="min-w-0 space-y-2"
      aria-label={t("projectCovers.title")}
    >
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold">
          {t("projectCovers.title")}{" "}
          {value.length > 0 && (
            <span className="ml-1 text-muted-foreground">{value.length}</span>
          )}
        </h3>
        <div className="flex flex-wrap gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 gap-1 px-2 text-xs"
            disabled={uploading}
            onClick={() => input.current?.click()}
          >
            {uploading ? (
              <Loader2 className="size-3 animate-spin" />
            ) : (
              <Upload className="size-3" />
            )}
            {uploading ? progress : t("imageUpload.upload")}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 gap-1 px-2 text-xs"
            disabled={uploading}
            onClick={() => setLibraryOpen(true)}
          >
            <Cloud className="size-3" />
            {t("imageUpload.library")}
          </Button>
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        disabled={uploading}
        aria-label={t("projectCovers.upload")}
        onChange={(event) => void upload(Array.from(event.target.files || []))}
      />
      {uploading && (
        <span role="status" aria-live="polite" className="sr-only">
          {t("projectCovers.progress", { progress })}
        </span>
      )}
      {value.length ? (
        <div className="grid min-w-0 grid-cols-2 gap-2">
          {value.map((path, index) => (
            <div
              key={path}
              className={`min-w-0 overflow-hidden border bg-background ${index === 0 ? "border-foreground/70" : "border-border"}`}
            >
              <div className="relative aspect-video bg-muted/30">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolveAssetUrl(path)}
                  alt={t("projectCovers.image", { number: index + 1 })}
                  className="size-full object-contain"
                />
              </div>
              <div className="flex items-center justify-between gap-1 border-t px-1.5 py-1">
                <span className="text-[11px] text-muted-foreground">
                  {index === 0 ? t("projectEditor.cover") : index + 1}
                </span>
                <div className="flex gap-0.5">
                  {index > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-6"
                      disabled={uploading}
                      aria-label={t("projectCovers.makeCover")}
                      title={t("projectCovers.makeCover")}
                      onClick={() =>
                        onChange([
                          path,
                          ...value.filter((item) => item !== path),
                        ])
                      }
                    >
                      <Star className="size-3" />
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-6"
                    disabled={uploading}
                    aria-label={t("imageUpload.remove")}
                    title={t("imageUpload.remove")}
                    onClick={() =>
                      onChange(value.filter((item) => item !== path))
                    }
                  >
                    <X className="size-3" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex h-16 items-center justify-center border border-dashed bg-muted/10">
          <ImageIcon
            className="size-5 text-muted-foreground"
            aria-hidden="true"
          />
        </div>
      )}
      <BlobMediaDialog
        open={libraryOpen}
        onOpenChange={setLibraryOpen}
        onSelect={(path) => {
          if (path) onChange([...new Set([...value, path])]);
        }}
        defaultModule="project"
        defaultFolderKey={folderKey}
      />
    </section>
  );
}

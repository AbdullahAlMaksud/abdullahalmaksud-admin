"use client";

import {
  LocalizedContentEditor,
  type ContentEditorProps,
} from "@/components/editor/localized-content-editor";
import type { ContentLocale } from "@/lib/api/types";

import React, { useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { LexicalBlockEditor } from "@/components/editor/lexical-editor";
import { DocumentWorkspaceShell } from "@/components/editor/document-workspace";
import type { BlogBlock } from "@/components/editor/block-types";
import { useRouter } from "next/navigation";
import { Project, CoreFeature } from "@/lib/api/types";
import { createProject, updateProject } from "@/lib/api/projects";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ImageUpload } from "@/components/ui/image-upload";
import { ProjectCoverUpload } from "./project-cover-upload";
import { IconLoader2, IconPlus, IconTrash } from "@tabler/icons-react";
import { toast } from "sonner";

export interface ProjectEditorFormProps {
  contentLocale?: ContentLocale;
  onSaved?: (record: Project) => void;
  onContentDirty?: () => void;
  project?: Project | null;
  mode?: "create" | "edit";
  variant?: "page" | "embedded";
  onCancel?: () => void;
  onSuccess?: (project: Project) => void;
}

export function ProjectEditorForm(props: ProjectEditorFormProps) {
  return (
    <LocalizedContentEditor<Project>
      key={props.project?.id || props.project?._id || "new"}
      kind="projects"
      initialRecord={props.project}
      Editor={ProjectEditorFormVariant}
      editorProps={props}
    />
  );
}

function ProjectEditorFormVariant({
  record,
  locale,
  onSaved,
  onDirty,
  editorProps,
}: ContentEditorProps<Project>) {
  const props = editorProps as ProjectEditorFormProps;
  return (
    <ProjectEditorFormBase
      {...props}
      project={record}
      mode={record?.id || record?._id ? "edit" : "create"}
      contentLocale={locale}
      onSaved={onSaved}
      onContentDirty={onDirty}
    />
  );
}

function ProjectEditorFormBase({
  project,
  contentLocale = "bn",
  onSaved,
  onContentDirty,
  mode,
  variant = "page",
  onCancel,
  onSuccess,
}: ProjectEditorFormProps) {
  const { t } = useTranslation();
  const formScope = React.useId();
  const fieldId = (name: string) => `${formScope}-${name}`;
  const router = useRouter();
  const isEditing = mode ? mode === "edit" : !!project;

  const [title, setTitle] = useState(project?.title || "");
  const [slug, setSlug] = useState(project?.slug || "");
  const [description, setDescription] = useState(project?.description || "");
  const [documentation, setDocumentation] = useState<BlogBlock[]>(
    Array.isArray(project?.content) ? project.content : [],
  );
  const [coverImages, setCoverImages] = useState<string[]>(() => [
    ...new Set(
      [
        project?.coverImage || project?.image || "",
        ...(project?.screenshots || []),
      ]
        .map((path) => path.trim())
        .filter(Boolean),
    ),
  ]);
  const [logo, setLogo] = useState(project?.logo || "");
  const [stackString, setStackString] = useState(
    project?.stack?.join(", ") || "",
  );
  const [gitRepo, setGitRepo] = useState(
    project?.github || project?.gitRepo || project?.repo || "",
  );
  const [liveLink, setLiveLink] = useState(
    project?.liveLink || project?.link || project?.demo || "",
  );
  const [categoriesString, setCategoriesString] = useState(
    project?.categories?.join(", ") || project?.category || "",
  );
  const [tag, setTag] = useState(project?.tag || "");
  const [status, setStatus] = useState<Project["status"]>(
    project?.status || "prototype",
  );
  const [isFeatured, setIsFeatured] = useState(
    !!(project?.isFeatured ?? project?.featured),
  );
  const [coreFeatures, setCoreFeatures] = useState<CoreFeature[]>(
    project?.coreFeatures || [],
  );
  const previousContent = useRef<string | null>(null);
  const trackContent = (next: BlogBlock[]) => {
    const value = JSON.stringify(next);
    if (previousContent.current !== null && previousContent.current !== value)
      onContentDirty?.();
    previousContent.current = value;
  };
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTitle = e.target.value;
    setTitle(newTitle);
    if (
      !isEditing &&
      (!slug ||
        slug ===
          title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, ""))
    ) {
      setSlug(
        newTitle
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, ""),
      );
    }
  };

  const handleAddFeature = () => {
    setCoreFeatures([
      ...coreFeatures,
      { icon: "sparkles", text: "", desc: "" },
    ]);
  };

  const handleRemoveFeature = (index: number) => {
    setCoreFeatures(coreFeatures.filter((_, i) => i !== index));
  };

  const handleFeatureChange = (
    index: number,
    field: keyof CoreFeature,
    value: string,
  ) => {
    const updated = [...coreFeatures];
    updated[index] = { ...updated[index], [field]: value };
    setCoreFeatures(updated);
  };

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    } else {
      router.push("/dashboard/projects");
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();

    if (!title.trim()) {
      toast.error(t("projects.errorTitle"));
      return;
    }
    if (!slug.trim()) {
      toast.error(t("projectEditor.slugRequired"));
      return;
    }

    const stack = stackString
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const categories = categoriesString
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);

    const filteredFeatures = coreFeatures.filter(
      (f) => f.text.trim() && f.desc.trim(),
    );

    const payload = {
      locale: contentLocale,
      expectedRevision: project?.expectedRevision || 0,
      expectedSourceRevision: project?.sourceRevision,
      title: title.trim(),
      slug: slug.trim(),
      description: description.trim(),
      content: documentation,
      contentType: "lexical" as const,
      coverImage: coverImages[0] || "",
      image: coverImages[0] || "",
      screenshots: coverImages,
      logo: logo.trim(),
      stack,
      gitRepo: gitRepo.trim(),
      github: gitRepo.trim(),
      repo: gitRepo.trim(),
      liveLink: liveLink.trim(),
      demo: liveLink.trim(),
      categories,
      category: categories[0] || "",
      tag: tag.trim(),
      status,
      isFeatured,
      featured: isFeatured,
      coreFeatures: filteredFeatures,
    };

    try {
      setIsSubmitting(true);
      const targetId = project?.id || project?._id;
      if (isEditing && targetId) {
        const res = await updateProject(targetId, payload);
        toast.success(t("projects.updateSuccess"));
        if (res.data) onSuccess?.(res.data);
        if (res.data && onSaved) {
          onSaved(res.data);
          return;
        }
      } else {
        const res = await createProject(payload);
        toast.success(t("projects.addSuccess"));
        if (res.data) onSuccess?.(res.data);
        if (res.data && onSaved) {
          onSaved(res.data);
          return;
        }
      }
      if (variant === "page") {
        router.push("/dashboard/projects");
        router.refresh();
      } else {
        onCancel?.();
      }
    } catch (error: unknown) {
      const errMsg =
        error instanceof Error ? error.message : t("projectEditor.saveError");
      toast.error(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const formId = fieldId("project-editor-form");

  const formFields = (
    <form
      id={formId}
      onSubmit={handleSubmit}
      className="@container min-w-0 space-y-4"
    >
      {/* Title & Slug */}
      <div className="grid grid-cols-1 @[28rem]:grid-cols-2 gap-3.5">
        {variant === "embedded" && (
          <div className="space-y-1">
            <Label htmlFor={fieldId("title")} className="text-xs font-semibold">
              {t("projects.formProjectTitle")}{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Input
              id={fieldId("title")}
              value={title}
              onChange={handleTitleChange}
              placeholder={t("projects.formTitlePlaceholder")}
              className="h-8.5 text-xs"
              required
            />
          </div>
        )}
        <div className="space-y-1">
          <Label htmlFor={fieldId("slug")} className="text-xs font-semibold">
            {t("projectEditor.slug")}{" "}
            <span className="text-destructive">*</span>
          </Label>
          <Input
            id={fieldId("slug")}
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="e.g. bonton"
            className="h-8.5 text-xs"
            required
          />
        </div>
      </div>

      {/* Description */}
      <div className="space-y-1">
        <Label htmlFor={fieldId("desc")} className="text-xs font-semibold">
          {t("projectEditor.summary")}
        </Label>
        <textarea
          id={fieldId("desc")}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t("projects.formDescPlaceholder")}
          rows={2}
          className="w-full rounded-md border bg-background px-3 py-2 text-xs shadow-xs focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* Image Uploads */}
      <div className="grid grid-cols-1 @[28rem]:grid-cols-2 gap-3.5">
        <ProjectCoverUpload
          value={coverImages}
          onChange={(paths) => {
            setCoverImages(paths);
            onContentDirty?.();
          }}
          folderKey={project?.folderKey || project?.slug || slug || "draft"}
        />
        <ImageUpload
          compact
          label={t("projectEditor.logo")}
          value={logo}
          onChange={(path) => {
            setLogo(path);
            onContentDirty?.();
          }}
          placeholder="/images/project/logo/app.png"
          module="project"
          folderKey={slug || "draft"}
        />
      </div>

      {/* Stack & Categories */}
      <div className="grid grid-cols-1 @[28rem]:grid-cols-2 gap-3.5">
        <div className="space-y-1">
          <Label htmlFor={fieldId("stack")} className="text-xs font-semibold">
            {t("projectEditor.stack")}
          </Label>
          <Input
            id={fieldId("stack")}
            value={stackString}
            onChange={(e) => setStackString(e.target.value)}
            placeholder="React, Next.js"
            className="h-8.5 text-xs"
          />
        </div>
        <div className="space-y-1">
          <Label
            htmlFor={fieldId("categories")}
            className="text-xs font-semibold"
          >
            {t("projectEditor.categories")}
          </Label>
          <Input
            id={fieldId("categories")}
            value={categoriesString}
            onChange={(e) => setCategoriesString(e.target.value)}
            placeholder="Web, SaaS"
            className="h-8.5 text-xs"
          />
        </div>
      </div>

      {/* Links */}
      <div className="grid grid-cols-1 @[28rem]:grid-cols-2 gap-3.5">
        <div className="space-y-1">
          <Label
            htmlFor={fieldId("liveLink")}
            className="text-xs font-semibold"
          >
            {t("projects.formLiveUrl")}
          </Label>
          <Input
            id={fieldId("liveLink")}
            type="url"
            value={liveLink}
            onChange={(e) => setLiveLink(e.target.value)}
            placeholder="https://…"
            className="h-8.5 text-xs"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={fieldId("gitRepo")} className="text-xs font-semibold">
            {t("projectEditor.github")}
          </Label>
          <Input
            id={fieldId("gitRepo")}
            type="url"
            value={gitRepo}
            onChange={(e) => setGitRepo(e.target.value)}
            placeholder="https://github.com/…"
            className="h-8.5 text-xs"
          />
        </div>
      </div>

      {/* Status & Tag */}
      <div className="grid grid-cols-1 @[28rem]:grid-cols-2 gap-3.5">
        <div className="space-y-1">
          <Label className="text-xs font-semibold">
            {t("projects.formStatus")}
          </Label>
          <Select
            value={status}
            onValueChange={(val: Project["status"]) => setStatus(val)}
          >
            <SelectTrigger className="w-full h-8.5 text-xs">
              <SelectValue placeholder={t("projectEditor.selectStatus")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="live">{t("projectEditor.live")}</SelectItem>
              <SelectItem value="case-study">
                {t("projectEditor.caseStudy")}
              </SelectItem>
              <SelectItem value="prototype">
                {t("projectEditor.prototype")}
              </SelectItem>
              <SelectItem value="archived">
                {t("projectEditor.archived")}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor={fieldId("tag")} className="text-xs font-semibold">
            {t("projectEditor.tagline")}
          </Label>
          <Input
            id={fieldId("tag")}
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            placeholder={t("projectEditor.taglinePlaceholder")}
            className="h-8.5 text-xs"
          />
        </div>
      </div>

      {/* Featured Toggle */}
      <div className="flex items-center space-x-2 rounded-lg border p-2.5 bg-muted/20">
        <Checkbox
          id={fieldId("featured")}
          checked={isFeatured}
          onCheckedChange={(checked) => setIsFeatured(!!checked)}
        />
        <div className="grid gap-0.5 leading-none">
          <Label
            htmlFor={fieldId("featured")}
            className="text-xs font-semibold cursor-pointer"
          >
            {t("projectEditor.featured")}
          </Label>
        </div>
      </div>

      {/* Core Features */}
      {variant === "embedded" && (
        <section className="space-y-3 border-t pt-4">
          <h2 className="text-sm font-semibold">
            {t("documentation.projectTitle")}
          </h2>
          <LexicalBlockEditor
            initialContent={project?.content || []}
            onChange={(next) => {
              trackContent(next);
              setDocumentation(next);
            }}
            assetModule="project"
            folderKey={slug || "draft"}
          />
        </section>
      )}
      <div className="space-y-2 border-t pt-3">
        <div className="flex items-center justify-between">
          <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            {t("projectEditor.features")}
          </Label>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={handleAddFeature}
            aria-label={t("projectEditor.addFeature")}
            title={t("projectEditor.addFeature")}
            className="size-7 p-0"
          >
            <IconPlus className="size-3.5" />
          </Button>
        </div>

        <div className="space-y-2">
          {coreFeatures.map((feat, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2 rounded-lg border bg-background/50 p-2"
            >
              <div className="grid min-w-0 grid-cols-1 gap-2 flex-1">
                <Input
                  value={feat.icon}
                  onChange={(e) =>
                    handleFeatureChange(idx, "icon", e.target.value)
                  }
                  aria-label={t("projectEditor.iconPlaceholder")}
                  placeholder={t("projectEditor.iconPlaceholder")}
                  className="text-xs h-8"
                />
                <Input
                  value={feat.text}
                  onChange={(e) =>
                    handleFeatureChange(idx, "text", e.target.value)
                  }
                  aria-label={t("projectEditor.featureTitle")}
                  placeholder={t("projectEditor.featureTitle")}
                  className="text-xs h-8"
                />
                <Input
                  value={feat.desc}
                  onChange={(e) =>
                    handleFeatureChange(idx, "desc", e.target.value)
                  }
                  aria-label={t("projectEditor.featureDescription")}
                  placeholder={t("projectEditor.featureDescription")}
                  className="text-xs h-8"
                />
              </div>
              {coreFeatures.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => handleRemoveFeature(idx)}
                  aria-label={t("projectEditor.removeFeature")}
                  title={t("projectEditor.removeFeature")}
                  className="text-destructive hover:bg-destructive/10"
                >
                  <IconTrash className="size-3.5" />
                </Button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Actions (embedded dialog only; full page uses sticky bar) */}
      {variant === "embedded" && (
        <div className="flex items-center justify-end gap-2 border-t pt-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCancel}
            disabled={isSubmitting}
          >
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            size="sm"
            disabled={isSubmitting}
            className="gap-1.5"
          >
            {isSubmitting && <IconLoader2 className="size-3.5 animate-spin" />}
            {t("contentWorkflow.saveDraft")}
          </Button>
        </div>
      )}
    </form>
  );

  if (variant === "embedded") {
    return formFields;
  }

  return (
    <DocumentWorkspaceShell
      backHref="/dashboard/projects"
      backLabel={t("projectEditor.back")}
      description={t("projects.formSubtitle")}
      isPublished={Boolean(project?.localization?.[contentLocale]?.isPublished)}
      metaButtonLabel={t("projectEditor.metadata")}
      metaPanelTitle={t("projectEditor.metadataTitle")}
      title={title}
      onTitleChange={handleTitleChange}
      titlePlaceholder={t("projects.formTitlePlaceholder")}
      initialContent={project?.content || []}
      onEditorChange={(next) => {
        trackContent(next);
        setDocumentation(next);
      }}
      assetModule="project"
      folderKey={slug || "draft"}
      blocks={documentation}
      metadataPanel={formFields}
      footerActions={
        <>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCancel}
            disabled={isSubmitting}
            className="h-8 text-xs"
          >
            {t("common.cancel")}
          </Button>
          <Button
            type="button"
            onClick={() => void handleSubmit()}
            size="sm"
            variant="secondary"
            disabled={isSubmitting}
            className="h-8 text-xs gap-1.5"
          >
            {isSubmitting && <IconLoader2 className="size-3.5 animate-spin" />}
            {t("contentWorkflow.saveDraft")}
          </Button>
        </>
      }
    />
  );
}

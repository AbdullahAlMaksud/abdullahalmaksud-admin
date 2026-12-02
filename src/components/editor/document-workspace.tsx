"use client";

import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useWorkflowFooter } from "./workflow-footer-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  PageSubHeader,
  StickyActionFooter,
} from "@/components/dashboard-01/components/sticky-action-bar";
import { LexicalBlockEditor } from "./lexical-editor";
import { BlockInspectorDialog } from "./block-inspector-dialog";
import type { BlogBlock, SerializedEditorContent } from "./block-types";
import {
  IconBraces,
  IconFileText,
  IconLayoutSidebarRight,
  IconX,
} from "@tabler/icons-react";

export interface MetadataSectionProps {
  title: string;
  icon?: React.ReactNode;
  right?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Plain borderless section block for right-hand document metadata drawers.
 */
export function MetadataSection({
  title,
  icon,
  right,
  children,
}: MetadataSectionProps) {
  return (
    <section className="py-4 space-y-2.5 first:pt-1 last:pb-1">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-foreground/85">
          {icon}
          <span>{title}</span>
        </h3>
        {right}
      </div>
      <div>{children}</div>
    </section>
  );
}

export interface DocumentWorkspaceShellProps {
  backHref: string;
  backLabel: string;
  description: string;
  isPublished: boolean;
  publishedBadgeText?: string;
  draftBadgeText?: string;
  metaButtonLabel: string;
  metaPanelTitle: string;
  title: string;
  onTitleChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  titlePlaceholder: string;
  titleIcon?: React.ReactNode;
  initialContent?: unknown;
  onEditorChange: (
    blocks: BlogBlock[],
    serialized: SerializedEditorContent,
  ) => void;
  editorPlaceholder?: string;
  assetModule: string;
  folderKey: string;
  blocks: BlogBlock[];
  metadataPanel: React.ReactNode;
  footerActions: React.ReactNode;
  defaultMetaOpen?: boolean;
}

/**
 * Shared Notion-style modular writing workspace shell (full-screen borderless block canvas,
 * toggleable right-side metadata drawer, sticky footer actions, and block inspector).
 */
export function DocumentWorkspaceShell({
  backHref,
  backLabel,
  description,
  isPublished,
  publishedBadgeText = "● Live / Published",
  draftBadgeText = "Draft Mode",
  metaButtonLabel,
  metaPanelTitle,
  title,
  onTitleChange,
  titlePlaceholder,
  titleIcon,
  initialContent,
  onEditorChange,
  editorPlaceholder,
  assetModule,
  folderKey,
  blocks,
  metadataPanel,
  footerActions,
  defaultMetaOpen = false,
}: DocumentWorkspaceShellProps) {
  const { t } = useTranslation();
  const workflow = useWorkflowFooter();
  const titleId = React.useId();
  const shellRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const observer = new ResizeObserver(() => {
      shellRef.current?.style.setProperty(
        "--editor-top-offset",
        `${header.getBoundingClientRect().height}px`,
      );
    });
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  const [isMetaOpen, setIsMetaOpen] = useState(defaultMetaOpen);
  const [isInspectorOpen, setIsInspectorOpen] = useState(false);

  return (
    <div ref={shellRef} className="flex flex-1 min-w-0 flex-col w-full">
      <div ref={headerRef} className="sticky top-0 z-30 bg-background">
        <PageSubHeader
          className="static"
          backHref={backHref}
          backLabel={backLabel}
          description={description}
          right={
            <>
              {!workflow && (
                <Badge
                  variant={isPublished ? "default" : "outline"}
                  className={`text-xs font-medium ${
                    isPublished
                      ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/30"
                      : "bg-amber-500/10 text-amber-500 border-amber-500/30"
                  }`}
                >
                  {isPublished ? publishedBadgeText : draftBadgeText}
                </Badge>
              )}
              <Button
                type="button"
                variant={isMetaOpen ? "secondary" : "outline"}
                size="sm"
                onClick={() => setIsMetaOpen((prev) => !prev)}
                aria-expanded={isMetaOpen}
                className="h-8 gap-1.5 px-2.5 text-xs font-medium"
              >
                <IconLayoutSidebarRight className="size-3.5" />
                <span>{metaButtonLabel}</span>
              </Button>
            </>
          }
        />
      </div>

      {/* Main Writing Canvas + Toggleable Metadata Side Panel */}
      <div className="flex flex-1 min-w-0 flex-col lg:flex-row">
        <div className="flex flex-1 min-w-0 flex-col px-4 sm:px-6 lg:px-10 py-6 gap-4">
          <LexicalBlockEditor
            borderless
            assetModule={assetModule}
            folderKey={folderKey}
            initialContent={initialContent}
            onChange={onEditorChange}
            placeholder={editorPlaceholder}
            stickyHeader={
              <div className="flex items-center gap-3 bg-background py-4">
                <span
                  aria-hidden="true"
                  className="flex w-8 sm:w-11 shrink-0 items-center justify-start pl-1 text-muted-foreground/60"
                >
                  {titleIcon ?? (
                    <IconFileText className="size-6 stroke-[1.6]" />
                  )}
                </span>
                <input
                  id={titleId}
                  type="text"
                  placeholder={titlePlaceholder}
                  value={title}
                  onChange={onTitleChange}
                  className="min-w-0 flex-1 bg-transparent border-0 p-0 text-2xl sm:text-3xl font-bold tracking-tight text-foreground placeholder:text-muted-foreground/45 focus:outline-none"
                />
              </div>
            }
          />
        </div>

        {isMetaOpen && (
          <>
            <button
              type="button"
              className="fixed inset-0 z-40 bg-black/40 lg:hidden"
              onClick={() => setIsMetaOpen(false)}
              aria-label={t("contentWorkflow.closeMetadata")}
            />
            <aside className="fixed inset-y-0 right-0 z-50 w-[min(24rem,100vw)] overflow-y-auto border-l border-border bg-background px-4 py-4 shadow-xl lg:sticky lg:inset-auto lg:top-[var(--editor-top-offset,0px)] lg:z-10 lg:max-h-[calc(100dvh-10rem)] lg:w-[360px] xl:w-[390px] lg:shrink-0 lg:self-start lg:px-5 lg:shadow-none space-y-3">
              <div className="flex items-center justify-between pb-2.5 border-b border-neutral-200/80">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {metaPanelTitle}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => setIsMetaOpen(false)}
                  aria-label={t("contentWorkflow.closeMetadata")}
                >
                  <IconX className="size-3.5" />
                </Button>
              </div>

              <div className="divide-y divide-neutral-200/80 dark:divide-border/70">
                {metadataPanel}
              </div>
            </aside>
          </>
        )}
      </div>

      <StickyActionFooter
        left={
          <>
            {workflow?.status}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsInspectorOpen(true)}
              className="h-8 gap-1.5 text-xs font-mono text-muted-foreground hover:text-foreground"
            >
              <IconBraces className="size-4 text-primary" />
              <span>
                {t("contentWorkflow.inspectBlocks", { count: blocks.length })}
              </span>
            </Button>
          </>
        }
        right={
          <>
            {footerActions}
            {workflow?.actions}
          </>
        }
      />

      <BlockInspectorDialog
        open={isInspectorOpen}
        onOpenChange={setIsInspectorOpen}
        blocks={blocks}
      />
    </div>
  );
}

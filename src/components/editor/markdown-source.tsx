"use client";

import { useTranslation } from "react-i18next";
import { MarkdownPreview } from "./markdown-preview";
import type { BlogBlock } from "./block-types";

export function blocksToMarkdown(content: unknown): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return (content as BlogBlock[])
    .map((block) => {
      const data = block.data || {};
      if (block.type === "markdown") return data.markdown || "";
      if (block.type === "heading")
        return `${"#".repeat(data.level || 2)} ${data.text || ""}`;
      if (block.type === "code")
        return `\`\`\`${data.language || "text"}\n${data.code || ""}\n\`\`\``;
      if (block.type === "list")
        return (data.items || [])
          .map(
            (item, index) =>
              `${data.listType === "number" || data.style === "ordered" ? `${index + 1}.` : "-"} ${item}`,
          )
          .join("\n");
      if (block.type === "divider") return "---";
      if (block.type === "quote")
        return ((data.text || "") + (data.author ? `\n— ${data.author}` : ""))
          .split("\n")
          .map((line) => "> " + line)
          .join("\n");
      if (block.type === "table") {
        const row = (cells: string[]) =>
          "| " +
          cells.map((cell) => cell.replace(/\|/g, "\\|")).join(" | ") +
          " |";
        return (
          [
            row(data.headers || []),
            row((data.headers || []).map(() => "---")),
            ...(data.rows || []).map(row),
          ].join("\n") + (data.caption ? `\n\n*${data.caption}*` : "")
        );
      }
      if (block.type === "image")
        return `![${data.alt || ""}](${data.url || data.src || ""})${data.caption ? `\n\n*${data.caption}*` : ""}`;
      return data.text || "";
    })
    .filter(Boolean)
    .join("\n\n");
}

export function MarkdownSource({
  value,
  onChange,
  id = "markdown-source",
  flowchartOnly = false,
  showPreview = true,
}: {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  flowchartOnly?: boolean;
  showPreview?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className="min-w-0 space-y-2">
      <label htmlFor={id} className="text-sm font-semibold">
        {t("documentation.source")}
      </label>
      <p className="text-xs text-muted-foreground">{t("documentation.help")}</p>
      {flowchartOnly &&
        !/^\s*\u0060\u0060\u0060mermaid\s*\n(?:flowchart|graph)\s+(?:TD|TB|BT|LR|RL)\b[\s\S]*\n\u0060\u0060\u0060\s*$/.test(
          value,
        ) && (
          <p role="alert" className="text-sm text-destructive">
            {t("documentation.flowchartOnly")}
          </p>
        )}
      <input
        type="file"
        accept=".md,.markdown,.txt"
        aria-label={t("documentation.importMarkdown")}
        className="block max-w-full text-xs file:mr-3 file:border file:bg-background file:px-3 file:py-2"
        onChange={async (event) => {
          const input = event.currentTarget;
          const file = input.files?.[0];
          if (file) onChange(await file.text());
          input.value = "";
        }}
      />
      <textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        spellCheck={false}
        className="min-h-[180px] w-full resize-y rounded-none border bg-background p-4 font-mono text-sm leading-relaxed"
      />
      {showPreview && (
        <details open>
          <summary className="cursor-pointer text-xs font-semibold">
            {t("documentation.preview")}
          </summary>
          <div className="mt-3">
            <MarkdownPreview source={value} />
          </div>
        </details>
      )}
    </div>
  );
}

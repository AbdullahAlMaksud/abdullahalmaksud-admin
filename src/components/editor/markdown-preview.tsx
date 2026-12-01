"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { resolveAssetUrl } from "@/lib/asset-url";

function PreviewImage({ src, alt }: { src?: string; alt?: string }) {
  const [failed, setFailed] = useState(false);
  const { t } = useTranslation();
  return failed || !src ? (
    <span role="img" aria-label={alt || t("documentation.imageUnavailable")} className="block border border-dashed p-4 text-muted-foreground">
      {alt || t("documentation.imageUnavailable")}
    </span>
  ) : (
    // Content images can be hosted outside the Next.js image optimizer allowlist.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={resolveAssetUrl(src)} alt={alt || ""} className="max-w-full" onError={() => setFailed(true)} />
  );
}

function FlowchartPreview({ source }: { source: string }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const target = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const { t } = useTranslation();
  useEffect(() => {
    let active = true;
    async function render() {
      try {
        const { default: mermaid } = await import("mermaid");
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          suppressErrorRendering: true,
          theme: "neutral",
          flowchart: { htmlLabels: false },
        });
        const { svg } = await mermaid.render(`adminDiagram${id}`, source);
        if (active && target.current) {
          target.current.innerHTML = svg;
          setFailed(false);
        }
      } catch {
        if (active) setFailed(true);
      }
    }
    void render();
    return () => {
      active = false;
    };
  }, [source, id]);
  return failed ? (
    <p role="status" className="text-sm text-muted-foreground">
      {t("documentation.diagramError")}
    </p>
  ) : (
    <div
      ref={target}
      className="overflow-x-auto [&_svg]:mx-auto [&_svg]:h-auto"
    />
  );
}

export function MarkdownPreview({ source }: { source: string }) {
  const content = /^\s*(flowchart|graph|sequenceDiagram)\b/.test(source)
    ? `\`\`\`mermaid\n${source}\n\`\`\``
    : source;
  return (
    <div className="space-y-3 overflow-x-auto border bg-white p-4 text-sm text-black [&_h2]:mt-5 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:font-semibold [&_p]:my-3 [&_table]:w-full [&_td]:border [&_td]:p-2 [&_th]:border [&_th]:bg-neutral-100 [&_th]:p-2 [&_ul]:list-disc [&_ul]:pl-5 [&_a]:underline">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          img: ({src, alt}) => <PreviewImage key={typeof src === "string" ? src : ""} src={typeof src === "string" ? src : undefined} alt={alt} />,
          pre: ({ children }) => <>{children}</>,
          code: ({ className, children }) =>
            /language-mermaid/.test(className || "") ? (
              <FlowchartPreview source={String(children).trim()} />
            ) : (
              <code className="whitespace-pre-wrap font-mono">{children}</code>
            ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

"use client";

import React from "react";
import {
  DecoratorNode,
  $applyNodeReplacement,
  $getNodeByKey,
  type NodeKey,
  type LexicalNode,
  type SerializedLexicalNode,
} from "lexical";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { useTranslation } from "react-i18next";
import { MarkdownSource } from "./markdown-source";

type SerializedMarkdownNode = SerializedLexicalNode & { source: string };

export const FlowchartPreviewContext = React.createContext(true);

function MarkdownBlock({
  source,
  nodeKey,
}: {
  source: string;
  nodeKey: NodeKey;
}) {
  const [editor] = useLexicalComposerContext();
  const { t } = useTranslation();
  const showPreview = React.useContext(FlowchartPreviewContext);
  return (
    <section contentEditable={false} className="my-4 space-y-3 border p-4">
      <div className="flex items-center justify-between gap-3">
        <strong className="text-sm">{t("documentation.blockTitle")}</strong>
        <button
          type="button"
          className="text-xs underline"
          onClick={() => editor.update(() => $getNodeByKey(nodeKey)?.remove())}
        >
          {t("documentation.removeBlock")}
        </button>
      </div>
      <MarkdownSource
        flowchartOnly
        showPreview={showPreview}
        value={source}
        id={`markdown-${nodeKey}`}
        onChange={(value) =>
          editor.update(() => {
            const node = $getNodeByKey(nodeKey);
            if ($isMarkdownNode(node)) node.setSource(value);
          })
        }
      />
    </section>
  );
}

export class MarkdownNode extends DecoratorNode<React.JSX.Element> {
  __source: string;
  constructor(source = "", key?: NodeKey) {
    super(key);
    this.__source = source;
  }
  static getType() {
    return "markdown";
  }
  static clone(node: MarkdownNode) {
    return new MarkdownNode(node.__source, node.__key);
  }
  static importJSON(node: SerializedMarkdownNode) {
    return $createMarkdownNode(node.source);
  }
  exportJSON(): SerializedMarkdownNode {
    return { ...super.exportJSON(), source: this.__source };
  }
  createDOM() {
    return document.createElement("div");
  }
  updateDOM(): false {
    return false;
  }
  isInline(): false {
    return false;
  }
  getTextContent() {
    return this.__source;
  }
  setSource(source: string) {
    this.getWritable().__source = source;
  }
  decorate() {
    return <MarkdownBlock source={this.__source} nodeKey={this.__key} />;
  }
}
export function $createMarkdownNode(source = "") {
  return $applyNodeReplacement(new MarkdownNode(source));
}
export function $isMarkdownNode(
  node: LexicalNode | null | undefined,
): node is MarkdownNode {
  return node instanceof MarkdownNode;
}

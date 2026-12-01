import { $isLinkNode } from "@lexical/link";
import {
  $getRoot,
  $getState,
  $setState,
  createState,
  $isTextNode,
  $isElementNode,
  $createLineBreakNode,
  type ElementNode,
  $createParagraphNode,
  $createTextNode,
  $isParagraphNode,
  type EditorState,
  type LexicalEditor,
  type LexicalNode,
} from "lexical";
import {
  $createHeadingNode,
  $isHeadingNode,
  $createQuoteNode,
  $isQuoteNode,
  type HeadingTagType,
} from "@lexical/rich-text";
import {
  $createListNode,
  $isListNode,
  $createListItemNode,
  type ListNode,
} from "@lexical/list";
import { $createCodeNode, $isCodeNode, type CodeNode } from "@lexical/code";
import {
  $createHorizontalRuleNode,
  $isHorizontalRuleNode,
} from "@lexical/react/LexicalHorizontalRuleNode";
import {
  $convertToMarkdownString,
  $convertFromMarkdownString,
  TRANSFORMERS,
} from "@lexical/markdown";

import type { BlogBlock, SerializedEditorContent } from "./block-types";
import { $createImageNode, $isImageNode } from "./image-node";
import { $createTableNode, $isTableNode } from "./table-node";
import { $createMarkdownNode, $isMarkdownNode } from "./markdown-node";

function generateBlockId(): string {
  return "blk_" + Math.random().toString(36).substring(2, 9);
}

const blockIdState = createState("aamBlockId", {
  parse: (value) => (typeof value === "string" ? value : ""),
});
const blockExtrasState = createState("aamBlockExtras", {
  parse: (value) => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {},
});
const nativeFields: Record<string, string[]> = {
  paragraph: ["text"], heading: ["text", "level"], quote: ["text"],
  code: ["text", "code", "language"], list: ["items", "listType", "style", "text"],
  image: ["src", "url", "alt", "caption"], table: ["headers", "rows"],
  markdown: ["markdown", "text"], divider: [],
};
const sessionBlockIds = new Map<string, string>();
function blockId(node: LexicalNode): string {
  const stored = $getState(node, blockIdState);
  if (stored) return stored;
  const key = node.getKey();
  if (!sessionBlockIds.has(key)) sessionBlockIds.set(key, generateBlockId());
  return sessionBlockIds.get(key)!;
}
function inlineMarkdown(node: LexicalNode): string {
  if ($isTextNode(node)) {
    let text = node.getTextContent();
    if (node.hasFormat("code")) return "\`" + text + "\`";
    if (node.hasFormat("bold")) text = "**" + text + "**";
    if (node.hasFormat("italic")) text = "*" + text + "*";
    if (node.hasFormat("strikethrough")) text = "~~" + text + "~~";
    return text;
  }
  if ($isLinkNode(node))
    return (
      "[" +
      node.getChildren().map(inlineMarkdown).join("") +
      "](" +
      node.getURL() +
      ")"
    );
  if ($isElementNode(node))
    return node.getChildren().map(inlineMarkdown).join("");
  return node.getTextContent();
}
function appendInline(target: ElementNode, text: string) {
  const holder = $createParagraphNode();
  $convertFromMarkdownString(text, TRANSFORMERS.filter(t => t.type === "text-format" || t.type === "text-match"), holder);
  holder.getChildren().forEach((child, index) => {
    if (index) target.append($createLineBreakNode());
    if ($isElementNode(child)) target.append(...child.getChildren());
    else target.append(child);
  });
}

/**
 * Serializes the current Lexical EditorState into a clean, structured BlogBlock array.
 */
export function lexicalToBlocks(
  editorState: EditorState,
): SerializedEditorContent {
  return editorState.read(() => {
    const root = $getRoot();
    const children = root.getChildren();
    const blocks: BlogBlock[] = [];

    let totalText = "";

    for (let i = 0; i < children.length; i++) {
      const node = children[i];
      const text = node.getTextContent();
      const richText = inlineMarkdown(node);
      totalText += (totalText ? " " : "") + text;

      if ($isMarkdownNode(node)) {
        blocks.push({
          id: blockId(node),
          type: "markdown",
          data: { markdown: node.getTextContent() },
        });
      } else if ($isHeadingNode(node)) {
        const tag = node.getTag();
        const level = (parseInt(tag.replace("h", ""), 10) || 2) as
          1 | 2 | 3 | 4 | 5 | 6;
        blocks.push({
          id: blockId(node),
          type: "heading",
          data: {
            level,
            text: richText,
            markdown: `${"#".repeat(level)} ${richText}`,
          },
        });
      } else if ($isQuoteNode(node)) {
        blocks.push({
          id: blockId(node),
          type: "quote",
          data: {
            text: richText,
            markdown: `> ${richText}`,
          },
        });
      } else if ($isCodeNode(node)) {
        const codeNode = node as CodeNode;
        const language = codeNode.getLanguage() || "typescript";
        blocks.push({
          id: blockId(node),
          type: "code",
          data: {
            code: text,
            language,
            markdown: `\`\`\`${language}\n${text}\n\`\`\``,
          },
        });
      } else if ($isListNode(node)) {
        const listNode = node as ListNode;
        const listType =
          listNode.getListType() === "number" ? "number" : "bullet";
        const items = listNode
          .getChildren()
          .map((child: LexicalNode) => inlineMarkdown(child))
          .filter(Boolean);

        const listMarkdown = items
          .map((item, idx) =>
            listType === "number" ? `${idx + 1}. ${item}` : `- ${item}`,
          )
          .join("\n");

        blocks.push({
          id: blockId(node),
          type: "list",
          data: {
            listType,
            items,
            markdown: listMarkdown,
          },
        });
      } else if ($isImageNode(node)) {
        const src = node.getSrc();
        const alt = node.getAltText();
        const caption = node.getCaption();
        const mdImage = `![${alt || caption || ""}](${src})`;
        blocks.push({
          id: blockId(node),
          type: "image",
          data: {
            url: src,
            ...(alt ? { alt } : {}),
            ...(caption ? { caption } : {}),
            markdown: caption ? `${mdImage}\n*${caption}*` : mdImage,
          },
        });
      } else if ($isTableNode(node)) {
        const headers = node.getHeaders();
        const rows = node.getRows();
        blocks.push({
          id: blockId(node),
          type: "table",
          data: {
            headers,
            rows,
            markdown: node.toMarkdown(),
          },
        });
      } else if ($isHorizontalRuleNode(node)) {
        blocks.push({
          id: blockId(node),
          type: "divider",
          data: {
            markdown: "---",
          },
        });
      } else if ($isParagraphNode(node)) {
        // Only include paragraphs that have content or preserve empty line if intentional
        blocks.push({
          id: blockId(node),
          type: "paragraph",
          data: {
            text: richText,
            markdown: richText,
          },
        });
      } else {
        // Fallback for any other node types
        blocks.push({
          id: blockId(node),
          type: "paragraph",
          data: {
            text: richText,
            markdown: richText,
          },
        });
      }
      const latest = blocks[blocks.length - 1];
      if (latest) latest.data = { ...$getState(node, blockExtrasState), ...latest.data };
    }

    // Convert whole document to markdown string using Lexical markdown transformers
    let fullMarkdown = "";
    const hasCustomBlocks = blocks.some(
      (b) => b.type === "image" || b.type === "table" || b.type === "markdown",
    );
    if (hasCustomBlocks) {
      fullMarkdown = blocks
        .map((b) => b.data.markdown || b.data.text || "")
        .filter(Boolean)
        .join("\n\n");
    } else {
      try {
        fullMarkdown = $convertToMarkdownString(TRANSFORMERS);
      } catch {
        fullMarkdown = blocks
          .map((b) => b.data.markdown || b.data.text || "")
          .filter(Boolean)
          .join("\n\n");
      }
    }

    const words = totalText
      .trim()
      .split(/\s+/)
      .filter((w) => w.length > 0);

    for (const block of blocks)
      if (block.type !== "markdown") delete block.data.markdown;
    return {
      blocks,
      markdown: fullMarkdown,
      wordCount: words.length,
      characterCount: totalText.length,
    };
  });
}

/**
 * Hydrates a Lexical editor with data from either:
 * 1. BlogBlock[] array
 * 2. Raw Lexical State JSON
 * 3. Markdown or plain text string
 */
export function populateEditorFromBlocks(
  editor: LexicalEditor,
  rawContent: any,
): void {
  if (!rawContent) {
    editor.update(() => {
      const root = $getRoot();
      root.clear();
      root.append($createParagraphNode());
    });
    return;
  }

  // Case 1: BlogBlock array
  if (Array.isArray(rawContent)) {
    editor.update(() => {
      const root = $getRoot();
      root.clear();

      if (rawContent.length === 0) {
        root.append($createParagraphNode());
        return;
      }

      for (const block of rawContent as BlogBlock[]) {
        if (!block || !block.type) continue;

        const before = root.getChildrenSize();
        switch (block.type) {
          case "markdown": {
            root.append(
              $createMarkdownNode(
                block.data?.markdown || block.data?.text || "",
              ),
            );
            break;
          }
          case "heading": {
            const level = (block.data?.level || 2) as 1 | 2 | 3 | 4 | 5 | 6;
            const headingTag: HeadingTagType = `h${level}`;
            const headingNode = $createHeadingNode(headingTag);
            appendInline(headingNode, block.data?.text || "");
            root.append(headingNode);
            break;
          }
          case "quote": {
            const quoteNode = $createQuoteNode();
            appendInline(quoteNode, block.data?.text || "");
            root.append(quoteNode);
            break;
          }
          case "code": {
            const codeNode = $createCodeNode(
              block.data?.language || "typescript",
            );
            codeNode.append(
              $createTextNode(block.data?.code || block.data?.text || ""),
            );
            root.append(codeNode);
            break;
          }
          case "list": {
            const listType =
              block.data?.listType === "number" || block.data?.style === "ordered" ? "number" : "bullet";
            const listNode = $createListNode(listType);
            const items = block.data?.items || [];
            if (items.length > 0) {
              for (const it of items) {
                const li = $createListItemNode();
                appendInline(li, it);
                listNode.append(li);
              }
            } else {
              const li = $createListItemNode();
              appendInline(li, block.data?.text || "");
              listNode.append(li);
            }
            root.append(listNode);
            break;
          }
          case "image": {
            const url = block.data?.url || block.data?.src || "";
            if (url) {
              root.append(
                $createImageNode({
                  src: url,
                  altText: block.data?.alt || "",
                  caption: block.data?.caption || "",
                }),
              );
            }
            break;
          }
          case "table": {
            root.append(
              $createTableNode({
                headers: block.data?.headers,
                rows: block.data?.rows,
              }),
            );
            break;
          }
          case "divider": {
            root.append($createHorizontalRuleNode());
            break;
          }
          case "paragraph":
          default: {
            const p = $createParagraphNode();
            appendInline(p, block.data?.text || "");
            root.append(p);
            break;
          }
        }
        const added = root.getLastChild();
        if (added && root.getChildrenSize() > before) {
          $setState(added, blockIdState, block.id || generateBlockId());
          const extras: Record<string, unknown> = { ...block.data };
          for (const key of [...(nativeFields[block.type] || []), "markdown"]) delete extras[key];
          $setState(added, blockExtrasState, extras);
        }
      }

      // Ensure at least one node exists
      if (root.getChildrenSize() === 0) {
        root.append($createParagraphNode());
      }
    });
    return;
  }

  // Case 2: Object with blocks property
  if (typeof rawContent === "object" && Array.isArray(rawContent.blocks)) {
    populateEditorFromBlocks(editor, rawContent.blocks);
    return;
  }

  // Case 3: Lexical State JSON string
  if (
    typeof rawContent === "string" &&
    rawContent.trim().startsWith("{") &&
    rawContent.includes('"root"')
  ) {
    try {
      const parsed = editor.parseEditorState(rawContent);
      editor.setEditorState(parsed);
      return;
    } catch {
      // Fallback to markdown parser below
    }
  }

  // Case 4: Markdown or plain text string
  if (typeof rawContent === "string") {
    editor.update(() => {
      try {
        $convertFromMarkdownString(rawContent, TRANSFORMERS);
      } catch {
        const root = $getRoot();
        root.clear();
        const p = $createParagraphNode();
        p.append($createTextNode(rawContent));
        root.append(p);
      }
    });
  }
}

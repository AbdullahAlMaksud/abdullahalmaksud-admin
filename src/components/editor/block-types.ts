export type BlockType =
  | "markdown"
  | "paragraph"
  | "heading"
  | "quote"
  | "code"
  | "list"
  | "divider"
  | "image"
  | "table";

export interface BlogBlock {
  id: string;
  type: BlockType;
  data: {
    text?: string;
    level?: 1 | 2 | 3 | 4 | 5 | 6;
    listType?: "bullet" | "number";
    style?: "ordered" | "unordered";
    items?: string[];
    code?: string;
    language?: string;
    url?: string;
    src?: string;
    caption?: string;
    author?: string;
    alt?: string;
    headers?: string[];
    rows?: string[][];
    markdown?: string;
  };
}

export interface SerializedEditorContent {
  blocks: BlogBlock[];
  markdown: string;
  wordCount: number;
  characterCount: number;
}

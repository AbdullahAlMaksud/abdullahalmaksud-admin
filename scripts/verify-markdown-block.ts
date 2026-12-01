import assert from "node:assert/strict";
import { LinkNode, $createLinkNode } from "@lexical/link";
import {
  createEditor,
  $getRoot,
  $createParagraphNode,
  $createTextNode,
} from "lexical";
import {
  MarkdownNode,
  $createMarkdownNode,
} from "../src/components/editor/markdown-node";
import {
  lexicalToBlocks,
  populateEditorFromBlocks,
} from "../src/components/editor/block-serializer";

async function verify() {
  const source = "```mermaid\nflowchart TD\nA[Draft] --> B[Published]\n```";
  const config = {
    nodes: [MarkdownNode, LinkNode],
    onError(error: Error) {
      throw error;
    },
  };
  const editor = createEditor(config);
  editor.update(
    () => {
      $getRoot().append(
        $createParagraphNode().append($createTextNode("Before "),$createTextNode("Strong").toggleFormat("bold"),$createTextNode(" "),$createLinkNode("https://example.com/docs").append($createTextNode("Docs"))),
        $createMarkdownNode(source),
        $createParagraphNode().append($createTextNode("After")),
      );
    },
    { discrete: true },
  );
  const blocks = lexicalToBlocks(editor.getEditorState()).blocks;
  assert.equal(blocks.length, 3);
  assert.match(blocks[0].data.text || "", /\*\*Strong\*\*/);
  assert.match(blocks[0].data.text || "", /\[Docs\]\(https:\/\/example.com\/docs\)/);
  assert.deepEqual(lexicalToBlocks(editor.getEditorState()).blocks.map(b=>b.id),blocks.map(b=>b.id));
  assert.equal(blocks[1].type, "markdown");
  assert.equal(blocks[1].data.markdown, source);
  const restored = createEditor(config);
  populateEditorFromBlocks(restored, blocks);
  await new Promise((resolve) => setTimeout(resolve, 0));
  const saved = lexicalToBlocks(restored.getEditorState()).blocks;
  assert.deepEqual(saved.map(b=>b.id),blocks.map(b=>b.id));
  assert.deepEqual(
    saved.map((block) => [block.type, block.data]),
    blocks.map((block) => [block.type, block.data]),
  );
  const fromJson = createEditor(config);
  fromJson.setEditorState(
    fromJson.parseEditorState(JSON.stringify(editor.getEditorState().toJSON())),
  );
  assert.equal(
    lexicalToBlocks(fromJson.getEditorState()).blocks[1].data.markdown,
    source,
  );
  console.log(
    "Mixed paragraph/Markdown block persistence and Lexical JSON round-trip passed.",
  );
}
void verify();

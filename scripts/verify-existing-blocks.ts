import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createEditor } from 'lexical';
import { HeadingNode, QuoteNode } from '@lexical/rich-text';
import { ListNode, ListItemNode } from '@lexical/list';
import { CodeNode, CodeHighlightNode } from '@lexical/code';
import { LinkNode, AutoLinkNode } from '@lexical/link';
import { HorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode';
import { MarkdownNode } from '../src/components/editor/markdown-node';
import { ImageNode } from '../src/components/editor/image-node';
import { TableNode } from '../src/components/editor/table-node';
import { populateEditorFromBlocks, lexicalToBlocks } from '../src/components/editor/block-serializer';
async function main(){
const fixtures=JSON.parse(fs.readFileSync('../.bilingual-work/roundtrip-fixtures.json','utf8'));
const report=[];
for(const f of fixtures){
 const editor=createEditor({nodes:[HeadingNode,QuoteNode,ListNode,ListItemNode,CodeNode,CodeHighlightNode,LinkNode,AutoLinkNode,HorizontalRuleNode,MarkdownNode,ImageNode,TableNode],onError(e){throw e;}});
 populateEditorFromBlocks(editor,f.blocks); await new Promise(r=>setTimeout(r,0));
 const result=lexicalToBlocks(editor.getEditorState()).blocks;
 const label=`${f.kind}/${f.slug}/${f.locale}`;
 assert.deepEqual(result.map(b=>[b.id,b.type]),f.blocks.map((b:any)=>[b.id,b.type]),label+' IDs/types');
 const meaningful=(blocks:any[])=>blocks.map(b=>{const d={...b.data};if(b.type==='image'){d.url=d.url||d.src;delete d.src;}if(b.type==='list'){d.listType=d.listType||(d.style==='ordered'?'number':'bullet');delete d.style;}return Object.fromEntries(Object.entries(d).filter(([k,v])=>v!==''&&v!==undefined&&k!=='markdown'||b.type==='markdown'));});
 assert.deepEqual(meaningful(result),meaningful(f.blocks),label+' content');
 report.push({label,blocks:result.length,passed:true});
}
fs.writeFileSync('../.bilingual-work/existing-block-roundtrip.json',JSON.stringify(report,null,2)); console.log(JSON.stringify({passed:true,fixtures:report.length}));
}void main();

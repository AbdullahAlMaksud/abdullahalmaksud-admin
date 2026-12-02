/** Stored blocks always use one fenced Mermaid flowchart, even when pasted raw. */
export function normalizeFlowchartSource(value: string) {
  const trimmed = value.trim();
  const fenced = /^```mermaid\s*\n([\s\S]*?)\n```$/i.exec(trimmed);
  const body = (fenced ? fenced[1] : trimmed).trim();
  if (
    !/^(?:flowchart|graph)\s+(?:TD|TB|BT|LR|RL)\b([\s\S]+)$/.test(body) ||
    !body.replace(/^(?:flowchart|graph)\s+\w+/, "").trim() ||
    /%%\{|<script|click\s+|javascript:|^\s*---/im.test(body)
  ) {
    throw new Error("Invalid flowchart");
  }
  return {
    body,
    markdown: `\u0060\u0060\u0060mermaid\n${body}\n\u0060\u0060\u0060`,
  };
}

export function flowchartCode(value: string) {
  return /^\s*```mermaid\s*\n([\s\S]*?)\n```\s*$/i.exec(value)?.[1] || value;
}

export async function validateFlowchartSource(value: string) {
  const normalized = normalizeFlowchartSource(value);
  const { default: mermaid } = await import("mermaid");
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: "strict",
    suppressErrorRendering: true,
  });
  await mermaid.parse(normalized.body);
  return normalized.markdown;
}

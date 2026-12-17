import type { Block, Span } from "@/lib/memos";

function pushSpan(out: Span[], text: string, bold: boolean) {
  if (!text) return;
  const last = out[out.length - 1];
  if (last && !!last.bold === bold) last.text += text;
  else out.push(bold ? { text, bold: true } : { text });
}

function collectInline(node: Node, bold: boolean, out: Span[]) {
  if (node.nodeType === Node.TEXT_NODE) {
    pushSpan(out, node.textContent ?? "", bold);
    return;
  }
  if (!(node instanceof HTMLElement)) return;
  const isBold = bold || node.tagName === "B" || node.tagName === "STRONG";
  node.childNodes.forEach((c) => collectInline(c, isBold, out));
}

const BLOCK_TAGS = new Set(["H1", "H2", "H3", "UL", "OL", "DIV", "P"]);

/** 에디터(contenteditable)의 DOM을 상세 화면이 쓰는 Block 배열로 바꾼다. */
export function parseBlocks(root: HTMLElement): { blocks: Block[]; chars: number } {
  const blocks: Block[] = [];
  let chars = 0;
  let run: Node[] = [];

  const flushRun = () => {
    const spans: Span[] = [];
    run.forEach((n) => collectInline(n, false, spans));
    run = [];
    const text = spans.map((s) => s.text).join("");
    if (text.trim()) {
      chars += text.trim().length;
      blocks.push({ type: "p", spans });
    }
  };

  // 브라우저가 줄을 <div> 안에 또 <div>/<ul>/<h3>로 겹쳐 만들기도 해서 안쪽까지 들어가 본다.
  const visit = (parent: Node) => {
    parent.childNodes.forEach((node) => {
      const tag = node instanceof HTMLElement ? node.tagName : "";
      if (tag === "H1" || tag === "H2" || tag === "H3") {
        flushRun();
        const text = (node.textContent ?? "").trim();
        if (text) {
          chars += text.length;
          blocks.push({ type: tag === "H3" ? "h3" : "h2", text });
        }
      } else if (tag === "UL" || tag === "OL") {
        flushRun();
        const items = Array.from(node.childNodes)
          .map((li) => (li.textContent ?? "").trim())
          .filter(Boolean);
        chars += items.reduce((n, t) => n + t.length, 0);
        if (items.length) blocks.push({ type: "list", items });
      } else if (tag === "DIV" || tag === "P") {
        flushRun();
        const hasBlockChild = Array.from(node.childNodes).some(
          (c) => c instanceof HTMLElement && BLOCK_TAGS.has(c.tagName),
        );
        if (hasBlockChild) {
          visit(node);
          flushRun();
        } else {
          run = [node];
          flushRun();
        }
      } else {
        run.push(node);
      }
    });
  };

  visit(root);
  flushRun();
  return { blocks, chars };
}

const esc = (t: string) =>
  t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** 저장된 Block 배열을 에디터에 다시 넣을 HTML로 바꾼다(수정하기용). */
export function blocksToHtml(blocks: Block[]): string {
  return blocks
    .map((b) => {
      if (b.type === "drawing") return ""; // 손글씨는 본문 에디터 밖에서 따로 다룬다.
      if (b.type === "list")
        return `<ul>${b.items.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;
      if (b.type !== "p") return `<${b.type}>${esc(b.text)}</${b.type}>`;
      return `<div>${b.spans.map((s) => (s.bold ? `<b>${esc(s.text)}</b>` : esc(s.text))).join("")}</div>`;
    })
    .join("");
}

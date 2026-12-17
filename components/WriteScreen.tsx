"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import DrawingPad from "@/components/DrawingPad";
import { blocksToHtml, parseBlocks } from "@/lib/editor";
import {
  CATEGORIES,
  MEMO_COLORS,
  type Category,
  type Memo,
  type MemoColor,
  type Stroke,
} from "@/lib/memos";
import { fetchMemo, upsertMemo } from "@/lib/memo-db";
import { clearDraft, loadDraft, saveDraft } from "@/lib/storage";

const DOT_BG: Record<MemoColor, string> = {
  blue: "bg-label-blue",
  green: "bg-label-green",
  orange: "bg-label-orange",
  pink: "bg-label-pink",
};
const COLOR_NAME: Record<MemoColor, string> = {
  blue: "파랑",
  green: "초록",
  orange: "주황",
  pink: "분홍",
};

type Fmt = { bold: boolean; h2: boolean; h3: boolean; list: boolean };
const NO_FMT: Fmt = { bold: false, h2: false, h3: false, list: false };

/** memoId가 있으면 그 메모를 고치는 화면(수정하기), 없으면 새 메모 작성 화면. */
export default function WriteScreen({ memoId }: { memoId?: string }) {
  const router = useRouter();
  const editorRef = useRef<HTMLDivElement>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category>("개인");
  const [color, setColor] = useState<MemoColor>("green");
  const [hasBody, setHasBody] = useState(false);
  const [fmt, setFmt] = useState<Fmt>(NO_FMT);
  const [bodyVersion, setBodyVersion] = useState(0);
  const [autoSaved, setAutoSaved] = useState(false);
  const [error, setError] = useState("");
  const [missing, setMissing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [drawOpen, setDrawOpen] = useState(false);
  const original = useRef<Memo | null>(null);
  const editing = memoId !== undefined;

  // 고칠 메모(Supabase) 또는 쓰던 글(임시저장)이 있으면 불러온다.
  useEffect(() => {
    document.execCommand("defaultParagraphSeparator", false, "div");
    let alive = true;
    if (memoId !== undefined) {
      fetchMemo(memoId)
        .catch(() => null)
        .then((m) => {
          if (!alive) return;
          if (!m) {
            setMissing(true);
            return;
          }
          original.current = m;
          setTitle(m.title);
          setCategory(m.category);
          setColor(m.color);
          const drawing = m.blocks.find((b) => b.type === "drawing");
          if (drawing?.type === "drawing") {
            setStrokes(drawing.strokes);
            setDrawOpen(true);
          }
          if (editorRef.current) {
            editorRef.current.innerHTML = blocksToHtml(m.blocks);
            setHasBody(!!editorRef.current.textContent?.trim());
          }
        });
      return () => {
        alive = false;
      };
    }
    const t = setTimeout(() => {
      const d = loadDraft();
      if (!d) return;
      setTitle(d.title);
      setCategory(d.category);
      setColor(d.color);
      if (d.strokes?.length) {
        setStrokes(d.strokes);
        setDrawOpen(true);
      }
      if (editorRef.current) {
        editorRef.current.innerHTML = d.html;
        setHasBody(!!editorRef.current.textContent?.trim());
      }
      setAutoSaved(true);
    }, 0);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [memoId]);

  // 바뀐 뒤 잠깐 멈추면 쓰던 글을 자동 저장한다.
  useEffect(() => {
    const html = editorRef.current?.innerHTML ?? "";
    if (editing || (!title.trim() && !hasBody && !strokes.length)) return;
    const t = setTimeout(() => {
      if (saveDraft({ title, category, color, html, strokes })) setAutoSaved(true);
    }, 600);
    return () => clearTimeout(t);
  }, [editing, title, category, color, hasBody, bodyVersion, strokes]);

  const refreshFmt = useCallback(() => {
    const ed = editorRef.current;
    const sel = window.getSelection();
    if (!ed || !sel?.anchorNode || !ed.contains(sel.anchorNode)) return;
    const block = String(document.queryCommandValue("formatBlock")).toLowerCase();
    const h2 = block === "h2" || block === "h1";
    const h3 = block === "h3";
    setFmt({
      // 제목·소제목은 원래 굵어서 브라우저가 B도 켜진 것으로 알려 준다. 그건 B 버튼에 반영하지 않는다.
      bold: document.queryCommandState("bold") && !h2 && !h3,
      h2,
      h3,
      list: document.queryCommandState("insertUnorderedList"),
    });
  }, []);

  useEffect(() => {
    document.addEventListener("selectionchange", refreshFmt);
    return () => document.removeEventListener("selectionchange", refreshFmt);
  }, [refreshFmt]);

  const run = (cmd: "bold" | "h2" | "h3" | "list") => {
    const ed = editorRef.current;
    ed?.focus();
    if (ed && ed.innerHTML === "" && cmd !== "bold") {
      // 빈 에디터에는 서식을 입힐 줄(블록)이 없어서 먼저 한 줄을 만든다.
      ed.innerHTML = "<div><br></div>";
      const r = document.createRange();
      r.setStart(ed.firstChild as Node, 0);
      r.collapse(true);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(r);
    }
    if (cmd === "bold") document.execCommand("bold");
    else if (cmd === "list") document.execCommand("insertUnorderedList");
    else {
      const on = cmd === "h2" ? fmt.h2 : fmt.h3;
      document.execCommand("formatBlock", false, on ? "div" : cmd);
    }
    onEdit();
    refreshFmt();
  };

  const onEdit = () => {
    const ed = editorRef.current;
    if (!ed) return;
    if (!ed.textContent?.trim() && !ed.querySelector("li, h2, h3")) ed.innerHTML = "";
    setHasBody(!!ed.textContent?.trim());
    setBodyVersion((v) => v + 1);
  };

  const canSave = title.trim() !== "" || hasBody || strokes.length > 0;

  const save = async () => {
    const ed = editorRef.current;
    if (!ed || !canSave || saving) return;
    const { blocks, chars } = parseBlocks(ed);
    if (strokes.length) blocks.push({ type: "drawing", strokes });
    const now = Date.now();
    const firstText = blocks
      .map((b) =>
        b.type === "p"
          ? b.spans.map((s) => s.text).join("")
          : b.type === "list"
            ? b.items.join(", ")
            : b.type === "drawing"
              ? ""
              : b.text,
      )
      .find((t) => t.trim());
    const orig = original.current;
    if (editing && !orig) return;
    const memo: Memo = {
      id: orig ? orig.id : `u-${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim() || "제목 없음",
      summary: (firstText ?? (strokes.length ? "손글씨 메모" : "")).trim().slice(0, 40),
      category,
      color,
      pinned: orig ? orig.pinned : false,
      blocks,
      charCount: chars + title.trim().length,
      createdAt: orig ? orig.createdAt : now,
      updatedAt: now,
    };
    setSaving(true);
    setError("");
    try {
      await upsertMemo(memo);
    } catch {
      setSaving(false);
      setError("메모를 저장하지 못했어요. 네트워크를 확인하고 다시 시도해 주세요.");
      return;
    }
    if (editing) router.push(`/memo/${memo.id}`);
    else {
      clearDraft();
      router.push("/");
    }
  };

  const tool = (active: boolean) =>
    `text-label-md flex h-9 items-center justify-center rounded-sm px-3 ${
      active ? "bg-label-blue-soft text-primary" : "text-text-secondary"
    }`;
  const keep = (e: React.MouseEvent) => e.preventDefault(); // 눌러도 글 선택이 풀리지 않게

  if (missing)
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-[390px] flex-col items-center justify-center gap-4 px-4">
        <p className="text-title-md text-text-primary">메모를 찾을 수 없어요</p>
        <p className="text-body-sm text-text-muted">요청한 메모가 없거나 불러오지 못했어요.</p>
        <Link href="/" className="text-label-md text-primary">
          홈으로 가기
        </Link>
      </main>
    );

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[390px] flex-col gap-4 px-4 pt-12">
      <nav className="flex items-center justify-between">
        <Link href={editing ? `/memo/${memoId}` : "/"} aria-label="뒤로가기" className="flex size-10 items-center justify-center rounded-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/chevron-left.svg" alt="" width={24} height={24} className="dark:invert" />
        </Link>
        <p className="text-caption-sm text-text-muted" aria-live="polite">
          {!editing && autoSaved ? "자동 저장됨" : ""}
        </p>
      </nav>

      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 rounded-[20px] bg-surface-card px-5 py-4">
          <span className="text-caption-sm text-text-muted">제목</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="제목을 입력하세요"
            maxLength={60}
            className="text-title-md bg-transparent text-text-primary outline-none placeholder:text-text-muted"
          />
        </label>

        <div className="flex flex-col gap-3 px-2 py-1">
          <div className="flex items-center gap-2" role="radiogroup" aria-label="분류">
            <span className="text-caption-sm text-text-muted">분류</span>
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={c === category}
                onClick={() => setCategory(c)}
                className={`text-label-md h-9 rounded-full px-4 ${
                  c === category ? "bg-primary text-text-on-primary" : "bg-surface-card text-text-secondary"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2" role="radiogroup" aria-label="색">
            <span className="text-caption-sm text-text-muted">색</span>
            {MEMO_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={c === color}
                aria-label={COLOR_NAME[c]}
                onClick={() => setColor(c)}
                className={`flex size-8 items-center justify-center rounded-full border-2 ${
                  c === color ? "border-primary" : "border-transparent"
                }`}
              >
                <span className={`size-[22px] rounded-full ${DOT_BG[c]}`} />
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col overflow-clip rounded-[20px] border-2 border-border-default bg-surface-card focus-within:border-primary">
          <div className="flex h-[52px] items-center gap-1 px-3" role="toolbar" aria-label="서식">
            <button type="button" onMouseDown={keep} onClick={() => run("bold")} aria-pressed={fmt.bold} className={tool(fmt.bold)}>
              B
            </button>
            <button type="button" onMouseDown={keep} onClick={() => run("h2")} aria-pressed={fmt.h2} className={tool(fmt.h2)}>
              제목
            </button>
            <button type="button" onMouseDown={keep} onClick={() => run("h3")} aria-pressed={fmt.h3} className={tool(fmt.h3)}>
              소제목
            </button>
            <button type="button" onMouseDown={keep} onClick={() => run("list")} aria-pressed={fmt.list} className={tool(fmt.list)}>
              목록
            </button>
            <button type="button" onClick={() => setDrawOpen((v) => !v)} aria-pressed={drawOpen} className={`${tool(drawOpen)} ml-auto`}>
              손글씨
            </button>
          </div>
          <hr className="h-px border-0 bg-border-default" />
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            role="textbox"
            aria-multiline="true"
            aria-label="본문"
            data-placeholder="내용을 입력하세요"
            onInput={onEdit}
            onPaste={(e) => {
              e.preventDefault();
              document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
            }}
            className="text-body-md min-h-[200px] px-5 py-4 text-text-secondary outline-none empty:before:text-text-muted empty:before:content-[attr(data-placeholder)] [&_b]:font-bold [&_b]:text-text-primary [&_h2]:text-title-lg [&_h2]:text-text-primary [&_h3]:text-title-md [&_h3]:text-text-primary [&_li]:mt-1 [&_li:first-child]:mt-0 [&>*+*]:mt-2 [&_ul]:list-disc [&_ul]:pl-5"
          />
          {drawOpen && (
            <>
              <hr className="h-px border-0 bg-border-default" />
              <DrawingPad strokes={strokes} onChange={setStrokes} />
            </>
          )}
        </div>
      </div>

      <div className="pointer-events-none sticky bottom-0 z-10 mt-auto pt-4 pb-[34px]">
        {error && (
          <p role="alert" className="text-caption-sm pointer-events-auto mb-2 text-center text-label-pink">
            {error}
          </p>
        )}
        <button
          type="button"
          onClick={save}
          disabled={!canSave || saving}
          className="text-button-md pointer-events-auto flex h-14 w-full items-center justify-center rounded-md bg-primary px-6 text-text-on-primary disabled:opacity-40"
        >
          {saving ? "저장하는 중…" : "저장하기"}
        </button>
      </div>
    </main>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DrawingView } from "@/components/DrawingPad";
import { deleteMemo, setPinned } from "@/lib/memo-db";
import { CATEGORY_BADGE, formatDateTime, formatFooter, type Block, type Memo } from "@/lib/memos";

const ICON_BTN = "flex size-10 items-center justify-center rounded-sm";
const DARK_INVERT = "dark:invert";

function renderBlock(block: Block, i: number) {
  switch (block.type) {
    case "drawing":
      return <DrawingView key={i} strokes={block.strokes} />;
    case "h2":
      return (
        <h2 key={i} className="text-title-lg text-text-primary">
          {block.text}
        </h2>
      );
    case "h3":
      return (
        <h3 key={i} className="text-title-md text-text-primary">
          {block.text}
        </h3>
      );
    case "p":
      return (
        <p key={i} className="text-body-md text-text-secondary">
          {block.spans.map((s, j) =>
            s.bold ? (
              <strong key={j} className="font-bold text-text-primary">
                {s.text}
              </strong>
            ) : (
              <span key={j}>{s.text}</span>
            ),
          )}
        </p>
      );
    case "list":
      return (
        <ul key={i} className="flex flex-col gap-1">
          {block.items.map((t, j) => (
            <li key={j} className="text-body-md flex gap-2 text-text-secondary">
              <span aria-hidden>•</span>
              <span className="min-w-0 flex-1">{t}</span>
            </li>
          ))}
        </ul>
      );
  }
}

export default function MemoDetailView({ memo }: { memo: Memo }) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [pinned, setPinnedState] = useState(memo.pinned);
  const [pinBusy, setPinBusy] = useState(false);

  // 먼저 화면에 반영하고, 저장에 실패하면 되돌린다.
  const togglePin = async () => {
    if (pinBusy) return;
    const next = !pinned;
    setPinBusy(true);
    setError("");
    setPinnedState(next);
    try {
      await setPinned(memo.id, next);
    } catch {
      setPinnedState(!next);
      setError("고정 상태를 바꾸지 못했어요. 네트워크를 확인하고 다시 시도해 주세요.");
    }
    setPinBusy(false);
  };

  const remove = async () => {
    if (deleting || !window.confirm("이 메모를 삭제할까요? 되돌릴 수 없어요.")) return;
    setDeleting(true);
    setError("");
    try {
      await deleteMemo(memo.id);
    } catch {
      setDeleting(false);
      setError("메모를 삭제하지 못했어요. 네트워크를 확인하고 다시 시도해 주세요.");
      return;
    }
    router.push("/");
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[390px] flex-col gap-4 px-4 pt-12">
      <nav className="flex items-center justify-between">
        <Link href="/" aria-label="뒤로가기" className={ICON_BTN}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/chevron-left.svg" alt="" width={24} height={24} className={DARK_INVERT} />
        </Link>
        <div className="relative flex">
          <button
            type="button"
            aria-label={pinned ? "고정 해제" : "고정"}
            aria-pressed={pinned}
            onClick={togglePin}
            className={`${ICON_BTN} ${pinned ? "bg-label-blue-soft" : ""}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/pin-24.svg" alt="" width={24} height={24} className={pinned ? "" : "opacity-40"} />
          </button>
          <button type="button" aria-label="공유" className={ICON_BTN}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/share.svg" alt="" width={24} height={24} className={DARK_INVERT} />
          </button>
          <button
            type="button"
            aria-label="더보기"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            className={ICON_BTN}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/more.svg" alt="" width={24} height={24} className={DARK_INVERT} />
          </button>
          {menuOpen && (
            <div className="absolute top-11 right-0 z-20 min-w-32 rounded-md bg-surface-card p-1 shadow-lg">
              <button
                type="button"
                onClick={remove}
                disabled={deleting}
                className="text-label-md h-10 w-full rounded-sm px-3 text-left text-label-pink disabled:opacity-40"
              >
                {deleting ? "삭제하는 중…" : "삭제하기"}
              </button>
            </div>
          )}
        </div>
      </nav>

      <article className="flex flex-col gap-3 rounded-xl bg-surface-card px-5 py-6">
        <div className="flex items-center gap-2">
          <span
            className={`text-caption-sm flex h-[26px] items-center rounded-full px-2 ${CATEGORY_BADGE[memo.color]}`}
          >
            {memo.category}
          </span>
          <span className="text-caption-sm text-text-muted">{formatDateTime(memo.createdAt)}</span>
        </div>
        <h1 className="text-heading-lg text-text-primary">{memo.title}</h1>
        <hr className="h-px border-0 bg-border-default" />
        <div className="flex flex-col gap-3">{memo.blocks.map(renderBlock)}</div>
        <p className="text-caption-sm text-text-muted">{formatFooter(memo.charCount, memo.updatedAt)}</p>
      </article>

      <div className="pointer-events-none sticky bottom-0 z-10 mt-auto pt-4 pb-[34px]">
        {error && (
          <p role="alert" className="text-caption-sm pointer-events-auto mb-2 text-center text-label-pink">
            {error}
          </p>
        )}
        <Link
          href={`/memo/${memo.id}/edit`}
          className="text-button-md pointer-events-auto flex h-14 w-full items-center justify-center rounded-md bg-primary px-6 text-text-on-primary"
        >
          수정하기
        </Link>
      </div>
    </main>
  );
}

"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import MemoItem from "@/components/MemoItem";
import { useMemos } from "@/lib/memo-db";
import { CATEGORIES, type Block, type Category, type Memo } from "@/lib/memos";

type Filter = "전체" | Category;
const FILTERS: Filter[] = ["전체", ...CATEGORIES];
const PAGE = 20;

const blockText = (b: Block) =>
  b.type === "p" ? b.spans.map((s) => s.text).join("") : b.type === "list" ? b.items.join(" ") : b.type === "drawing" ? "" : b.text;

/** 제목·요약·본문에서 찾는다. */
const matches = (m: Memo, q: string) =>
  `${m.title} ${m.summary} ${m.blocks.map(blockText).join(" ")}`.toLowerCase().includes(q);

/** 오늘 / 어제 / 이번 주(최근 7일) / 그 이전은 월별로 묶는 머리글. */
function groupLabel(ts: number) {
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const d = new Date(ts);
  const diff = Math.round((day(new Date()) - day(d)) / 86400000);
  if (diff <= 0) return "오늘";
  if (diff === 1) return "어제";
  if (diff < 7) return "이번 주";
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return sameYear ? `${d.getMonth() + 1}월` : `${d.getFullYear()}년 ${d.getMonth() + 1}월`;
}

/** 이미 정렬된 목록을 이어지는 같은 머리글끼리 묶는다. */
function group(memos: Memo[]) {
  const out: { label: string; items: Memo[] }[] = [];
  for (const m of memos) {
    const label = groupLabel(m.createdAt);
    const last = out[out.length - 1];
    if (last && last.label === label) last.items.push(m);
    else out.push({ label, items: [m] });
  }
  return out;
}

export default function AllMemosScreen() {
  const { data: memos, loading, error, reload } = useMemos();
  const [filter, setFilter] = useState<Filter>("전체");
  const [query, setQuery] = useState("");
  const [oldestFirst, setOldestFirst] = useState(false);
  const [shown, setShown] = useState(PAGE);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = memos.filter((m) => (filter === "전체" || m.category === filter) && (!q || matches(m, q)));
    return oldestFirst ? [...list].reverse() : list; // memos는 최신순
  }, [memos, filter, query, oldestFirst]);

  const visible = filtered.slice(0, shown);
  const remain = filtered.length - visible.length;
  const groups = group(visible);
  const reset = () => setShown(PAGE);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[390px] flex-col gap-4 px-4 pt-12 pb-[34px]">
      <nav className="flex items-center">
        <Link href="/" aria-label="뒤로가기" className="flex size-10 shrink-0 items-center justify-center rounded-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/chevron-left.svg" alt="" width={24} height={24} className="dark:invert" />
        </Link>
        <h1 className="flex min-w-0 flex-1 items-baseline gap-2 px-1">
          <span className="text-title-lg text-text-primary">전체 메모</span>
          <span className="text-caption-md text-text-muted">{filtered.length}</span>
        </h1>
        <button
          type="button"
          onClick={() => {
            setOldestFirst((v) => !v);
            reset();
          }}
          aria-label={`정렬: ${oldestFirst ? "오래된순" : "최신순"}`}
          className="text-caption-md flex items-center gap-1 text-text-muted"
        >
          {oldestFirst ? "오래된순" : "최신순"}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/chevron-down.svg" alt="" width={16} height={16} />
        </button>
      </nav>

      <label className="flex h-12 items-center gap-2 rounded-md bg-surface-card px-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/search.svg" alt="" width={20} height={20} />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            reset();
          }}
          placeholder="제목이나 내용으로 찾기"
          aria-label="메모 검색"
          className="text-body-md min-w-0 flex-1 bg-transparent text-text-primary outline-none placeholder:text-text-muted"
        />
      </label>

      <div role="tablist" aria-label="메모 분류" className="flex gap-2 px-1">
        {FILTERS.map((f) => {
          const active = f === filter;
          return (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setFilter(f);
                reset();
              }}
              className={`text-label-md h-9 shrink-0 rounded-full px-4 ${
                active ? "bg-primary text-text-on-primary" : "bg-surface-card text-text-secondary"
              }`}
            >
              {f}
            </button>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="text-body-sm rounded-xl bg-surface-card p-5 text-text-secondary">
          메모를 불러오지 못했어요.{" "}
          <button type="button" onClick={reload} className="text-label-md text-primary">
            다시 시도
          </button>
        </p>
      )}
      {!loading && !error && filtered.length === 0 && (
        <p className="text-body-sm rounded-xl bg-surface-card p-5 text-center text-text-muted">
          {query.trim() ? "찾는 메모가 없어요" : "아직 메모가 없어요. 첫 메모를 남겨 보세요."}
        </p>
      )}

      <div className="flex flex-col gap-5">
        {groups.map((g) => (
          <section key={g.label} className="flex flex-col gap-2">
            <h2 className="text-caption-md sticky top-0 z-10 bg-surface-page px-2 py-1 text-text-muted">{g.label}</h2>
            <ul className="flex flex-col rounded-xl bg-surface-card py-2">
              {g.items.map((m) => (
                <MemoItem key={m.id} memo={m} className="px-5 py-3" />
              ))}
            </ul>
          </section>
        ))}
      </div>

      {remain > 0 && (
        <button
          type="button"
          onClick={() => setShown((n) => n + PAGE)}
          className="text-label-md flex h-[52px] items-center justify-center rounded-md bg-surface-card px-6 text-primary"
        >
          메모 {Math.min(PAGE, remain)}개 더 보기
        </button>
      )}
    </main>
  );
}

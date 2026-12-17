"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import MemoItem from "@/components/MemoItem";
import { useMemos } from "@/lib/memo-db";
import { migrateLocalMemos } from "@/lib/migrate-local";
import { CATEGORIES, todayLabel, type Category } from "@/lib/memos";

type Filter = "전체" | Category;
const FILTERS: Filter[] = ["전체", ...CATEGORIES];

export default function HomeScreen() {
  const [filter, setFilter] = useState<Filter>("전체");
  const { data: memos, loading, error, reload } = useMemos();
  // 오늘 날짜는 서버 렌더에 굳지 않도록 브라우저에서만 계산한다.
  const today = useSyncExternalStore(() => () => {}, todayLabel, () => "");
  const match = (c: Category) => filter === "전체" || filter === c;
  const pinned = memos.filter((m) => m.pinned && match(m.category));
  const recent = memos.filter((m) => !m.pinned && match(m.category)).slice(0, 5);

  // 예전에 이 브라우저에 저장한 메모가 있으면 한 번만 Supabase로 옮기고 목록을 다시 불러온다.
  useEffect(() => {
    migrateLocalMemos()
      .then((n) => n > 0 && reload())
      .catch(() => {}); // 실패하면 로컬 데이터가 남아 다음 접속 때 다시 시도한다.
  }, [reload]);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[390px] flex-col pt-16">
      <header className="px-6">
        <p className="text-caption-md min-h-[22px] text-text-muted">{today}</p>
        <h1 className="text-heading-xl mt-2 text-text-primary">
          오늘까지 메모를
          <br />
          <span className="text-primary">{memos.length}개</span> 남겼어요
        </h1>
      </header>

      <div
        role="tablist"
        aria-label="메모 분류"
        className="mt-4 flex gap-2 px-5"
      >
        {FILTERS.map((f) => {
          const active = f === filter;
          return (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(f)}
              className={`text-label-md h-9 rounded-full px-4 ${
                active
                  ? "bg-primary text-text-on-primary"
                  : "bg-surface-card text-text-secondary"
              }`}
            >
              {f}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-col gap-4 px-4">
        {error && (
          <p role="alert" className="text-body-sm rounded-xl bg-surface-card p-5 text-text-secondary">
            메모를 불러오지 못했어요.{" "}
            <button type="button" onClick={reload} className="text-label-md text-primary">
              다시 시도
            </button>
          </p>
        )}
        {!loading && !error && pinned.length === 0 && recent.length === 0 && (
          <p className="text-body-sm rounded-xl bg-surface-card p-5 text-center text-text-muted">
            아직 메모가 없어요. 첫 메모를 남겨 보세요.
          </p>
        )}
        {pinned.length > 0 && (
          <section className="rounded-xl bg-surface-card p-5">
            <h2 className="text-label-md flex items-center gap-1 text-text-primary">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icons/pin.svg" alt="" width={16} height={16} />
              고정한 메모
            </h2>
            <ul className="mt-4 flex flex-col gap-6">
              {pinned.map((m) => (
                <MemoItem key={m.id} memo={m} />
              ))}
            </ul>
          </section>
        )}

        {recent.length > 0 && (
          <section className="rounded-xl bg-surface-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-label-md text-text-primary">최근 메모</h2>
              <button
                type="button"
                className="text-caption-md flex items-center gap-1 text-text-muted"
              >
                전체 보기
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/icons/chevron-right.svg" alt="" width={16} height={16} />
              </button>
            </div>
            <ul className="mt-4 flex flex-col gap-6">
              {recent.map((m) => (
                <MemoItem key={m.id} memo={m} />
              ))}
            </ul>
          </section>
        )}
      </div>

      <div className="pointer-events-none sticky bottom-0 z-10 mt-auto px-4 pt-7 pb-[34px]">
        <Link
          href="/write"
          className="text-button-md pointer-events-auto flex h-14 w-full items-center justify-center gap-2 rounded-md bg-primary text-text-on-primary"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/plus.svg" alt="" width={20} height={20} />
          새 메모 쓰기
        </Link>
      </div>
    </main>
  );
}

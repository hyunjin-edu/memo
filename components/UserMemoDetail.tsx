"use client";

import Link from "next/link";
import MemoDetailView from "@/components/MemoDetailView";
import { useMemoById } from "@/lib/memo-db";

/** Supabase에 저장된 메모의 상세 화면. */
export default function UserMemoDetail({ id }: { id: string }) {
  const { data: memo, loading, error, reload } = useMemoById(id);

  if (memo) return <MemoDetailView memo={memo} />;
  if (loading) return <main className="min-h-screen" />;
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[390px] flex-col items-center justify-center gap-4 px-4">
      <p className="text-title-md text-text-primary">
        {error ? "메모를 불러오지 못했어요" : "메모를 찾을 수 없어요"}
      </p>
      {error && (
        <button type="button" onClick={reload} className="text-label-md text-primary">
          다시 시도
        </button>
      )}
      <Link href="/" className="text-label-md text-primary">
        홈으로 가기
      </Link>
    </main>
  );
}

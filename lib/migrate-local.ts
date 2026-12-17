import { fetchMemo, upsertMemos } from "@/lib/memo-db";
import type { Memo } from "@/lib/memos";

// 예전에 이 브라우저(localStorage)에 저장하던 메모를 Supabase로 한 번만 옮긴다.
const LEGACY_KEY = "memo-app:memos";

/** 예전 저장 형식. 직접 쓴 메모만 createdAt이 있고, 수정한 기본 메모에는 없다. */
type LegacyMemo = Omit<Memo, "pinned" | "charCount" | "createdAt" | "updatedAt"> & {
  footer?: string;
  createdAt?: number;
};

function readLegacy(): LegacyMemo[] {
  try {
    const raw = window.localStorage.getItem(LEGACY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function toMemo(l: LegacyMemo): Promise<Memo> {
  const charCount = Number(l.footer?.match(/^(\d+)자/)?.[1] ?? 0);
  // 수정한 기본 메모는 DB에 이미 있으니 날짜·고정 여부는 그쪽 것을 따른다.
  const existing = l.createdAt ? null : await fetchMemo(l.id);
  const now = Date.now();
  return {
    id: l.id,
    title: l.title,
    summary: l.summary,
    category: l.category,
    color: l.color,
    pinned: existing?.pinned ?? false,
    blocks: l.blocks,
    charCount,
    createdAt: l.createdAt ?? existing?.createdAt ?? now,
    updatedAt: now,
  };
}

/** 옮길 게 있으면 올리고, 성공했을 때만 예전 데이터를 지운다. 옮긴 개수를 돌려준다. */
export async function migrateLocalMemos(): Promise<number> {
  const legacy = readLegacy();
  if (legacy.length === 0) return 0;
  const memos = await Promise.all(legacy.map(toMemo));
  await upsertMemos(memos);
  window.localStorage.removeItem(LEGACY_KEY);
  return memos.length;
}

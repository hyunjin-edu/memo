import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Block, Category, Memo, MemoColor } from "@/lib/memos";

type Row = {
  id: string;
  title: string;
  summary: string;
  category: Category;
  color: MemoColor;
  pinned: boolean;
  blocks: Block[];
  char_count: number;
  created_at: string;
  updated_at: string;
};

const fromRow = (r: Row): Memo => ({
  id: r.id,
  title: r.title,
  summary: r.summary,
  category: r.category,
  color: r.color,
  pinned: r.pinned,
  blocks: r.blocks,
  charCount: r.char_count,
  createdAt: new Date(r.created_at).getTime(),
  updatedAt: new Date(r.updated_at).getTime(),
});

/** updated_at은 DB 트리거가 채우므로 보내지 않는다. */
const toRow = (m: Memo) => ({
  id: m.id,
  title: m.title,
  summary: m.summary,
  category: m.category,
  color: m.color,
  pinned: m.pinned,
  blocks: m.blocks,
  char_count: m.charCount,
  created_at: new Date(m.createdAt).toISOString(),
});

/** 모든 메모(최신순). */
export async function fetchMemos(): Promise<Memo[]> {
  const { data, error } = await supabase
    .from("memos")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data as Row[]).map(fromRow);
}

/** 메모 한 개. 없으면 null. */
export async function fetchMemo(id: string): Promise<Memo | null> {
  const { data, error } = await supabase.from("memos").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? fromRow(data as Row) : null;
}

/** 새 메모는 추가, 같은 id는 수정. 실패하면 던진다. */
export async function upsertMemos(memos: Memo[]): Promise<void> {
  if (memos.length === 0) return;
  const { error } = await supabase.from("memos").upsert(memos.map(toRow), { onConflict: "id" });
  if (error) throw error;
}

/** 메모 한 개를 지운다. 실패하면 던진다. */
export async function deleteMemo(id: string): Promise<void> {
  const { error } = await supabase.from("memos").delete().eq("id", id);
  if (error) throw error;
}

/** 고정/해제만 바꾼다. 실패하면 던진다. */
export async function setPinned(id: string, pinned: boolean): Promise<void> {
  const { error } = await supabase.from("memos").update({ pinned }).eq("id", id);
  if (error) throw error;
}

export const upsertMemo = (memo: Memo) => upsertMemos([memo]);

type Loaded<T> = { data: T; loading: boolean; error: boolean; reload: () => void };

function useLoader<T>(load: () => Promise<T>, initial: T): Loaded<T> {
  const [state, setState] = useState({ data: initial, loading: true, error: false });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    load()
      .then((data) => alive && setState({ data, loading: false, error: false }))
      .catch(() => alive && setState((s) => ({ ...s, loading: false, error: true })));
    return () => {
      alive = false;
    };
  }, [load, tick]);

  const reload = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: false }));
    setTick((t) => t + 1);
  }, []);
  return { ...state, reload };
}

const EMPTY: Memo[] = [];

export const useMemos = (): Loaded<Memo[]> => useLoader(fetchMemos, EMPTY);

export function useMemoById(id: string): Loaded<Memo | null> {
  const load = useCallback(() => fetchMemo(id), [id]);
  return useLoader<Memo | null>(load, null);
}

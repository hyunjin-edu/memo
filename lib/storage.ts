import type { Category, MemoColor, Stroke } from "@/lib/memos";

// 메모 본문은 Supabase에 저장한다. 여기는 "쓰던 글(임시저장)"만 이 브라우저에 둔다.
const DRAFT_KEY = "memo-app:draft";

export type Draft = { title: string; category: Category; color: MemoColor; html: string; strokes?: Stroke[] };

export function loadDraft(): Draft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

export function saveDraft(draft: Draft): boolean {
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function clearDraft() {
  try {
    window.localStorage.removeItem(DRAFT_KEY);
  } catch {}
}

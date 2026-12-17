export type Category = "업무" | "개인" | "아이디어";
export type MemoColor = "blue" | "green" | "pink" | "orange";

export type Span = { text: string; bold?: boolean };
/** 손글씨 한 획. d는 SVG path, color는 "ink"(글자색을 따라감) 또는 #hex. */
export type Stroke = { d: string; color: string; size: number };
export const DRAWING_W = 342;
export const DRAWING_H = 260;
export const PEN_COLORS = ["ink", "#3182f6", "#e5397a", "#f76808", "#12a150"];

export type Block =
  | { type: "drawing"; strokes: Stroke[] }
  | { type: "h2" | "h3"; text: string }
  | { type: "p"; spans: Span[] }
  | { type: "list"; items: string[] };

export type Memo = {
  id: string;
  title: string;
  summary: string;
  category: Category;
  color: MemoColor;
  pinned: boolean;
  blocks: Block[];
  /** 제목+본문 글자 수. 상세 화면 푸터에 쓴다. */
  charCount: number;
  /** 밀리초. 홈 날짜 표시와 상세 화면 날짜에 쓴다. */
  createdAt: number;
  updatedAt: number;
};

export const CATEGORIES: Category[] = ["업무", "개인", "아이디어"];

export const CATEGORY_BADGE: Record<MemoColor, string> = {
  blue: "bg-label-blue-soft text-label-blue",
  green: "bg-label-green-soft text-label-green",
  pink: "bg-label-pink-soft text-label-pink",
  orange: "bg-label-orange-soft text-label-orange",
};

export const MEMO_COLORS: MemoColor[] = ["blue", "green", "orange", "pink"];

function timeLabel(d: Date) {
  const h = d.getHours();
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${h < 12 ? "오전" : "오후"} ${h % 12 || 12}:${mm}`;
}

export function formatDateTime(ts: number) {
  const d = new Date(ts);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${timeLabel(d)}`;
}

/** 오늘/어제/"10월 29일" 형태의 날짜 글자. */
export function relativeDay(ts: number) {
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const d = new Date(ts);
  const diff = Math.round((day(new Date()) - day(d)) / 86400000);
  if (diff <= 0) return "오늘";
  if (diff === 1) return "어제";
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

export function formatFooter(chars: number, ts: number) {
  return `${chars}자 · ${relativeDay(ts)} ${timeLabel(new Date(ts))} 수정`;
}

/** 홈 목록 오른쪽의 날짜 글자. */
export function dateLabel(m: Memo) {
  return relativeDay(m.createdAt);
}

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** 홈 상단의 오늘 날짜 글자. 예: "10월 30일 금요일" */
export function todayLabel() {
  const d = new Date();
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEKDAYS[d.getDay()]}요일`;
}

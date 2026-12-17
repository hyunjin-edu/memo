"use client";

import { useRef, useState } from "react";
import { DRAWING_H, DRAWING_W, PEN_COLORS, type Stroke } from "@/lib/memos";

const PEN_NAME: Record<string, string> = {
  ink: "검정",
  "#3182f6": "파랑",
  "#e5397a": "분홍",
  "#f76808": "주황",
  "#12a150": "초록",
};
const SIZES = [2, 4, 8];

const r1 = (n: number) => Math.round(n * 10) / 10;

function toPath(pts: [number, number][]) {
  if (pts.length === 1) return `M${pts[0][0]} ${pts[0][1]}h0.1`;
  return pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("");
}

const strokeColor = (c: string) => (c === "ink" ? "var(--text-primary)" : c);

/** 저장된 손글씨를 보여 준다(상세 화면용). */
export function DrawingView({ strokes }: { strokes: Stroke[] }) {
  return (
    <svg
      viewBox={`0 0 ${DRAWING_W} ${DRAWING_H}`}
      role="img"
      aria-label="손글씨"
      className="w-full rounded-sm border border-border-default"
    >
      {strokes.map((s, i) => (
        <path key={i} d={s.d} fill="none" stroke={strokeColor(s.color)} strokeWidth={s.size} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
}

/** 손가락·펜·마우스로 그리는 판. 획 목록은 부모가 들고 있다. */
export default function DrawingPad({
  strokes,
  onChange,
}: {
  strokes: Stroke[];
  onChange: (next: Stroke[]) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const pts = useRef<[number, number][]>([]);
  const [live, setLive] = useState("");
  const [color, setColor] = useState("ink");
  const [size, setSize] = useState(4);

  const point = (e: React.PointerEvent): [number, number] => {
    const b = svgRef.current!.getBoundingClientRect();
    const x = ((e.clientX - b.left) / b.width) * DRAWING_W;
    const y = ((e.clientY - b.top) / b.height) * DRAWING_H;
    return [r1(Math.min(DRAWING_W, Math.max(0, x))), r1(Math.min(DRAWING_H, Math.max(0, y)))];
  };

  const down = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pts.current = [point(e)];
    setLive(toPath(pts.current));
  };
  const move = (e: React.PointerEvent) => {
    if (!pts.current.length) return;
    pts.current.push(point(e));
    setLive(toPath(pts.current));
  };
  const up = () => {
    if (!pts.current.length) return;
    onChange([...strokes, { d: toPath(pts.current), color, size }]);
    pts.current = [];
    setLive("");
  };

  const btn = (active: boolean) =>
    `text-label-md flex h-9 items-center whitespace-nowrap justify-center rounded-sm px-3 ${
      active ? "bg-label-blue-soft text-primary" : "text-text-secondary"
    } disabled:opacity-40`;

  return (
    <div className="flex flex-col">
      <div className="flex min-h-[52px] flex-wrap items-center gap-x-1 gap-y-1 px-3 py-2" role="toolbar" aria-label="펜">
        {PEN_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={c === color}
            aria-label={PEN_NAME[c]}
            onClick={() => setColor(c)}
            className={`flex size-8 items-center justify-center rounded-full border-2 ${c === color ? "border-primary" : "border-transparent"}`}
          >
            <span className="size-[18px] rounded-full" style={{ background: strokeColor(c) }} />
          </button>
        ))}
        <span className="mx-1 h-5 w-px bg-border-default" />
        {SIZES.map((s) => (
          <button key={s} type="button" aria-label={`굵기 ${s}`} aria-pressed={s === size} onClick={() => setSize(s)} className={`flex size-9 items-center justify-center rounded-sm ${s === size ? "bg-label-blue-soft" : ""}`}>
            <span className="rounded-full bg-text-secondary" style={{ width: s + 4, height: s + 4 }} />
          </button>
        ))}
        <span className="min-w-0 flex-1" />
        <button type="button" disabled={!strokes.length} onClick={() => onChange(strokes.slice(0, -1))} className={btn(false)}>
          되돌리기
        </button>
        <button type="button" disabled={!strokes.length} onClick={() => window.confirm("손글씨를 모두 지울까요?") && onChange([])} className={btn(false)}>
          지우기
        </button>
      </div>
      <hr className="h-px border-0 bg-border-default" />
      <svg
        ref={svgRef}
        viewBox={`0 0 ${DRAWING_W} ${DRAWING_H}`}
        role="img"
        aria-label="손글씨 그리기 영역"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        className="w-full cursor-crosshair touch-none select-none"
      >
        {strokes.map((s, i) => (
          <path key={i} d={s.d} fill="none" stroke={strokeColor(s.color)} strokeWidth={s.size} strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {live && <path d={live} fill="none" stroke={strokeColor(color)} strokeWidth={size} strokeLinecap="round" strokeLinejoin="round" />}
      </svg>
    </div>
  );
}

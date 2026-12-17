"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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

/** 점들을 부드러운 곡선(SVG path)으로 바꾼다. 저장 형식이자 canvas에 그릴 때도 Path2D로 쓴다. */
function toPath(pts: [number, number][]) {
  const n = pts.length;
  if (n === 1) return `M${pts[0][0]} ${pts[0][1]}h0.1`;
  if (n === 2) return `M${pts[0][0]} ${pts[0][1]}L${pts[1][0]} ${pts[1][1]}`;
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < n - 1; i++) {
    const [x, y] = pts[i];
    const mx = r1((x + pts[i + 1][0]) / 2);
    const my = r1((y + pts[i + 1][1]) / 2);
    d += `Q${x} ${y} ${mx} ${my}`;
  }
  return d + `L${pts[n - 1][0]} ${pts[n - 1][1]}`;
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

/** 손가락·펜·마우스로 그리는 canvas 판. 획 목록은 부모가 들고 있다. */
export default function DrawingPad({
  strokes,
  onChange,
}: {
  strokes: Stroke[];
  onChange: (next: Stroke[]) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pts = useRef<[number, number][]>([]);
  const [color, setColor] = useState("ink");
  const [size, setSize] = useState(4);
  const strokesRef = useRef(strokes);
  const penRef = useRef({ color, size });

  const paint = useCallback(() => {
    const cv = canvasRef.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const ink = getComputedStyle(cv).getPropertyValue("--text-primary").trim() || "#191f28";
    const k = (cv.width / DRAWING_W);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, DRAWING_W, DRAWING_H);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const draw = (d: string, c: string, w: number) => {
      ctx.strokeStyle = c === "ink" ? ink : c;
      ctx.lineWidth = w;
      ctx.stroke(new Path2D(d));
    };
    strokesRef.current.forEach((st) => draw(st.d, st.color, st.size));
    if (pts.current.length) draw(toPath(pts.current), penRef.current.color, penRef.current.size);
  }, []);

  // 화면 크기·해상도에 맞춰 canvas 픽셀 수를 맞추고 다시 그린다.
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const fit = () => {
      const w = Math.round(cv.clientWidth * (window.devicePixelRatio || 1));
      if (w > 0 && cv.width !== w) {
        cv.width = w;
        cv.height = Math.round((w * DRAWING_H) / DRAWING_W);
      }
      paint();
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(cv);
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", paint);
    return () => {
      ro.disconnect();
      mq.removeEventListener("change", paint);
    };
  }, [paint]);

  useEffect(() => {
    strokesRef.current = strokes;
    penRef.current = { color, size };
    paint();
  }, [paint, strokes, color, size]);

  const point = (e: { clientX: number; clientY: number }): [number, number] => {
    const b = canvasRef.current!.getBoundingClientRect();
    const x = ((e.clientX - b.left) / b.width) * DRAWING_W;
    const y = ((e.clientY - b.top) / b.height) * DRAWING_H;
    return [r1(Math.min(DRAWING_W, Math.max(0, x))), r1(Math.min(DRAWING_H, Math.max(0, y)))];
  };

  const down = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    pts.current = [point(e)];
    paint();
  };
  const move = (e: React.PointerEvent) => {
    if (!pts.current.length) return;
    const evs = e.nativeEvent.getCoalescedEvents?.() ?? [];
    (evs.length ? evs : [e.nativeEvent]).forEach((ev) => pts.current.push(point(ev)));
    paint();
  };
  const up = () => {
    if (!pts.current.length) return;
    onChange([...strokes, { d: toPath(pts.current), color, size }]);
    pts.current = [];
  };

  const btn = (active: boolean) =>
    `text-label-md flex h-9 items-center justify-center whitespace-nowrap rounded-sm px-3 ${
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
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="손글씨 그리기 영역"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onContextMenu={(e) => e.preventDefault()}
        style={{ aspectRatio: `${DRAWING_W} / ${DRAWING_H}` }}
        className="w-full cursor-crosshair touch-none select-none"
      />
    </div>
  );
}

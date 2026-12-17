import Link from "next/link";
import { dateLabel, type Memo, type MemoColor } from "@/lib/memos";

const ICON_STYLE: Record<MemoColor, { bg: string; src: string }> = {
  blue: { bg: "bg-label-blue-soft", src: "/icons/doc-blue.svg" },
  green: { bg: "bg-label-green-soft", src: "/icons/doc-green.svg" },
  pink: { bg: "bg-label-pink-soft", src: "/icons/doc-pink.svg" },
  orange: { bg: "bg-label-orange-soft", src: "/icons/doc-orange.svg" },
};

export default function MemoItem({ memo, className }: { memo: Memo; className?: string }) {
  const icon = ICON_STYLE[memo.color];
  return (
    <li className={className}>
      <Link
        href={`/memo/${memo.id}`}
        className="flex w-full items-center gap-4 text-left"
      >
        <span
          className={`flex size-11 shrink-0 items-center justify-center rounded-sm ${icon.bg}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={icon.src} alt="" width={22} height={22} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="text-title-md block truncate text-text-primary">
            {memo.title}
          </span>
          <span className="text-body-sm mt-1 block truncate text-text-secondary">
            {memo.summary}
          </span>
        </span>
        <span className="text-caption-sm shrink-0 text-text-muted">
          {dateLabel(memo)}
        </span>
      </Link>
    </li>
  );
}

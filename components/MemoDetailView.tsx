import Link from "next/link";
import { CATEGORY_BADGE, formatDateTime, formatFooter, type Block, type Memo } from "@/lib/memos";

const ICON_BTN = "flex size-10 items-center justify-center rounded-sm";
const DARK_INVERT = "dark:invert";

function renderBlock(block: Block, i: number) {
  switch (block.type) {
    case "h2":
      return (
        <h2 key={i} className="text-title-lg text-text-primary">
          {block.text}
        </h2>
      );
    case "h3":
      return (
        <h3 key={i} className="text-title-md text-text-primary">
          {block.text}
        </h3>
      );
    case "p":
      return (
        <p key={i} className="text-body-md text-text-secondary">
          {block.spans.map((s, j) =>
            s.bold ? (
              <strong key={j} className="font-bold text-text-primary">
                {s.text}
              </strong>
            ) : (
              <span key={j}>{s.text}</span>
            ),
          )}
        </p>
      );
    case "list":
      return (
        <ul key={i} className="flex flex-col gap-1">
          {block.items.map((t, j) => (
            <li key={j} className="text-body-md flex gap-2 text-text-secondary">
              <span aria-hidden>•</span>
              <span className="min-w-0 flex-1">{t}</span>
            </li>
          ))}
        </ul>
      );
  }
}

export default function MemoDetailView({ memo }: { memo: Memo }) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[390px] flex-col gap-4 px-4 pt-12">
      <nav className="flex items-center justify-between">
        <Link href="/" aria-label="뒤로가기" className={ICON_BTN}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/chevron-left.svg" alt="" width={24} height={24} className={DARK_INVERT} />
        </Link>
        <div className="flex">
          <button type="button" aria-label="고정" className={ICON_BTN}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/pin-24.svg" alt="" width={24} height={24} />
          </button>
          <button type="button" aria-label="공유" className={ICON_BTN}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/share.svg" alt="" width={24} height={24} className={DARK_INVERT} />
          </button>
          <button type="button" aria-label="더보기" className={ICON_BTN}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/more.svg" alt="" width={24} height={24} className={DARK_INVERT} />
          </button>
        </div>
      </nav>

      <article className="flex flex-col gap-3 rounded-xl bg-surface-card px-5 py-6">
        <div className="flex items-center gap-2">
          <span
            className={`text-caption-sm flex h-[26px] items-center rounded-full px-2 ${CATEGORY_BADGE[memo.color]}`}
          >
            {memo.category}
          </span>
          <span className="text-caption-sm text-text-muted">{formatDateTime(memo.createdAt)}</span>
        </div>
        <h1 className="text-heading-lg text-text-primary">{memo.title}</h1>
        <hr className="h-px border-0 bg-border-default" />
        <div className="flex flex-col gap-3">{memo.blocks.map(renderBlock)}</div>
        <p className="text-caption-sm text-text-muted">{formatFooter(memo.charCount, memo.updatedAt)}</p>
      </article>

      <div className="pointer-events-none sticky bottom-0 z-10 mt-auto pt-4 pb-[34px]">
        <Link
          href={`/memo/${memo.id}/edit`}
          className="text-button-md pointer-events-auto flex h-14 w-full items-center justify-center rounded-md bg-primary px-6 text-text-on-primary"
        >
          수정하기
        </Link>
      </div>
    </main>
  );
}

import { Suspense } from "react";
import UserMemoDetail from "@/components/UserMemoDetail";

export default function MemoDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<main className="min-h-screen" />}>
      <MemoDetail params={params} />
    </Suspense>
  );
}

async function MemoDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <UserMemoDetail id={id} />;
}

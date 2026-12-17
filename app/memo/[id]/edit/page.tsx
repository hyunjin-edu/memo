import { Suspense } from "react";
import WriteScreen from "@/components/WriteScreen";

export default function EditMemoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<main className="min-h-screen" />}>
      <Edit params={params} />
    </Suspense>
  );
}

async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <WriteScreen memoId={id} />;
}

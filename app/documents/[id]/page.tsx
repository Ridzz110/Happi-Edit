import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DocumentEditor from "@/components/document-editor";

export const dynamic = "force-dynamic";

export default async function DocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: document } = await supabase
    .from("documents")
    .select("id,title,content,version")
    .eq("id", id)
    .maybeSingle();

  if (!document) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-10">
        <h1 className="text-lg font-semibold text-zinc-900">No access</h1>
        <p className="mt-2 text-sm text-zinc-500">
          This document does not exist, or you no longer have access to it.
        </p>
        <a
          href="/dashboard"
          className="mt-4 inline-block text-sm font-medium text-zinc-900 underline"
        >
          Back to dashboard
        </a>
      </main>
    );
  }

  return <DocumentEditor document={document} />;
}
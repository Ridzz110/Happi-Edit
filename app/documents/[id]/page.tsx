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
    .select("id,title,content,version,owner_id")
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

  const [{ data: shares }, { data: ownerProfile }] = await Promise.all([
    supabase
      .from("document_shares")
      .select("user_id, profiles(email)")
      .eq("document_id", id),
    supabase.from("profiles").select("email").eq("id", document.owner_id).maybeSingle(),
  ]);

  const shareList = (shares ?? [])
    .map(
      (row: {
        user_id: string;
        profiles: { email: string } | { email: string }[] | null;
      }) => {
        const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
        return { userId: row.user_id, email: profile?.email ?? "" };
      },
    )
    .filter((share) => share.email);

  return (
    <DocumentEditor
      document={{
        id: document.id,
        title: document.title,
        content: document.content,
        version: document.version,
      }}
      shares={shareList}
      isOwner={document.owner_id === user.id}
      ownerEmail={ownerProfile?.email ?? user.email ?? ""}
    />
  );
}
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DashboardView from "@/components/dashboard-view";

type DocItem = { id: string; title: string; updated_at: string };

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [ownedRes, sharedRes] = await Promise.all([
    supabase
      .from("documents")
      .select("id,title,updated_at")
      .eq("owner_id", user.id)
      .order("updated_at", { ascending: false }),
    supabase
      .from("document_shares")
      .select("document_id, documents(id,title,updated_at)")
      .eq("user_id", user.id),
  ]);

  if (ownedRes.error || sharedRes.error) {
    return (
      <DashboardView
        email={user.email ?? ""}
        owned={[]}
        shared={[]}
        initialError="Could not load your documents. Please refresh."
      />
    );
  }

  const shared = (sharedRes.data ?? []).flatMap(
    (row: { documents: DocItem | DocItem[] | null }) => {
      const doc = row.documents;
      const item = Array.isArray(doc) ? doc[0] : doc;
      return item ? [item] : [];
    }
  );

  return (
    <DashboardView
      email={user.email ?? ""}
      owned={ownedRes.data ?? []}
      shared={shared}
      initialError={null}
    />
  );
}
"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function createDocumentAction():
  Promise<{ id: string } | { error: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Not signed in. Please sign in again." };

  const insert = (ownerId?: string) =>
    supabase
      .from("documents")
      .insert(
        ownerId ? { title: "Untitled", owner_id: ownerId } : { title: "Untitled" }
      )
      .select("id")
      .single();

  const defaultInsert = await insert();
  if (!defaultInsert.error && defaultInsert.data) return { id: defaultInsert.data.id };

  const explicitInsert = await insert(user.id);
  if (!explicitInsert.error && explicitInsert.data) return { id: explicitInsert.data.id };

  const { data: diag, error: diagError } = await supabase.rpc("debug_document_insert");
  return {
    error: `Could not create a document. default: ${defaultInsert.error?.message ?? "no row"}; explicit: ${explicitInsert.error?.message ?? "no row"} [${process.env.NEXT_PUBLIC_SUPABASE_URL}] diagnostic: ${diag ?? diagError?.message ?? "unavailable"} session: ${user.id}`,
  };
}
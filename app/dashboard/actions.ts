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

  // Omit owner_id: the column default auth.uid() sets it, so the row owner is
  // always the session user and the insert policy cannot mismatch.
  const { data, error } = await supabase
    .from("documents")
    .insert({ title: "Untitled" })
    .select("id")
    .single();

  if (error) return { error: error.message };
  if (!data) return { error: "Insert returned no row." };

  return { id: data.id };
}
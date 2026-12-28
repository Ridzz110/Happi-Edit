"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function createDocumentAction(): Promise<{ id: string } | { error: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Not signed in. Please sign in again." };

  const { data, error } = await supabase
    .from("documents")
    .insert({ title: "Untitled" })
    .select("id")
    .single();

  if (error) return { error: error.message };
  if (!data) return { error: "Insert returned no row." };

  return { id: data.id };
}

function isTiptapDoc(value: unknown): value is { type: "doc"; content: unknown[] } {
  if (typeof value !== "object" || value === null) return false;
  const doc = value as { type?: unknown; content?: unknown };
  return doc.type === "doc" && Array.isArray(doc.content);
}

export async function createDocumentFromImportAction(input: {
  title: string;
  content: unknown;
}): Promise<{ id: string } | { error: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Not signed in. Please sign in again." };

  const title = input.title.trim().slice(0, 200) || "Untitled";
  if (!isTiptapDoc(input.content)) return { error: "Could not import that file." };

  const { data, error } = await supabase
    .from("documents")
    .insert({ title, content: input.content })
    .select("id")
    .single();

  if (error) return { error: error.message };
  if (!data) return { error: "Insert returned no row." };

  return { id: data.id };
}

export async function deleteDocumentAction(
  documentId: string,
): Promise<{ ok: true } | { error: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Not signed in. Please sign in again." };

  const { data, error } = await supabase
    .from("documents")
    .delete()
    .eq("id", documentId)
    .eq("owner_id", user.id)
    .select("id");

  if (error) return { error: "Could not delete the document." };
  if (!data || data.length === 0) {
    return { error: "You do not have permission to delete this document." };
  }

  revalidatePath("/dashboard");
  return { ok: true };
}
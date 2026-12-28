"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type SaveResult =
  | { ok: true; version: number }
  | { ok: false; message: string };

export async function saveDocument(input: {
  id: string;
  title: string;
  content: unknown;
  version: number;
}): Promise<SaveResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, message: "Not signed in. Please sign in again." };

  const { data, error } = await supabase
    .from("documents")
    .update({
      title: input.title,
      content: input.content,
      version: input.version + 1,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.id)
    .eq("version", input.version)
    .select("version");

  if (error) return { ok: false, message: `Save failed: ${error.message}` };

  if (!data || data.length === 0) {
    return {
      ok: false,
      message:
        "This document was changed or you lost access. Reload to load the latest version.",
    };
  }

  return { ok: true, version: data[0].version };
}

export type ShareActionResult =
  | { ok: true; userId: string }
  | { ok: false; message: string };

export type RemoveActionResult = { ok: true } | { ok: false; message: string };

export async function shareDocumentAction(input: {
  docId: string;
  email: string;
}): Promise<ShareActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, message: "Not signed in. Please sign in again." };

  const email = input.email.trim();
  if (!email) return { ok: false, message: "Enter an email address." };

  if (email.toLowerCase() === user.email?.toLowerCase()) {
    return { ok: false, message: "You already own this document." };
  }

  const { data: userId, error } = await supabase.rpc("share_document", {
    p_document_id: input.docId,
    p_email: email,
  });

  if (error) {
    if (error.message.includes("No account found")) {
      return { ok: false, message: "No account found for that email." };
    }
    if (error.message.includes("do not own")) {
      return { ok: false, message: "You can only share documents you own." };
    }
    if (error.message.includes("Not authenticated")) {
      return { ok: false, message: "Not signed in. Please sign in again." };
    }
    return { ok: false, message: `Could not share: ${error.message}` };
  }

  return { ok: true, userId: userId as string };
}

export async function removeShareAction(input: {
  docId: string;
  userId: string;
}): Promise<RemoveActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, message: "Not signed in. Please sign in again." };

  const { data, error } = await supabase
    .from("document_shares")
    .delete()
    .eq("document_id", input.docId)
    .eq("user_id", input.userId)
    .select("user_id");

  if (error) {
    return { ok: false, message: `Could not remove access: ${error.message}` };
  }

  if (!data || data.length === 0) {
    return {
      ok: false,
      message: "You can only remove access from documents you own.",
    };
  }

  return { ok: true };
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
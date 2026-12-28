"use server";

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
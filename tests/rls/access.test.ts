import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function loadEnv() {
  const path = resolve(process.cwd(), ".env.test.local");
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim().replace(/^"(.*)"$/, "$1");
    if (key && !(key in process.env)) process.env[key] = value;
  }
}

loadEnv();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const accounts = {
  A: { email: process.env.TEST_A_EMAIL, password: process.env.TEST_A_PASSWORD },
  B: { email: process.env.TEST_B_EMAIL, password: process.env.TEST_B_PASSWORD },
  C: { email: process.env.TEST_C_EMAIL, password: process.env.TEST_C_PASSWORD },
};
const ready = Boolean(
  url &&
    key &&
    Object.values(accounts).every((account) => account.email && account.password),
);

function newClient() {
  return createClient(url!, key!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function signIn(email: string, password: string) {
  const client = newClient();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`Sign-in failed for ${email}: ${error.message}`);
  return client;
}

describe.skipIf(!ready)("document access control (RLS)", () => {
  let owner: SupabaseClient;
  let editor: SupabaseClient;
  let stranger: SupabaseClient;
  let docId: string;
  let bUserId: string;
  let bVersion = 0;

  beforeAll(async () => {
    owner = await signIn(accounts.A.email!, accounts.A.password!);
    editor = await signIn(accounts.B.email!, accounts.B.password!);
    stranger = await signIn(accounts.C.email!, accounts.C.password!);

    const { data, error } = await owner
      .from("documents")
      .insert({ title: "RLS access test" })
      .select("id")
      .single();
    if (error) throw error;
    docId = data.id;
  });

  afterAll(async () => {
    if (owner && docId) {
      await owner.from("documents").delete().eq("id", docId);
    }
  });

  it("owner creates a document and gets the row back (insert ... returning)", async () => {
    const { data, error } = await owner
      .from("documents")
      .select("id, title")
      .eq("id", docId)
      .single();
    expect(error).toBeNull();
    expect(data?.title).toBe("RLS access test");
  });

  it("B cannot read A's document before sharing", async () => {
    const { data, error } = await editor.from("documents").select("id").eq("id", docId);
    expect(error).toBeNull();
    expect(data ?? []).toHaveLength(0);
  });

  it("A shares the document with B", async () => {
    const { data, error } = await owner.rpc("share_document", {
      p_document_id: docId,
      p_email: accounts.B.email!,
    });
    expect(error).toBeNull();
    expect(data).toBeTruthy();
    bUserId = data as string;
  });

  it("A cannot share with an unknown email", async () => {
    const { data, error } = await owner.rpc("share_document", {
      p_document_id: docId,
      p_email: "nobody@example.com",
    });
    expect(error).not.toBeNull();
    expect(error?.message).toContain("No account found");
    expect(data).toBeNull();
  });

  it("B can read and edit A's document after sharing", async () => {
    const { data: current, error: readError } = await editor
      .from("documents")
      .select("id, title, version")
      .eq("id", docId)
      .single();
    expect(readError).toBeNull();
    expect(current?.title).toBe("RLS access test");

    bVersion = (current!.version ?? 1) + 1;

    const { data: updated, error: updateError } = await editor
      .from("documents")
      .update({ title: "Edited by B", version: bVersion })
      .eq("id", docId)
      .eq("version", current!.version)
      .select("id, title");
    expect(updateError).toBeNull();
    expect(updated).toHaveLength(1);
    expect(updated?.[0].title).toBe("Edited by B");
  });

  it("B cannot save with a stale version", async () => {
    const { data: aCurrent, error: aReadError } = await owner
      .from("documents")
      .select("version")
      .eq("id", docId)
      .single();
    expect(aReadError).toBeNull();

    const { data: aUpdated, error: aUpdateError } = await owner
      .from("documents")
      .update({ title: "Edited by A", version: (aCurrent!.version ?? 1) + 1 })
      .eq("id", docId)
      .eq("version", aCurrent!.version)
      .select("id");
    expect(aUpdateError).toBeNull();
    expect(aUpdated).toHaveLength(1);

    const { data: stale, error: staleError } = await editor
      .from("documents")
      .update({ title: "Stale edit", version: bVersion })
      .eq("id", docId)
      .eq("version", bVersion)
      .select("id");
    expect(staleError).toBeNull();
    expect(stale ?? []).toHaveLength(0);
  });

  it("B cannot remove A's share", async () => {
    const { data, error } = await editor
      .from("document_shares")
      .delete()
      .eq("document_id", docId)
      .eq("user_id", bUserId)
      .select("user_id");
    expect(error).toBeNull();
    expect(data ?? []).toHaveLength(0);

    const { data: still } = await owner
      .from("documents")
      .select("id")
      .eq("id", docId)
      .single();
    expect(still?.id).toBe(docId);
  });

  it("A removes B's access", async () => {
    const { data, error } = await owner
      .from("document_shares")
      .delete()
      .eq("document_id", docId)
      .eq("user_id", bUserId)
      .select("user_id");
    expect(error).toBeNull();
    expect(data).toHaveLength(1);
  });

  it("B loses access after removal", async () => {
    const { data, error } = await editor.from("documents").select("id").eq("id", docId);
    expect(error).toBeNull();
    expect(data ?? []).toHaveLength(0);
  });

  it("A cannot save after B removes A's access", async () => {
    const { data: sharedDoc, error: createError } = await editor
      .from("documents")
      .insert({ title: "Lost access test" })
      .select("id")
      .single();
    expect(createError).toBeNull();
    expect(sharedDoc?.id).toBeTruthy();

    const { data: aUserId, error: shareError } = await editor.rpc("share_document", {
      p_document_id: sharedDoc!.id,
      p_email: accounts.A.email!,
    });
    expect(shareError).toBeNull();
    expect(aUserId).toBeTruthy();

    const { data: aCurrent, error: aReadError } = await owner
      .from("documents")
      .select("version")
      .eq("id", sharedDoc!.id)
      .single();
    expect(aReadError).toBeNull();

    const aVersion = (aCurrent!.version ?? 1) + 1;

    const { data: aUpdated, error: aUpdateError } = await owner
      .from("documents")
      .update({ title: "Edited before removal", version: aVersion })
      .eq("id", sharedDoc!.id)
      .eq("version", aCurrent!.version)
      .select("id");
    expect(aUpdateError).toBeNull();
    expect(aUpdated).toHaveLength(1);

    const { data: removed, error: removeError } = await editor
      .from("document_shares")
      .delete()
      .eq("document_id", sharedDoc!.id)
      .eq("user_id", aUserId)
      .select("user_id");
    expect(removeError).toBeNull();
    expect(removed).toHaveLength(1);

    const { data: stale, error: staleError } = await owner
      .from("documents")
      .update({ title: "Stale after removal", version: aVersion })
      .eq("id", sharedDoc!.id)
      .eq("version", aVersion)
      .select("id");
    expect(staleError).toBeNull();
    expect(stale ?? []).toHaveLength(0);

    await editor.from("documents").delete().eq("id", sharedDoc!.id);
  });

  it("B cannot delete A's document", async () => {
    const { data, error } = await editor
      .from("documents")
      .delete()
      .eq("id", docId)
      .select("id");
    expect(error).toBeNull();
    expect(data ?? []).toHaveLength(0);
  });

  it("B cannot re-share A's document", async () => {
    const { error } = await editor.rpc("share_document", {
      p_document_id: docId,
      p_email: accounts.C.email,
    });
    expect(error).not.toBeNull();
  });

  it("B cannot change the owner", async () => {
    const {
      data: { user },
    } = await editor.auth.getUser();
    const { data, error } = await editor
      .from("documents")
      .update({ owner_id: user!.id })
      .eq("id", docId)
      .select("id");

    if (error) {
      expect(error.code).toBe("42501");
    } else {
      expect(data ?? []).toHaveLength(0);
    }
  });

  it("owner can delete a document", async () => {
    const { data: created, error: createError } = await owner
      .from("documents")
      .insert({ title: "Delete me" })
      .select("id")
      .single();
    expect(createError).toBeNull();
    expect(created?.id).toBeTruthy();

    const { data: deleted, error: deleteError } = await owner
      .from("documents")
      .delete()
      .eq("id", created!.id)
      .select("id");
    expect(deleteError).toBeNull();
    expect(deleted).toHaveLength(1);

    const { data: after, error: readError } = await owner
      .from("documents")
      .select("id")
      .eq("id", created!.id);
    expect(readError).toBeNull();
    expect(after ?? []).toHaveLength(0);
  });

  it("C still cannot read A's document", async () => {
    const { data, error } = await stranger.from("documents").select("id").eq("id", docId);
    expect(error).toBeNull();
    expect(data ?? []).toHaveLength(0);
  });
});
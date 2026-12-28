"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { signOut } from "@/app/dashboard/actions";
import { getSupabase } from "@/lib/supabase/client";

type DocItem = {
  id: string;
  title: string;
  updated_at: string;
};

type Props = {
  email: string;
  owned: DocItem[];
  shared: DocItem[];
  initialError: string | null;
};

export default function DashboardView({
  email,
  owned,
  shared,
  initialError,
}: Props) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const error = createError ?? initialError;

  async function createDocument() {
    setCreating(true);
    setCreateError(null);

    const supabase = getSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login");
      return;
    }

    const insert = async () =>
      supabase
        .from("documents")
        .insert({ title: "Untitled", owner_id: user.id })
        .select("id")
        .single();

    let result = await insert();

    if (result.error && /jwt|expired|session/i.test(result.error.message)) {
      await supabase.auth.refreshSession();
      result = await insert();
    }

    if (result.error || !result.data) {
      console.error("Could not create document", result.error);
      const detail = result.error
        ? `${result.error.message} (code: ${result.error.code ?? "none"}${
            result.error.details ? `; details: ${result.error.details}` : ""
          }${result.error.hint ? `; hint: ${result.error.hint}` : ""})`
        : "Insert returned no row and no error";
      setCreateError(`Could not create a document: ${detail}`);
      setCreating(false);
      return;
    }

    router.push(`/documents/${result.data.id}`);
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-lg font-semibold tracking-tight text-zinc-900">
          Documents
        </h1>
        <div className="flex items-center gap-3">
          <span className="text-sm text-zinc-500">{email}</span>
          <form action={signOut}>
            <Button type="submit" variant="ghost" size="sm">
              Sign out
            </Button>
          </form>
        </div>
      </header>

      {error ? (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          <span>{error}</span>
          <Link href="/dashboard">
            <Button variant="ghost" size="sm">
              Reload
            </Button>
          </Link>
        </div>
      ) : null}

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            My documents
          </h2>
          <Button onClick={() => void createDocument()} disabled={creating}>
            {creating ? "Creating…" : "New document"}
          </Button>
        </div>

        {owned.length === 0 ? (
          <p className="mt-3 rounded-lg border border-dashed border-zinc-300 px-4 py-6 text-sm text-zinc-500">
            No documents yet. Create one to get started.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-zinc-200 rounded-lg border border-zinc-200">
            {owned.map((doc) => (
              <li key={doc.id}>
                <Link
                  href={`/documents/${doc.id}`}
                  className="block px-4 py-3 hover:bg-zinc-50"
                >
                  <span className="block text-sm font-medium text-zinc-900">
                    {doc.title}
                  </span>
                  <span className="block text-xs text-zinc-500">
                    {new Date(doc.updated_at).toLocaleString()}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
          Shared with me
        </h2>

        {shared.length === 0 ? (
          <p className="mt-3 rounded-lg border border-dashed border-zinc-300 px-4 py-6 text-sm text-zinc-500">
            Nothing shared with you yet.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-zinc-200 rounded-lg border border-zinc-200">
            {shared.map((doc) => (
              <li key={doc.id}>
                <Link
                  href={`/documents/${doc.id}`}
                  className="block px-4 py-3 hover:bg-zinc-50"
                >
                  <span className="block text-sm font-medium text-zinc-900">
                    {doc.title}
                  </span>
                  <span className="block text-xs text-zinc-500">
                    {new Date(doc.updated_at).toLocaleString()}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
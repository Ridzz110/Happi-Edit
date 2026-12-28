"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import DeleteDocumentButton from "@/components/delete-document-button";
import ImportDialog from "@/components/import-dialog";
import { Button } from "@/components/ui/button";
import {
  createDocumentAction,
  deleteDocumentAction,
  signOut,
} from "@/app/dashboard/actions";

type DocItem = {
  id: string;
  title: string;
  updated_at: string;
};

// UTC date only: server and client must produce the same string to avoid a
// hydration mismatch from locale/time formatting.
function formatUpdatedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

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
  const [creatingError, setCreatingError] = useState<string | null>(null);
  const error = creatingError ?? initialError;

  async function createDocument() {
    setCreating(true);
    setCreatingError(null);

    const result = await createDocumentAction();

    if ("error" in result) {
      setCreatingError(`Could not create a document: ${result.error}`);
      setCreating(false);
      return;
    }

    router.push(`/documents/${result.id}`);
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
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            My documents
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <ImportDialog />
            <Button onClick={() => void createDocument()} disabled={creating}>
              {creating ? "Creating…" : "New document"}
            </Button>
          </div>
        </div>

        {owned.length === 0 ? (
          <p className="mt-3 rounded-lg border border-dashed border-zinc-300 px-4 py-6 text-sm text-zinc-500">
            No documents yet. Create one to get started.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-zinc-200 rounded-lg border border-zinc-200">
            {owned.map((doc) => (
              <li
                key={doc.id}
                className="flex items-center justify-between gap-2 px-4 py-3"
              >
                <Link
                  href={`/documents/${doc.id}`}
                  className="min-w-0 flex-1 rounded px-1 py-1 hover:bg-pink-soft/40"
                >
                  <span className="block text-sm font-medium text-zinc-900">
                    {doc.title}
                  </span>
                  <span className="block text-xs text-zinc-500">
                    {formatUpdatedAt(doc.updated_at)}
                  </span>
                </Link>
                <DeleteDocumentButton
                  documentId={doc.id}
                  title={doc.title}
                  action={deleteDocumentAction}
                  onSuccess={() => router.refresh()}
                />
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
                  className="block px-4 py-3 hover:bg-pink-soft/40"
                >
                  <span className="block text-sm font-medium text-zinc-900">
                    {doc.title}
                  </span>
                  <span className="block text-xs text-zinc-500">
                    {formatUpdatedAt(doc.updated_at)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="mt-10 text-xs text-zinc-400">Happy Edit</p>
    </main>
  );
}
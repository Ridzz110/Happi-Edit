"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useRef, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  createDocumentAction,
  createDocumentFromImportAction,
  signOut,
} from "@/app/dashboard/actions";
import { parseFile } from "@/lib/import-file";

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
  const [creatingError, setCreatingError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const error = creatingError ?? initialError;

  async function handleImportFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setImporting(true);
    setImportError(null);

    try {
      const parsed = await parseFile(file);
      const result = await createDocumentFromImportAction({
        title: parsed.title,
        content: parsed.content,
      });

      if ("error" in result) {
        setImportError(`Could not import that file: ${result.error}`);
        setImporting(false);
        return;
      }

      router.push(`/documents/${result.id}`);
    } catch (importErrorError) {
      setImportError(
        importErrorError instanceof Error
          ? importErrorError.message
          : "Could not import that file.",
      );
      setImporting(false);
    }
  }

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
            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={importing}
            >
              {importing ? "Importing…" : "Import file"}
            </Button>
            <Button onClick={() => void createDocument()} disabled={creating}>
              {creating ? "Creating…" : "New document"}
            </Button>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.md,.docx"
          className="hidden"
          onChange={handleImportFile}
        />

        <p className="mt-2 text-xs text-zinc-500">
          Import .txt, .md or .docx up to 2 MB as a new document.
        </p>
        {importError ? (
          <p role="alert" className="mt-2 text-sm text-red-700">
            {importError}
          </p>
        ) : null}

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

      <p className="mt-10 text-xs text-zinc-400">Happy Edit</p>
    </main>
  );
}
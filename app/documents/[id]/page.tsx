"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import DocumentEditor from "@/components/document-editor";
import { getSupabase } from "@/lib/supabase/client";

type Document = {
  id: string;
  title: string;
  content: unknown;
  version: number;
};

export default function DocumentPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const [document, setDocument] = useState<Document | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "missing">("loading");

  useEffect(() => {
    if (!id) return;

    let cancelled = false;

    async function load() {
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from("documents")
        .select("id,title,content,version")
        .eq("id", id)
        .maybeSingle();

      if (cancelled) return;

      if (error || !data) {
        setState("missing");
        return;
      }

      setDocument(data);
      setState("ready");
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (state === "loading") {
    return (
      <main className="mx-auto max-w-3xl px-6 py-10">
        <p className="text-sm text-zinc-500">Loading…</p>
      </main>
    );
  }

  if (state === "missing" || !document) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-10">
        <h1 className="text-lg font-semibold text-zinc-900">No access</h1>
        <p className="mt-2 text-sm text-zinc-500">
          This document does not exist, or you no longer have access to it.
        </p>
        <Link
          href="/dashboard"
          className="mt-4 inline-block text-sm font-medium text-zinc-900 underline"
        >
          Back to dashboard
        </Link>
      </main>
    );
  }

  return <DocumentEditor document={document} />;
}
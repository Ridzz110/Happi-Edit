import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-pink-soft/40 px-6">
      <div className="max-w-sm text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-matcha">
          Happy Edit
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900">
          A lightweight collaborative document editor
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          Create, edit, share, and import documents with Supabase-backed access
          control.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex items-center justify-center rounded-md bg-matcha px-4 py-2 text-sm font-medium text-matcha-foreground hover:bg-matcha/90"
        >
          Sign in
        </Link>
      </div>
    </main>
  );
}

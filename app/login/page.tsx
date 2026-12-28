"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";

const initialState: LoginState = { error: "" };

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(login, initialState);

  return (
    <main className="flex min-h-screen items-center justify-center bg-pink-soft/50 px-6">
      <form className="w-full max-w-sm space-y-4 rounded-lg border border-pink-200 bg-white p-6" action={formAction}>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900">
          Sign in to Happy Edit
        </h1>

        <label className="block text-sm font-medium text-zinc-700">
          Email
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            className="mt-1 w-full rounded-md border border-pink-200 px-3 py-2 text-sm"
          />
        </label>

        <label className="block text-sm font-medium text-zinc-700">
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="mt-1 w-full rounded-md border border-pink-200 px-3 py-2 text-sm"
          />
        </label>

        {state.error ? (
          <p role="alert" className="text-sm text-red-600">
            {state.error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-md bg-matcha px-3 py-2 text-sm font-medium text-matcha-foreground hover:bg-matcha/90 disabled:opacity-50"
        >
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
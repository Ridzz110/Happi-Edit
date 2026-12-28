"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  removeShareAction,
  shareDocumentAction,
} from "@/app/documents/[id]/actions";

type Share = { userId: string; email: string };

export default function SharePanel({
  documentId,
  shares,
  isOwner,
  ownerEmail,
}: {
  documentId: string;
  shares: Share[];
  isOwner: boolean;
  ownerEmail: string;
}) {
  const [email, setEmail] = useState("");
  const [shareList, setShareList] = useState<Share[]>(shares);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);

  async function handleShare(event: FormEvent) {
    event.preventDefault();
    setSharing(true);
    setError(null);
    setMessage(null);

    const normalized = email.trim();
    if (shareList.some((share) => share.email.toLowerCase() === normalized.toLowerCase())) {
      setError("Already shared with this email.");
      setSharing(false);
      return;
    }

    const result = await shareDocumentAction({ docId: documentId, email: normalized });

    if (!result.ok) {
      setError(result.message);
      setSharing(false);
      return;
    }

    const already = shareList.some((share) => share.userId === result.userId);
    setShareList((current) =>
      already ? current : [...current, { userId: result.userId, email: normalized }],
    );
    setEmail("");
    setMessage(already ? "Already shared with this email." : `Shared with ${normalized}.`);
    setSharing(false);
  }

  async function handleRemove(userId: string) {
    setRemoving(userId);
    setError(null);
    setMessage(null);

    const result = await removeShareAction({ docId: documentId, userId });

    if (!result.ok) {
      setError(result.message);
      setRemoving(null);
      return;
    }

    setShareList((current) => current.filter((share) => share.userId !== userId));
    setMessage("Access removed.");
    setRemoving(null);
  }

  if (!isOwner) {
    return (
      <p className="mt-4 rounded-md bg-zinc-50 px-3 py-2 text-sm text-zinc-600">
        Shared with you by {ownerEmail}. You can edit this document.
      </p>
    );
  }

  return (
    <section className="mt-6 rounded-lg border border-zinc-200 p-4">
      <h2 className="text-sm font-semibold text-zinc-900">Share</h2>
      <p className="mt-1 text-xs text-zinc-500">
        People with access can edit. Only the owner can remove access.
      </p>

      <form onSubmit={handleShare} className="mt-3 flex flex-wrap items-center gap-2">
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Email address"
          required
          aria-label="Email to share with"
          className="min-w-0 flex-1 rounded-md border border-zinc-300 px-3 py-1.5 text-sm outline-none focus:border-zinc-900"
        />
        <Button type="submit" disabled={sharing}>
          {sharing ? "Sharing…" : "Share"}
        </Button>
      </form>

      {error ? (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {message ? (
        <p role="status" className="mt-2 text-sm text-green-700">
          {message}
        </p>
      ) : null}

      <ul className="mt-3 divide-y divide-zinc-200 rounded-md border border-zinc-200">
        <li className="flex items-center justify-between px-3 py-2 text-sm">
          <span className="text-zinc-900">Owner: {ownerEmail}</span>
        </li>
        {shareList.map((share) => (
          <li
            key={share.userId}
            className="flex items-center justify-between px-3 py-2 text-sm"
          >
            <span className="text-zinc-900">{share.email}</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void handleRemove(share.userId)}
              disabled={removing === share.userId}
            >
              {removing === share.userId ? "Removing…" : "Remove"}
            </Button>
          </li>
        ))}
      </ul>
      {shareList.length === 0 ? (
        <p className="mt-2 text-xs text-zinc-500">No one else has access yet.</p>
      ) : null}
    </section>
  );
}
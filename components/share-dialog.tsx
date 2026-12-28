"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  removeShareAction,
  shareDocumentAction,
} from "@/app/documents/[id]/actions";

type Share = { userId: string; email: string };

export default function ShareDialog({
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
    if (
      shareList.some(
        (share) => share.email.toLowerCase() === normalized.toLowerCase(),
      )
    ) {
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
    <Dialog>
      <DialogTrigger render={<Button type="button" variant="outline" />}>
        Share
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Share this document</DialogTitle>
          <DialogDescription>
            People you share with can edit. Only you can remove access.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleShare} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="share-email">Email address</Label>
            <Input
              id="share-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="person@example.com"
              required
              disabled={sharing}
            />
          </div>
          <Button type="submit" disabled={sharing}>
            {sharing ? "Sharing…" : "Share"}
          </Button>
        </form>

        {error ? (
          <Alert variant="destructive">
            <AlertTitle>Could not update sharing</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        {message ? (
          <p role="status" className="text-sm text-green-700">
            {message}
          </p>
        ) : null}

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            People with access
          </h3>
          <ul className="mt-2 divide-y divide-zinc-200 rounded-lg border border-zinc-200">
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
        </div>
      </DialogContent>
    </Dialog>
  );
}
"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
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
import { createDocumentFromImportAction } from "@/app/dashboard/actions";
import { MAX_IMPORT_BYTES, parseFile } from "@/lib/import-file";

const SUPPORTED_EXTENSIONS = [".txt", ".md", ".docx"];

export default function ImportDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function resetState() {
    setFile(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setFile(event.target.files?.[0] ?? null);
    setError(null);
  }

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) resetState();
  }

  async function handleImport() {
    if (!file) return;

    setBusy(true);
    setError(null);

    try {
      const parsed = await parseFile(file);
      const result = await createDocumentFromImportAction({
        title: parsed.title,
        content: parsed.content,
      });

      if ("error" in result) {
        setError(`Could not import that file: ${result.error}`);
        setBusy(false);
        return;
      }

      setOpen(false);
      resetState();
      router.push(`/documents/${result.id}`);
    } catch (importError) {
      setError(
        importError instanceof Error
          ? importError.message
          : "Could not import that file.",
      );
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button type="button" variant="outline" />}>
        Import file
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Import a document</DialogTitle>
          <DialogDescription>
            Choose a file to create as a new document. The original file is not
            modified.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Supported formats
            </p>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {SUPPORTED_EXTENSIONS.map((extension) => (
                <li
                  key={extension}
                  className="rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs font-medium text-zinc-700"
                >
                  {extension}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-zinc-500">
              Maximum file size: {MAX_IMPORT_BYTES / (1024 * 1024)} MB.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="import-file">Choose a file</Label>
            <Input
              id="import-file"
              ref={inputRef}
              type="file"
              accept=".txt,.md,.docx"
              onChange={handleFileChange}
              disabled={busy}
            />
          </div>

          {file ? (
            <p className="text-xs text-zinc-500">
              Selected: {file.name} ({formatBytes(file.size)})
            </p>
          ) : null}

          {error ? (
            <Alert variant="destructive">
              <AlertTitle>Import failed</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
        </div>

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={busy}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => void handleImport()}
            disabled={!file || busy}
          >
            {busy ? "Importing…" : "Import"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
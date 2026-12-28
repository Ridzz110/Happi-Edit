"use client";

import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import DeleteDocumentButton from "@/components/delete-document-button";
import { Button } from "@/components/ui/button";
import ShareDialog from "@/components/share-dialog";
import { deleteDocumentAction, saveDocument } from "@/app/documents/[id]/actions";

type Document = {
  id: string;
  title: string;
  content: unknown;
  version: number;
};

type Share = { userId: string; email: string };

type Props = {
  document: Document;
  shares: Share[];
  isOwner: boolean;
  ownerEmail: string;
};

type Status = "idle" | "saving" | "saved" | "error";

type EditorContent = NonNullable<
  Parameters<typeof useEditor>[0]["content"]
>;

export default function DocumentEditor({
  document,
  shares,
  isOwner,
  ownerEmail,
}: Props) {
  const router = useRouter();
  const [title, setTitle] = useState(document.title);
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const [isDirty, setIsDirty] = useState(false);
  const [revision, setRevision] = useState(0);
  const [saveNonce, setSaveNonce] = useState(0);

  const versionRef = useRef(document.version);
  const titleRef = useRef(document.title);
  const dirtyRef = useRef(false);
  const failedRef = useRef(false);
  const inFlightRef = useRef(false);
  const editCountRef = useRef(0);

  const editor = useEditor({
    extensions: [StarterKit],
    content: document.content as EditorContent,
    immediatelyRender: false,
    editorProps: {
      attributes: { class: "editor-content" },
    },
    onUpdate: () => {
      editCountRef.current += 1;
      dirtyRef.current = true;
      setIsDirty(true);
      setRevision((value) => value + 1);
    },
  });

  const save = useCallback(async () => {
    if (inFlightRef.current) {
      return;
    }
    if (failedRef.current || !dirtyRef.current || !editor) {
      return;
    }

    inFlightRef.current = true;
    setStatus("saving");
    setMessage("");

    const previousVersion = versionRef.current;
    const editsAtStart = editCountRef.current;

    try {
      const result = await saveDocument({
        id: document.id,
        title: titleRef.current,
        content: editor.getJSON(),
        version: previousVersion,
      });

      if (!result.ok) {
        failedRef.current = true;
        setStatus("error");
        setMessage(result.message);
        return;
      }

      versionRef.current = result.version;
      const stillDirty = editCountRef.current !== editsAtStart;
      dirtyRef.current = stillDirty;
      setIsDirty(stillDirty);
      setStatus(stillDirty ? "idle" : "saved");
      setSaveNonce((value) => value + 1);
    } catch {
      failedRef.current = true;
      setStatus("error");
      setMessage("Save failed. Your text is still on screen.");
    } finally {
      inFlightRef.current = false;
    }
  }, [document.id, editor]);

  useEffect(() => {
    if (!dirtyRef.current || failedRef.current || !editor) return;

    const timer = setTimeout(() => void save(), saveNonce === 0 ? 900 : 0);
    return () => clearTimeout(timer);
  }, [revision, title, save, editor, saveNonce]);

  function handleTitleChange(value: string) {
    editCountRef.current += 1;
    titleRef.current = value;
    setTitle(value);
    dirtyRef.current = true;
    setIsDirty(true);
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-10">
      <div className="w-full max-w-3xl rounded-lg border border-zinc-200 bg-white px-6 py-8">
      <div className="flex items-center justify-between gap-4">
        <a
          href="/dashboard"
          className="text-sm text-matcha hover:text-matcha/80"
        >
          ← Dashboard
        </a>
        <div className="flex items-center gap-3">
          {isOwner ? (
            <DeleteDocumentButton
              documentId={document.id}
              title={title}
              action={deleteDocumentAction}
              onSuccess={() => router.push("/dashboard")}
            />
          ) : null}
          <span aria-live="polite" className="text-sm">
            <span
              className={
                status === "saving"
                  ? "text-pink-foreground"
                  : status === "error"
                    ? "text-red-700"
                    : isDirty
                      ? "text-amber-700"
                      : "text-matcha"
              }
            >
              {status === "saving"
                ? "Saving…"
                : status === "error"
                  ? "Error"
                  : isDirty
                    ? "Unsaved"
                    : "Saved"}
            </span>
          </span>
        </div>
      </div>

      <input
        value={title}
        maxLength={200}
        onChange={(event) => handleTitleChange(event.target.value)}
        aria-label="Document title"
        className="mt-4 w-full bg-transparent text-2xl font-semibold text-zinc-900 outline-none placeholder:text-zinc-400"
      />

      <ShareDialog
        documentId={document.id}
        shares={shares}
        isOwner={isOwner}
        ownerEmail={ownerEmail}
      />

      <div className="mt-3">
        <Toolbar editor={editor} />
      </div>

      {status === "error" ? (
        <div
          role="alert"
          className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          <p>{message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-1 font-medium underline"
          >
            Reload the page
          </button>
        </div>
      ) : null}

      <div className="mt-4">
        <EditorContent editor={editor} />
      </div>
      </div>
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor | null }) {
  const [, forceRender] = useState(0);

  useEffect(() => {
    if (!editor) return;

    const update = () => forceRender((value) => value + 1);
    editor.on("transaction", update);
    editor.on("selectionUpdate", update);

    return () => {
      editor.off("transaction", update);
      editor.off("selectionUpdate", update);
    };
  }, [editor]);

  if (!editor) return null;

  const tool = (
    label: ReactNode,
    active: boolean,
    onActivate: () => void,
    ariaLabel: string
  ) => (
    <Button
      key={ariaLabel}
      type="button"
      variant={active ? "secondary" : "ghost"}
      size="sm"
      aria-pressed={active}
      aria-label={ariaLabel}
      title={ariaLabel}
      onClick={onActivate}
    >
      {label}
    </Button>
  );

  const chain = () => editor.chain().focus();

  return (
    <div className="flex flex-wrap items-center gap-1 rounded-md border border-pink-200 bg-pink-soft/40 px-2 py-1.5">
      {tool("B", editor.isActive("bold"), () => chain().toggleBold().run(), "Bold")}
      {tool("I", editor.isActive("italic"), () => chain().toggleItalic().run(), "Italic")}
      {tool(
        <span className="underline">U</span>,
        editor.isActive("underline"),
        () => chain().toggleUnderline().run(),
        "Underline"
      )}
      <span className="mx-1 h-5 w-px bg-zinc-300" aria-hidden="true" />
      {tool(
        "H1",
        editor.isActive("heading", { level: 1 }),
        () => chain().toggleHeading({ level: 1 }).run(),
        "Heading 1"
      )}
      {tool(
        "H2",
        editor.isActive("heading", { level: 2 }),
        () => chain().toggleHeading({ level: 2 }).run(),
        "Heading 2"
      )}
      {tool(
        "H3",
        editor.isActive("heading", { level: 3 }),
        () => chain().toggleHeading({ level: 3 }).run(),
        "Heading 3"
      )}
      <span className="mx-1 h-5 w-px bg-zinc-300" aria-hidden="true" />
      {tool(
        "List",
        editor.isActive("bulletList"),
        () => chain().toggleBulletList().run(),
        "Bulleted list"
      )}
      {tool(
        "Numbered",
        editor.isActive("orderedList"),
        () => chain().toggleOrderedList().run(),
        "Numbered list"
      )}
    </div>
  );
}
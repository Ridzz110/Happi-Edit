"use client";

import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { getSupabase } from "@/lib/supabase/client";

type Document = {
  id: string;
  title: string;
  content: unknown;
  version: number;
};

type Status = "idle" | "saving" | "saved" | "error";

type EditorContent = NonNullable<
  Parameters<typeof useEditor>[0]["content"]
>;

export default function DocumentEditor({ document }: { document: Document }) {
  const supabase = getSupabase();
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
    extensions: [StarterKit, Underline],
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
      const { data, error: saveError } = await supabase
        .from("documents")
        .update({
          title: titleRef.current,
          content: editor.getJSON(),
          version: previousVersion + 1,
          updated_at: new Date().toISOString(),
        })
        .eq("id", document.id)
        .eq("version", previousVersion)
        .select("version");

      if (saveError) {
        failedRef.current = true;
        setStatus("error");
        setMessage(`Save failed: ${saveError.message}`);
        return;
      }

      if (!data || data.length === 0) {
        failedRef.current = true;
        setStatus("error");
        setMessage(
          "This document was changed or you lost access. Reload to load the latest version."
        );
        return;
      }

      versionRef.current = data[0].version;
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
  }, [document.id, editor, supabase]);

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
    <div className="mx-auto max-w-3xl px-6 py-8">
      <div className="flex items-center justify-between gap-4">
        <a
          href="/dashboard"
          className="text-sm text-zinc-500 hover:text-zinc-900"
        >
          ← Dashboard
        </a>
        <span aria-live="polite" className="text-sm text-zinc-500">
          {status === "saving"
            ? "Saving…"
            : status === "error"
              ? "Error"
              : isDirty
                ? "Unsaved"
                : "Saved"}
        </span>
      </div>

      <input
        value={title}
        maxLength={200}
        onChange={(event) => handleTitleChange(event.target.value)}
        aria-label="Document title"
        className="mt-4 w-full bg-transparent text-2xl font-semibold text-zinc-900 outline-none placeholder:text-zinc-400"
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
    <div className="flex flex-wrap items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1.5">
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
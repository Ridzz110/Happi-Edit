import { generateJSON } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { marked } from "marked";
import * as mammoth from "mammoth";

export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

const ALLOWED_EXTENSIONS = ["txt", "md", "docx"] as const;
type AllowedExtension = (typeof ALLOWED_EXTENSIONS)[number];

export type ImportErrorCode =
  | "unsupported-type"
  | "too-large"
  | "unreadable"
  | "empty";

export class ImportError extends Error {
  constructor(readonly code: ImportErrorCode, message: string) {
    super(message);
    this.name = "ImportError";
  }
}

export type TiptapDocument = { type: "doc"; content: unknown[] };

export type ImportResult = { title: string; content: TiptapDocument };

function extensionOf(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  return dot === -1 ? "" : fileName.slice(dot + 1).toLowerCase();
}

export function validateFile(file: { name: string; size: number }): void {
  const extension = extensionOf(file.name);
  if (!ALLOWED_EXTENSIONS.includes(extension as AllowedExtension)) {
    throw new ImportError(
      "unsupported-type",
      "Unsupported file type. Use .txt, .md, or .docx.",
    );
  }
  if (file.size > MAX_IMPORT_BYTES) {
    throw new ImportError("too-large", "File is too large. Maximum size is 2 MB.");
  }
  if (file.size === 0) {
    throw new ImportError("empty", "That file is empty.");
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function textToHtml(text: string): string {
  return text
    .split(/\r?\n/)
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join("");
}

function hasText(node: unknown): boolean {
  if (typeof node === "string") return node.trim().length > 0;
  if (!node || typeof node !== "object") return false;
  const record = node as Record<string, unknown>;
  if (typeof record.text === "string" && record.text.trim().length > 0) return true;
  if (Array.isArray(record.content)) return record.content.some(hasText);
  return false;
}

function htmlToTiptap(html: string): TiptapDocument {
  return generateJSON(html, [StarterKit]) as TiptapDocument;
}

export function parseTxt(text: string): TiptapDocument {
  return htmlToTiptap(textToHtml(text));
}

export async function parseMarkdown(markdown: string): Promise<TiptapDocument> {
  const html = await marked.parse(markdown);
  return htmlToTiptap(html);
}

export function parseDocxHtml(html: string): TiptapDocument {
  return htmlToTiptap(html);
}

export function titleFromFileName(fileName: string): string {
  const withoutExtension = fileName.replace(/\.[^.]*$/, "");
  const title = withoutExtension.trim().slice(0, 200);
  return title || "Untitled";
}

export async function parseFile(file: File): Promise<ImportResult> {
  validateFile(file);

  let html: string;
  try {
    if (extensionOf(file.name) === "txt") {
      html = textToHtml(await file.text());
    } else if (extensionOf(file.name) === "md") {
      html = await marked.parse(await file.text());
    } else {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.convertToHtml(
        { arrayBuffer },
        { styleMap: ["u => u"] },
      );
      html = result.value;
    }
  } catch {
    throw new ImportError(
      "unreadable",
      "Could not read that file. Try a different file.",
    );
  }

  const content = htmlToTiptap(html);
  if (!hasText(content)) {
    throw new ImportError("empty", "That file has no readable content.");
  }

  return { title: titleFromFileName(file.name), content };
}
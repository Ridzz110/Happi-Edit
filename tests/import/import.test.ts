// @vitest-environment jsdom

import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  MAX_IMPORT_BYTES,
  parseDocxHtml,
  parseFile,
  parseMarkdown,
  parseTxt,
  validateFile,
  type TiptapDocument,
} from "@/lib/import-file";

// Test JSON nodes are loosely typed; the assertions below check the shape.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type JsonNode = Record<string, any>;

function nodes(json: TiptapDocument, type: string): JsonNode[] {
  return (json.content ?? []).filter(
    (node): node is JsonNode =>
      !!node && typeof node === "object" && (node as JsonNode).type === type,
  );
}

function texts(json: TiptapDocument): string[] {
  const found: string[] = [];
  const walk = (node: unknown) => {
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    if (!node || typeof node !== "object") return;
    const record = node as JsonNode;
    if (typeof record.text === "string") found.push(record.text);
    if (Array.isArray(record.content)) record.content.forEach(walk);
  };
  walk(json.content);
  return found;
}

function marksFor(json: TiptapDocument, text: string): unknown[] {
  const found: unknown[] = [];
  const walk = (node: unknown) => {
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    if (!node || typeof node !== "object") return;
    const record = node as JsonNode;
    if (record.text === text) found.push(record.marks);
    if (Array.isArray(record.content)) record.content.forEach(walk);
  };
  walk(json.content);
  return found;
}

function paragraphTexts(json: TiptapDocument): string[] {
  return nodes(json, "paragraph").map((paragraph) =>
    (paragraph.content ?? []).map((node: JsonNode) => node.text ?? "").join(""),
  );
}

describe("import parsing", () => {
  it("keeps .txt line breaks as paragraphs and escapes HTML", () => {
    const json = parseTxt("<script>alert(1)</script>\nSecond line\n\nFourth line");

    expect(paragraphTexts(json)).toEqual([
      "<script>alert(1)</script>",
      "Second line",
      "",
      "Fourth line",
    ]);
    expect(json.content?.some((node) => (node as JsonNode).type === "html")).toBe(false);
  });

  it("converts markdown headings and lists", async () => {
    const json = await parseMarkdown("# Heading\n- one\n- two");

    expect(nodes(json, "heading")[0]?.attrs?.level).toBe(1);
    expect(texts(json)).toContain("Heading");
    expect(nodes(json, "bulletList")[0]?.content).toHaveLength(2);
  });

  it("keeps headings, lists and underline from docx-style HTML", () => {
    const json = parseDocxHtml(
      "<h1>Title</h1><ul><li><p>One</p></li><li><p>Two</p></li></ul><p>Underlined <u>word</u></p>",
    );

    expect(nodes(json, "heading")[0]?.attrs?.level).toBe(1);
    expect(nodes(json, "bulletList")[0]?.content).toHaveLength(2);
    expect(marksFor(json, "word")[0]).toEqual(
      expect.arrayContaining([expect.objectContaining({ type: "underline" })]),
    );
  });

  it("imports a .docx fixture with headings, lists and underline", async () => {
    const buffer = await readFile(
      resolve(process.cwd(), "tests/fixtures/sample.docx"),
    );
    const imported = await parseFile(
      new File(
        [buffer],
        "sample.docx",
        {
          type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        },
      ),
    );
    const json = imported.content;

    expect(imported.title).toBe("sample");
    expect(nodes(json, "heading")[0]?.attrs?.level).toBe(1);
    expect(nodes(json, "bulletList")[0]?.content).toHaveLength(2);
    expect(marksFor(json, "underlined text")[0]).toEqual(
      expect.arrayContaining([expect.objectContaining({ type: "underline" })]),
    );
  });

  it("rejects unsupported file types", async () => {
    expect(() => validateFile({ name: "a.pdf", size: 10 })).toThrow(
      "Unsupported file type",
    );
    await expect(parseFile(new File(["x"], "a.pdf"))).rejects.toThrow(
      "Unsupported file type",
    );
  });

  it("rejects files over 2 MB", () => {
    expect(() =>
      validateFile({ name: "big.txt", size: MAX_IMPORT_BYTES + 1 }),
    ).toThrow("too large");
  });

  it("rejects empty and unreadable files", async () => {
    await expect(parseFile(new File([], "empty.txt"))).rejects.toThrow("empty");
    await expect(parseFile(new File(["   "], "blank.txt"))).rejects.toThrow(
      "no readable content",
    );
    await expect(parseFile(new File(["not a zip"], "broken.docx"))).rejects.toThrow(
      /Could not read that file|no readable content/,
    );
  });
});
import { generateJSON } from "@tiptap/html";
import { marked } from "marked";
import { EMPTY_TIPTAP_DOC } from "@/lib/documents";
import { getTipTapExtensions } from "@/lib/tiptap-extensions";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function normalizeTipTapDoc(json: Record<string, unknown>) {
  if (!Array.isArray(json.content) || json.content.length === 0) {
    return EMPTY_TIPTAP_DOC;
  }
  return json;
}

/** Converts Markdown (.md) text into TipTap JSON via HTML intermediate. */
export function convertMarkdownToTipTapJson(markdown: string) {
  if (markdown.trim().length === 0) {
    return EMPTY_TIPTAP_DOC;
  }

  const html = marked.parse(markdown, { async: false });
  const json = generateJSON(html, getTipTapExtensions());
  return normalizeTipTapDoc(json);
}

/** Converts plain text (.txt) into TipTap paragraph JSON via escaped HTML. */
export function convertPlainTextToTipTapJson(text: string) {
  const normalized = text.replace(/\r\n?/g, "\n");
  if (normalized.trim().length === 0) {
    return EMPTY_TIPTAP_DOC;
  }

  const html = normalized
    .split(/\n{2,}/)
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, "<br />")}</p>`)
    .join("");

  const json = generateJSON(html, getTipTapExtensions());
  return normalizeTipTapDoc(json);
}

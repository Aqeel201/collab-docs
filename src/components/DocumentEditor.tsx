"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { EditorContent, useEditor, type JSONContent } from "@tiptap/react";
import { SharePanel } from "@/components/SharePanel";
import { getTipTapExtensions } from "@/lib/tiptap-extensions";

const AUTOSAVE_DEBOUNCE_MS = 800;
const MAX_TITLE_LENGTH = 120;

export interface EditorDocument {
  id: string;
  title: string;
  content: unknown;
  updatedAt: string;
  isOwner: boolean;
  owner: {
    id: string;
    name: string;
    email: string;
  };
}

interface DocumentEditorProps {
  initialDocument: EditorDocument;
}

type SaveStatus = "saved" | "saving" | "error";

const INLINE_MARKS = ["bold", "italic", "underline"] as const;

function toolbarButtonClass(active: boolean): string {
  return [
    "rounded border px-2.5 py-1 text-xs font-medium transition-colors",
    active
      ? "border-blue-600 bg-blue-50 text-blue-700"
      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
    "disabled:cursor-not-allowed disabled:opacity-50",
  ].join(" ");
}

export function DocumentEditor({ initialDocument }: DocumentEditorProps) {
  const [title, setTitle] = useState(initialDocument.title);
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [, setSelectionTick] = useState(0);

  const latestTitleRef = useRef(initialDocument.title);
  const latestContentRef = useRef<unknown>(initialDocument.content);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveSeqRef = useRef(0);

  async function persistChanges() {
    const trimmedTitle = latestTitleRef.current.trim();
    if (trimmedTitle.length === 0) {
      setStatus("error");
      setSaveError("Title must be at least 1 character.");
      return;
    }
    if (trimmedTitle.length > MAX_TITLE_LENGTH) {
      setStatus("error");
      setSaveError(`Title must be ${MAX_TITLE_LENGTH} characters or fewer.`);
      return;
    }

    const seq = ++saveSeqRef.current;
    setStatus("saving");
    setSaveError(null);

    try {
      const response = await fetch(`/api/documents/${initialDocument.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmedTitle,
          content: latestContentRef.current,
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (seq !== saveSeqRef.current) {
        return;
      }

      if (!response.ok) {
        throw new Error(data?.error ?? "Failed to save changes");
      }

      setStatus("saved");
    } catch (err) {
      if (seq !== saveSeqRef.current) {
        return;
      }
      setStatus("error");
      setSaveError(
        err instanceof Error ? err.message : "Failed to save changes"
      );
    }
  }

  function scheduleAutosave() {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    setStatus("saving");
    setSaveError(null);
    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null;
      void persistChanges();
    }, AUTOSAVE_DEBOUNCE_MS);
  }

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: getTipTapExtensions(),
    content: initialDocument.content as JSONContent,
    onUpdate({ editor: currentEditor }) {
      latestContentRef.current = currentEditor.getJSON();
      scheduleAutosave();
    },
    onTransaction() {
      setSelectionTick((tick) => tick + 1);
    },
  });

  function handleTitleChange(nextTitle: string) {
    setTitle(nextTitle);
    latestTitleRef.current = nextTitle;
    scheduleAutosave();
  }

  function runBlockCommand(action: () => void) {
    if (!editor) {
      return;
    }

    const wasEmptySelection = editor.state.selection.empty;
    const activeMarks = wasEmptySelection
      ? INLINE_MARKS.filter((mark) => editor.isActive(mark))
      : [];

    action();

    if (wasEmptySelection && editor.state.selection.empty && activeMarks.length > 0) {
      const missingMarks = activeMarks.filter((mark) => !editor.isActive(mark));
      if (missingMarks.length > 0) {
        let chain = editor.chain().focus();
        for (const mark of missingMarks) {
          chain = chain.setMark(mark);
        }
        chain.run();
      }
    }
  }

  function preventToolbarBlur(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/"
            className="text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            &larr; Dashboard
          </Link>
          {initialDocument.isOwner ? (
            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-200">
              Owner
            </span>
          ) : (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-inset ring-slate-200">
              Shared with you by {initialDocument.owner.name}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-medium">
            {status === "saving" && (
              <span className="text-amber-600">Saving...</span>
            )}
            {status === "saved" && (
              <span className="text-emerald-600">Saved</span>
            )}
            {status === "error" && (
              <span className="text-red-600">
                Error{saveError ? `: ${saveError}` : ""}
              </span>
            )}
          </div>

          {initialDocument.isOwner && (
            <button
              type="button"
              aria-expanded={isShareOpen}
              onClick={() => setIsShareOpen((open) => !open)}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs hover:bg-slate-50"
            >
              Share
            </button>
          )}
        </div>
      </div>

      {initialDocument.isOwner && isShareOpen && (
        <SharePanel
          documentId={initialDocument.id}
          onClose={() => setIsShareOpen(false)}
        />
      )}

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-4 py-3">
          <input
            type="text"
            value={title}
            maxLength={MAX_TITLE_LENGTH}
            onChange={(event) => handleTitleChange(event.target.value)}
            placeholder="Untitled document"
            aria-label="Document title"
            className="w-full text-xl font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
        </div>

        <div
          role="toolbar"
          aria-label="Formatting toolbar"
          className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 bg-slate-50 px-4 py-2"
        >
          <button
            type="button"
            onMouseDown={preventToolbarBlur}
            onClick={() => editor?.chain().focus().toggleBold().run()}
            disabled={!editor}
            className={toolbarButtonClass(editor?.isActive("bold") ?? false)}
          >
            Bold
          </button>
          <button
            type="button"
            onMouseDown={preventToolbarBlur}
            onClick={() => editor?.chain().focus().toggleItalic().run()}
            disabled={!editor}
            className={toolbarButtonClass(editor?.isActive("italic") ?? false)}
          >
            Italic
          </button>
          <button
            type="button"
            onMouseDown={preventToolbarBlur}
            onClick={() => editor?.chain().focus().toggleUnderline().run()}
            disabled={!editor}
            className={toolbarButtonClass(
              editor?.isActive("underline") ?? false
            )}
          >
            Underline
          </button>

          <span className="mx-1 h-4 w-px bg-slate-300" aria-hidden="true" />

          <button
            type="button"
            onMouseDown={preventToolbarBlur}
            onClick={() =>
              runBlockCommand(() =>
                editor?.chain().focus().toggleHeading({ level: 1 }).run()
              )
            }
            disabled={!editor}
            className={toolbarButtonClass(
              editor?.isActive("heading", { level: 1 }) ?? false
            )}
          >
            H1
          </button>
          <button
            type="button"
            onMouseDown={preventToolbarBlur}
            onClick={() =>
              runBlockCommand(() =>
                editor?.chain().focus().toggleHeading({ level: 2 }).run()
              )
            }
            disabled={!editor}
            className={toolbarButtonClass(
              editor?.isActive("heading", { level: 2 }) ?? false
            )}
          >
            H2
          </button>

          <span className="mx-1 h-4 w-px bg-slate-300" aria-hidden="true" />

          <button
            type="button"
            onMouseDown={preventToolbarBlur}
            onClick={() =>
              runBlockCommand(() =>
                editor?.chain().focus().toggleBulletList().run()
              )
            }
            disabled={!editor}
            className={toolbarButtonClass(
              editor?.isActive("bulletList") ?? false
            )}
          >
            Bullet list
          </button>
          <button
            type="button"
            onMouseDown={preventToolbarBlur}
            onClick={() =>
              runBlockCommand(() =>
                editor?.chain().focus().toggleOrderedList().run()
              )
            }
            disabled={!editor}
            className={toolbarButtonClass(
              editor?.isActive("orderedList") ?? false
            )}
          >
            Numbered list
          </button>
        </div>

        <div className="px-6 py-5">
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
}

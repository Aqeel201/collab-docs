"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

const MAX_IMPORT_FILE_BYTES = 1024 * 1024;

export function DashboardActions() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isBusy = isCreating || isImporting;

  async function handleCreate() {
    setIsCreating(true);
    setError(null);

    try {
      const response = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = (await response.json().catch(() => null)) as {
        document?: { id: string };
        error?: string;
      } | null;

      if (!response.ok || !data?.document?.id) {
        throw new Error(data?.error ?? "Failed to create document");
      }

      router.push(`/docs/${data.document.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create document");
      setIsCreating(false);
    }
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    setError(null);

    if (file.size > MAX_IMPORT_FILE_BYTES) {
      setError("File exceeds the 1 MB maximum size limit.");
      return;
    }

    setIsImporting(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/documents/import", {
        method: "POST",
        body: formData,
      });

      const data = (await response.json().catch(() => null)) as {
        document?: { id: string };
        error?: string;
      } | null;

      if (!response.ok || !data?.document?.id) {
        throw new Error(data?.error ?? "Failed to import file");
      }

      router.push(`/docs/${data.document.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to import file");
      setIsImporting(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleCreate}
          disabled={isBusy}
          className="rounded-md bg-blue-600 px-3.5 py-2 text-sm font-medium text-white shadow-xs hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isCreating ? "Creating..." : "New document"}
        </button>

        <div className="flex items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Import .txt or .md file"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isBusy}
            className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isImporting ? "Importing..." : "Import file"}
          </button>
          <span className="text-xs text-slate-500">
            Supported: .txt, .md (max 1 MB)
          </span>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-sm text-red-700"
        >
          {error}
        </p>
      )}
    </div>
  );
}

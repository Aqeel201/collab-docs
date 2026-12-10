"use client";

import { useEffect, useState } from "react";

interface SharedUser {
  userId: string;
  name: string;
  email: string;
  createdAt: string;
}

interface SharePanelProps {
  documentId: string;
  onClose: () => void;
}

export function SharePanel({ documentId, onClose }: SharePanelProps) {
  const [shares, setShares] = useState<SharedUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [removingUserId, setRemovingUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadShares() {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/documents/${documentId}/shares`);
        const data = (await response.json().catch(() => null)) as {
          shares?: SharedUser[];
          error?: string;
        } | null;

        if (cancelled) {
          return;
        }

        if (!response.ok) {
          throw new Error(data?.error ?? "Failed to load shared users");
        }

        setShares(data?.shares ?? []);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load shared users"
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadShares();
    return () => {
      cancelled = true;
    };
  }, [documentId]);

  async function handleShareSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setFeedback(null);

    try {
      const response = await fetch(`/api/documents/${documentId}/shares`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = (await response.json().catch(() => null)) as {
        share?: SharedUser;
        error?: string;
      } | null;

      if (!response.ok || !data?.share) {
        throw new Error(data?.error ?? "Failed to share document");
      }

      const addedShare = data.share;
      setShares((prev) => [...prev, addedShare]);
      setEmail("");
      setFeedback(`Shared with ${addedShare.name} (${addedShare.email}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to share document");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRemove(userId: string) {
    setRemovingUserId(userId);
    setError(null);
    setFeedback(null);

    try {
      const response = await fetch(
        `/api/documents/${documentId}/shares/${userId}`,
        { method: "DELETE" }
      );
      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!response.ok) {
        throw new Error(data?.error ?? "Failed to remove access");
      }

      setShares((prev) => prev.filter((item) => item.userId !== userId));
      setFeedback("Access removed.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remove access");
    } finally {
      setRemovingUserId(null);
    }
  }

  return (
    <section
      aria-label="Share document"
      className="rounded-lg border border-slate-200 bg-white p-4 shadow-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900">
          Share document
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="rounded px-2 py-0.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700"
        >
          Close
        </button>
      </div>

      <form
        noValidate
        onSubmit={handleShareSubmit}
        className="mt-3 flex flex-col gap-2 sm:flex-row"
      >
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="bob@demo.com"
          aria-label="User email to share with"
          disabled={isSubmitting}
          className="flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-md bg-blue-600 px-3.5 py-1.5 text-sm font-medium text-white shadow-xs hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Sharing..." : "Share"}
        </button>
      </form>

      <p className="mt-1.5 text-xs text-slate-500">
        Demo users: alice@demo.com, bob@demo.com, aqeel@demo.com
      </p>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-700"
        >
          {error}
        </p>
      )}

      {feedback && !error && (
        <p className="mt-3 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs text-emerald-700">
          {feedback}
        </p>
      )}

      <div className="mt-4 border-t border-slate-100 pt-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          People with access
        </h3>

        {isLoading ? (
          <p className="mt-2 text-xs text-slate-500">Loading...</p>
        ) : shares.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">
            Not shared with anyone yet.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-slate-100">
            {shares.map((share) => (
              <li
                key={share.userId}
                className="flex items-center justify-between gap-3 py-2 text-sm"
              >
                <div className="min-w-0">
                  <span className="font-medium text-slate-800">
                    {share.name}
                  </span>{" "}
                  <span className="text-xs text-slate-500">
                    ({share.email})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemove(share.userId)}
                  disabled={removingUserId === share.userId}
                  className="shrink-0 rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {removingUserId === share.userId ? "Removing..." : "Remove"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

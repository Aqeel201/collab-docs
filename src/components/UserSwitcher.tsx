"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export interface SwitcherUser {
  id: string;
  name: string;
  email: string;
}

interface UserSwitcherProps {
  users: SwitcherUser[];
  currentUserId: string | null;
}

export function UserSwitcher({ users, currentUserId }: UserSwitcherProps) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string>(currentUserId ?? "");
  const [isSwitching, setIsSwitching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedId(currentUserId ?? "");
  }, [currentUserId]);

  if (users.length === 0) {
    return (
      <span className="rounded-md bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-200">
        No seeded users
      </span>
    );
  }

  async function handleChange(nextUserId: string) {
    const previousId = selectedId;
    setSelectedId(nextUserId);
    setIsSwitching(true);
    setError(null);

    try {
      const response = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: nextUserId }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error ?? "Failed to switch user");
      }

      router.refresh();
    } catch (err) {
      setSelectedId(previousId);
      setError(err instanceof Error ? err.message : "Failed to switch user");
    } finally {
      setIsSwitching(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        <label
          htmlFor="user-switcher"
          className="text-xs font-medium text-slate-500"
        >
          Active user
        </label>
        <select
          id="user-switcher"
          value={selectedId}
          disabled={isSwitching}
          onChange={(event) => handleChange(event.target.value)}
          className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 shadow-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name} ({user.email})
            </option>
          ))}
        </select>
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

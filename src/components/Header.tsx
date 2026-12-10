import Link from "next/link";
import { getAllUsers, getCurrentUser } from "@/lib/auth";
import { UserSwitcher } from "@/components/UserSwitcher";

export async function Header() {
  const [users, currentUser] = await Promise.all([
    getAllUsers(),
    getCurrentUser(),
  ]);

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <Link
          href="/"
          className="text-lg font-semibold tracking-tight text-slate-900 hover:text-blue-600"
        >
          CollabDocs
        </Link>
        <UserSwitcher
          users={users.map(({ id, name, email }) => ({ id, name, email }))}
          currentUserId={currentUser?.id ?? null}
        />
      </div>
    </header>
  );
}

import { getCurrentUser } from "@/lib/auth";

export default async function HomePage() {
  const currentUser = await getCurrentUser();

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
      <h1 className="text-xl font-semibold text-slate-900">
        Step 1: Project Setup &amp; User Switcher
      </h1>

      {currentUser ? (
        <div className="mt-4 space-y-2 text-sm text-slate-700">
          <p>
            Signed in as{" "}
            <span className="font-semibold text-slate-900">
              {currentUser.name}
            </span>{" "}
            (<span className="font-mono">{currentUser.email}</span>)
          </p>
          <p className="text-xs text-slate-500">
            User ID: <span className="font-mono">{currentUser.id}</span>
          </p>
          <p className="pt-2 text-slate-600">
            Use the <span className="font-medium">Active user</span> dropdown in
            the header to switch users, then refresh the page to confirm the
            cookie persists.
          </p>
        </div>
      ) : (
        <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          No seeded users found in the database. Push the Prisma schema and run{" "}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
            npm run db:seed
          </code>{" "}
          to seed the 3 demo users.
        </div>
      )}
    </section>
  );
}

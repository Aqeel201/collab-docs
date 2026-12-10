import Link from "next/link";
import { DashboardActions } from "@/components/DashboardActions";
import { getCurrentUser } from "@/lib/auth";
import { listDocumentsForUser } from "@/lib/documents";

function formatUpdatedAt(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default async function HomePage() {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return (
      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
        <h1 className="text-xl font-semibold text-slate-900">Documents</h1>
        <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          No seeded users found in the database. Push the Prisma schema and run{" "}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
            npm run db:seed
          </code>{" "}
          to seed the 3 demo users.
        </div>
      </section>
    );
  }

  const { owned, shared } = await listDocumentsForUser(currentUser.id);

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Documents
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Signed in as {currentUser.name} ({currentUser.email})
          </p>
        </div>
        <DashboardActions />
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          My documents
        </h2>
        {owned.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
            No documents yet. Create a new document or import a .txt / .md
            file.
          </div>
        ) : (
          <ul className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
            {owned.map((doc) => (
              <li key={doc.id}>
                <Link
                  href={`/docs/${doc.id}`}
                  className="flex items-center justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-slate-50"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="truncate font-medium text-slate-900">
                      {doc.title}
                    </span>
                    <span className="shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-200">
                      Owner
                    </span>
                  </div>
                  <span className="shrink-0 text-xs text-slate-500">
                    Updated {formatUpdatedAt(doc.updatedAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Shared with me
        </h2>
        {shared.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
            No documents have been shared with you yet.
          </div>
        ) : (
          <ul className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
            {shared.map((doc) => (
              <li key={doc.id}>
                <Link
                  href={`/docs/${doc.id}`}
                  className="flex items-center justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-slate-50"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-medium text-slate-900">
                        {doc.title}
                      </p>
                      <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-inset ring-slate-200">
                        Shared with you by {doc.owner.name}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Owner email: {doc.owner.email}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-slate-500">
                    Updated {formatUpdatedAt(doc.updatedAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

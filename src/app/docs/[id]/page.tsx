import Link from "next/link";
import { notFound } from "next/navigation";
import { DocumentEditor } from "@/components/DocumentEditor";
import { canAccess, isOwner } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { getDocumentWithAccess } from "@/lib/documents";

interface DocumentPageProps {
  params: Promise<{ id: string }>;
}

export default async function DocumentPage({ params }: DocumentPageProps) {
  const { id } = await params;
  const [currentUser, doc] = await Promise.all([
    getCurrentUser(),
    getDocumentWithAccess(id),
  ]);

  if (!doc) {
    notFound();
  }

  if (!currentUser || !canAccess(currentUser.id, doc, doc.shares)) {
    return (
      <section className="rounded-lg border border-red-200 bg-white p-6 shadow-xs">
        <h1 className="text-xl font-semibold text-slate-900">Access denied</h1>
        <p className="mt-2 text-sm text-slate-600">
          You do not have permission to view or edit this document.
        </p>
        <Link
          href="/"
          className="mt-4 inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Back to documents
        </Link>
      </section>
    );
  }

  return (
    <DocumentEditor
      key={doc.id}
      initialDocument={{
        id: doc.id,
        title: doc.title,
        content: doc.content,
        updatedAt: doc.updatedAt.toISOString(),
        isOwner: isOwner(currentUser.id, doc),
        owner: doc.owner,
      }}
    />
  );
}

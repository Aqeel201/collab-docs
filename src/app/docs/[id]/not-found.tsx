import Link from "next/link";

export default function DocumentNotFound() {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
      <h1 className="text-xl font-semibold text-slate-900">
        Document not found
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        This document does not exist or may have been deleted.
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

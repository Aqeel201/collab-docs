import { prisma } from "@/lib/prisma";

export const DEFAULT_DOCUMENT_TITLE = "Untitled document";
export const MAX_TITLE_LENGTH = 120;
export const MAX_IMPORT_FILE_BYTES = 1024 * 1024; // 1 MB

export const EMPTY_TIPTAP_DOC = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

export type TitleValidationResult =
  | { ok: true; title: string }
  | { ok: false; error: string };

/** Validates and normalizes a document title (1-120 characters after trimming). */
export function validateTitle(raw: unknown): TitleValidationResult {
  if (typeof raw !== "string") {
    return { ok: false, error: "Title must be a string." };
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { ok: false, error: "Title must be at least 1 character." };
  }
  if (trimmed.length > MAX_TITLE_LENGTH) {
    return {
      ok: false,
      error: `Title must be ${MAX_TITLE_LENGTH} characters or fewer.`,
    };
  }
  return { ok: true, title: trimmed };
}

/** Checks that a value is a minimal valid TipTap document JSON object. */
export function isTipTapDocJson(
  value: unknown
): value is { type: "doc"; content?: unknown[] } {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  if (record.type !== "doc") {
    return false;
  }
  if (record.content !== undefined && !Array.isArray(record.content)) {
    return false;
  }
  return true;
}

const DISALLOWED_MIME_PREFIXES = ["image/", "video/", "audio/"];
const DISALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/zip",
  "application/x-zip-compressed",
  "application/gzip",
  "application/x-tar",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export type ImportFileValidationResult =
  | { ok: true; ext: ".txt" | ".md" }
  | { ok: false; error: string };

/** Validates an uploaded file for .txt/.md extension, safe MIME type, and 1 MB max size. */
export function validateImportFile(file: File): ImportFileValidationResult {
  const lowerName = file.name.trim().toLowerCase();
  let ext: ".txt" | ".md" | null = null;
  if (lowerName.endsWith(".txt")) {
    ext = ".txt";
  } else if (lowerName.endsWith(".md")) {
    ext = ".md";
  }

  if (!ext) {
    return {
      ok: false,
      error: "Unsupported file type. Only .txt and .md files are allowed.",
    };
  }

  const mime = (file.type || "").toLowerCase().trim();
  if (
    mime &&
    (DISALLOWED_MIME_PREFIXES.some((prefix) => mime.startsWith(prefix)) ||
      DISALLOWED_MIME_TYPES.has(mime))
  ) {
    return {
      ok: false,
      error: "Unsupported file type. Only .txt and .md files are allowed.",
    };
  }

  if (file.size > MAX_IMPORT_FILE_BYTES) {
    return {
      ok: false,
      error: "File exceeds the 1 MB maximum size limit.",
    };
  }

  return { ok: true, ext };
}

/** Derives a safe document title (1-120 chars) from an uploaded filename. */
export function titleFromFilename(filename: string): string {
  const baseName = filename.split(/[/\\]/).pop() ?? "";
  const withoutExt = baseName.replace(/\.[^.]+$/, "").trim();
  if (!withoutExt) {
    return DEFAULT_DOCUMENT_TITLE;
  }
  return withoutExt.slice(0, MAX_TITLE_LENGTH).trim() || DEFAULT_DOCUMENT_TITLE;
}

const documentSummarySelect = {
  id: true,
  title: true,
  ownerId: true,
  createdAt: true,
  updatedAt: true,
  owner: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
} as const;

/** Lists documents owned by and shared with the given user, sorted by updatedAt desc. */
export async function listDocumentsForUser(userId: string) {
  const [owned, shared] = await Promise.all([
    prisma.document.findMany({
      where: { ownerId: userId },
      orderBy: { updatedAt: "desc" },
      select: documentSummarySelect,
    }),
    prisma.document.findMany({
      where: {
        ownerId: { not: userId },
        shares: { some: { userId } },
      },
      orderBy: { updatedAt: "desc" },
      select: documentSummarySelect,
    }),
  ]);

  return { owned, shared };
}

/** Loads a document with owner details and share userIds for access checks. */
export async function getDocumentWithAccess(id: string) {
  return prisma.document.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      content: true,
      ownerId: true,
      createdAt: true,
      updatedAt: true,
      owner: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      shares: {
        select: {
          userId: true,
        },
      },
    },
  });
}

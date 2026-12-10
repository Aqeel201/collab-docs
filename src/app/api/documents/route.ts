import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import {
  DEFAULT_DOCUMENT_TITLE,
  EMPTY_TIPTAP_DOC,
  isTipTapDocJson,
  listDocumentsForUser,
  validateTitle,
} from "@/lib/documents";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json(
        { error: "No active user found" },
        { status: 401 }
      );
    }

    const documents = await listDocumentsForUser(currentUser.id);
    return NextResponse.json(documents);
  } catch (error) {
    console.error("Failed to list documents:", error);
    return NextResponse.json(
      { error: "Failed to list documents" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json(
        { error: "No active user found" },
        { status: 401 }
      );
    }

    let body: Record<string, unknown> = {};
    const rawBody = await request.text();
    if (rawBody.trim().length > 0) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(rawBody);
      } catch {
        return NextResponse.json(
          { error: "Invalid JSON body" },
          { status: 400 }
        );
      }
      if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
        return NextResponse.json(
          { error: "Request body must be a JSON object" },
          { status: 400 }
        );
      }
      body = parsed as Record<string, unknown>;
    }

    let title = DEFAULT_DOCUMENT_TITLE;
    if (body.title !== undefined) {
      const titleResult = validateTitle(body.title);
      if (!titleResult.ok) {
        return NextResponse.json({ error: titleResult.error }, { status: 400 });
      }
      title = titleResult.title;
    }

    let content: Prisma.InputJsonValue =
      EMPTY_TIPTAP_DOC as Prisma.InputJsonValue;
    if (body.content !== undefined) {
      if (!isTipTapDocJson(body.content)) {
        return NextResponse.json(
          { error: "Invalid TipTap document content" },
          { status: 400 }
        );
      }
      content = body.content as Prisma.InputJsonValue;
    }

    const document = await prisma.document.create({
      data: {
        title,
        content,
        ownerId: currentUser.id,
      },
      select: {
        id: true,
        title: true,
        content: true,
        ownerId: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({ document }, { status: 201 });
  } catch (error) {
    console.error("Failed to create document:", error);
    return NextResponse.json(
      { error: "Failed to create document" },
      { status: 500 }
    );
  }
}

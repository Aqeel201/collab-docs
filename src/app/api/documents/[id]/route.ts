import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { canAccess, isOwner } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import {
  getDocumentWithAccess,
  isTipTapDocJson,
  validateTitle,
} from "@/lib/documents";
import { prisma } from "@/lib/prisma";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json(
        { error: "No active user found" },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const doc = await getDocumentWithAccess(id);
    if (!doc) {
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 }
      );
    }

    if (!canAccess(currentUser.id, doc, doc.shares)) {
      return NextResponse.json(
        { error: "You do not have access to this document" },
        { status: 403 }
      );
    }

    return NextResponse.json({
      document: {
        id: doc.id,
        title: doc.title,
        content: doc.content,
        ownerId: doc.ownerId,
        owner: doc.owner,
        createdAt: doc.createdAt,
        updatedAt: doc.updatedAt,
        isOwner: isOwner(currentUser.id, doc),
      },
    });
  } catch (error) {
    console.error("Failed to load document:", error);
    return NextResponse.json(
      { error: "Failed to load document" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json(
        { error: "No active user found" },
        { status: 401 }
      );
    }

    let parsed: unknown;
    try {
      parsed = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    if (
      parsed === null ||
      typeof parsed !== "object" ||
      Array.isArray(parsed)
    ) {
      return NextResponse.json(
        { error: "Request body must be a JSON object" },
        { status: 400 }
      );
    }

    const body = parsed as Record<string, unknown>;
    const hasTitle = "title" in body;
    const hasContent = "content" in body;

    if (!hasTitle && !hasContent) {
      return NextResponse.json(
        { error: "Provide title or content to update" },
        { status: 400 }
      );
    }

    const data: Prisma.DocumentUpdateInput = {};

    if (hasTitle) {
      const titleResult = validateTitle(body.title);
      if (!titleResult.ok) {
        return NextResponse.json({ error: titleResult.error }, { status: 400 });
      }
      data.title = titleResult.title;
    }

    if (hasContent) {
      if (!isTipTapDocJson(body.content)) {
        return NextResponse.json(
          { error: "Invalid TipTap document content" },
          { status: 400 }
        );
      }
      data.content = body.content as Prisma.InputJsonValue;
    }

    const { id } = await context.params;
    const doc = await getDocumentWithAccess(id);
    if (!doc) {
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 }
      );
    }

    if (!canAccess(currentUser.id, doc, doc.shares)) {
      return NextResponse.json(
        { error: "You do not have access to this document" },
        { status: 403 }
      );
    }

    const updated = await prisma.document.update({
      where: { id },
      data,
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
      },
    });

    return NextResponse.json({
      document: {
        ...updated,
        isOwner: isOwner(currentUser.id, updated),
      },
    });
  } catch (error) {
    console.error("Failed to update document:", error);
    return NextResponse.json(
      { error: "Failed to update document" },
      { status: 500 }
    );
  }
}

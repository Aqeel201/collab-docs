import { NextRequest, NextResponse } from "next/server";
import { isOwner } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteContext {
  params: Promise<{ id: string; userId: string }>;
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json(
        { error: "No active user found" },
        { status: 401 }
      );
    }

    const { id, userId } = await context.params;
    const doc = await prisma.document.findUnique({
      where: { id },
      select: { id: true, ownerId: true },
    });

    if (!doc) {
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 }
      );
    }

    if (!isOwner(currentUser.id, doc)) {
      return NextResponse.json(
        { error: "Only the document owner can remove access" },
        { status: 403 }
      );
    }

    const existing = await prisma.documentShare.findUnique({
      where: {
        documentId_userId: {
          documentId: id,
          userId,
        },
      },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Share not found" },
        { status: 404 }
      );
    }

    await prisma.documentShare.delete({
      where: { id: existing.id },
    });

    return NextResponse.json({ removedUserId: userId });
  } catch (error) {
    console.error("Failed to remove document share:", error);
    return NextResponse.json(
      { error: "Failed to remove document share" },
      { status: 500 }
    );
  }
}

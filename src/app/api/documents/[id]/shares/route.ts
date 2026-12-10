import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { isOwner } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
        { error: "Only the document owner can view shares" },
        { status: 403 }
      );
    }

    const rows = await prisma.documentShare.findMany({
      where: { documentId: id },
      orderBy: { createdAt: "asc" },
      select: {
        userId: true,
        createdAt: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return NextResponse.json({
      shares: rows.map((row) => ({
        userId: row.userId,
        name: row.user.name,
        email: row.user.email,
        createdAt: row.createdAt,
      })),
    });
  } catch (error) {
    console.error("Failed to list document shares:", error);
    return NextResponse.json(
      { error: "Failed to list document shares" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json(
        { error: "No active user found" },
        { status: 401 }
      );
    }

    const { id } = await context.params;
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
        { error: "Only the document owner can share this document" },
        { status: 403 }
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

    const rawEmail = (parsed as Record<string, unknown>).email;
    const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";

    if (!email || !EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address" },
        { status: 400 }
      );
    }

    const targetUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true },
    });

    if (!targetUser) {
      return NextResponse.json(
        { error: "No user found with that email" },
        { status: 404 }
      );
    }

    if (targetUser.id === currentUser.id) {
      return NextResponse.json(
        { error: "You cannot share a document with yourself" },
        { status: 400 }
      );
    }

    const existing = await prisma.documentShare.findUnique({
      where: {
        documentId_userId: {
          documentId: id,
          userId: targetUser.id,
        },
      },
      select: { id: true },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Document is already shared with this user" },
        { status: 409 }
      );
    }

    const created = await prisma.documentShare.create({
      data: {
        documentId: id,
        userId: targetUser.id,
      },
      select: {
        userId: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        share: {
          userId: created.userId,
          name: targetUser.name,
          email: targetUser.email,
          createdAt: created.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Document is already shared with this user" },
        { status: 409 }
      );
    }
    console.error("Failed to share document:", error);
    return NextResponse.json(
      { error: "Failed to share document" },
      { status: 500 }
    );
  }
}

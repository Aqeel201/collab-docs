import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import {
  MAX_IMPORT_FILE_BYTES,
  titleFromFilename,
  validateImportFile,
} from "@/lib/documents";
import {
  convertMarkdownToTipTapJson,
  convertPlainTextToTipTapJson,
} from "@/lib/import-converter";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json(
        { error: "No active user found" },
        { status: 401 }
      );
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { error: "Request must be multipart/form-data" },
        { status: 400 }
      );
    }

    const fileEntry = formData.get("file");
    if (!(fileEntry instanceof File)) {
      return NextResponse.json(
        { error: "No file uploaded. Please select a .txt or .md file." },
        { status: 400 }
      );
    }

    const validation = validateImportFile(fileEntry);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const text = await fileEntry.text();
    if (Buffer.byteLength(text, "utf8") > MAX_IMPORT_FILE_BYTES) {
      return NextResponse.json(
        { error: "File exceeds the 1 MB maximum size limit." },
        { status: 400 }
      );
    }

    const content =
      validation.ext === ".md"
        ? convertMarkdownToTipTapJson(text)
        : convertPlainTextToTipTapJson(text);

    const title = titleFromFilename(fileEntry.name);

    const document = await prisma.document.create({
      data: {
        title,
        content: content as Prisma.InputJsonValue,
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
    console.error("Failed to import document:", error);
    return NextResponse.json(
      { error: "Failed to import document" },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { getAllUsers, getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const [users, currentUser] = await Promise.all([
      getAllUsers(),
      getCurrentUser(),
    ]);
    return NextResponse.json({ users, currentUser });
  } catch (error) {
    console.error("Failed to load users:", error);
    return NextResponse.json(
      { error: "Failed to load users" },
      { status: 500 }
    );
  }
}

import { cookies } from "next/headers";
import type { User } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const USER_COOKIE_NAME = "collab_docs_user_id";

/** Returns all seeded users sorted alphabetically by email. */
export async function getAllUsers(): Promise<User[]> {
  return prisma.user.findMany({
    orderBy: { email: "asc" },
  });
}

/**
 * Resolves the active user from the session cookie, falling back to the
 * first seeded user if the cookie is missing or references an unknown user.
 */
export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const userId = cookieStore.get(USER_COOKIE_NAME)?.value;

  if (userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });
    if (user) {
      return user;
    }
  }

  return prisma.user.findFirst({
    orderBy: { email: "asc" },
  });
}

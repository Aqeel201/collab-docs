export interface AccessibleDocument {
  ownerId: string;
}

export interface DocumentShareLike {
  userId: string;
}

/** Returns true if the given user owns the document. */
export function isOwner(
  userId: string | null | undefined,
  doc: AccessibleDocument | null | undefined
): boolean {
  if (!userId || !doc) {
    return false;
  }
  return doc.ownerId === userId;
}

/**
 * Returns true if the user owns the document or has been granted a share.
 */
export function canAccess(
  userId: string | null | undefined,
  doc: AccessibleDocument | null | undefined,
  shares: readonly DocumentShareLike[] = []
): boolean {
  if (!userId || !doc) {
    return false;
  }
  if (isOwner(userId, doc)) {
    return true;
  }
  return shares.some((share) => share.userId === userId);
}

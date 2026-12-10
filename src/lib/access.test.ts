import { describe, expect, it } from "vitest";
import { canAccess, isOwner } from "@/lib/access";

describe("access control", () => {
  const doc = { ownerId: "user-alice" };
  const sharesWithBob = [{ userId: "user-bob" }];

  it("allows the owner to access even with no shares", () => {
    expect(canAccess("user-alice", doc, [])).toBe(true);
  });

  it("allows a shared user to access the document", () => {
    expect(canAccess("user-bob", doc, sharesWithBob)).toBe(true);
  });

  it("denies a non-shared user access", () => {
    expect(canAccess("user-aqeel", doc, [])).toBe(false);
    expect(canAccess("user-aqeel", doc, sharesWithBob)).toBe(false);
  });

  it("denies access when user or document is missing", () => {
    expect(canAccess(null, doc, sharesWithBob)).toBe(false);
    expect(canAccess(undefined, doc, sharesWithBob)).toBe(false);
    expect(canAccess("user-alice", null, sharesWithBob)).toBe(false);
  });

  it("returns true for isOwner only for the document owner", () => {
    expect(isOwner("user-alice", doc)).toBe(true);
    expect(isOwner("user-bob", doc)).toBe(false);
    expect(isOwner("user-aqeel", doc)).toBe(false);
    expect(isOwner(null, doc)).toBe(false);
    expect(isOwner("user-alice", null)).toBe(false);
  });
});

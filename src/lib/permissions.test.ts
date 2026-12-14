import { describe, expect, it } from "vitest";

import { canEditContent, canManageOwnedContent } from "./permissions";

describe("canEditContent", () => {
  it("allows every authenticated user regardless of their user ID", () => {
    expect(canEditContent({ user: { id: "original-project-user" } })).toBe(true);
    expect(canEditContent({ user: { id: "new-remixed-project-user" } })).toBe(true);
  });

  it("does not allow editing without an authenticated session", () => {
    expect(canEditContent(null)).toBe(false);
  });
});

describe("canManageOwnedContent", () => {
  it("allows the owner to manage their own record", () => {
    expect(canManageOwnedContent({ user: { id: "owner-user" } }, "owner-user")).toBe(true);
  });

  it("denies access to another user's record", () => {
    expect(canManageOwnedContent({ user: { id: "other-user" } }, "owner-user")).toBe(false);
    expect(canManageOwnedContent(null, "owner-user")).toBe(false);
  });
});

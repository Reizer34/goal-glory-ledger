import { describe, expect, it } from "vitest";

import { canEditContent } from "./permissions";

describe("canEditContent", () => {
  it("allows every authenticated user regardless of their user ID", () => {
    expect(canEditContent({ user: { id: "original-project-user" } })).toBe(true);
    expect(canEditContent({ user: { id: "new-remixed-project-user" } })).toBe(true);
  });

  it("does not allow editing without an authenticated session", () => {
    expect(canEditContent(null)).toBe(false);
  });
});

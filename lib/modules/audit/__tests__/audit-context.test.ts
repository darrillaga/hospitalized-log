import { describe, it, expect } from "vitest";
import {
  runWithAuditContext,
  getAuditContext,
  AuditContext,
} from "../services/audit-context.service";

describe("audit-context.service", () => {
  it("returns undefined when no context is set", () => {
    expect(getAuditContext()).toBeUndefined();
  });

  it("provides context within runWithAuditContext", () => {
    const ctx: AuditContext = {
      userId: "user-1",
      userEmail: "test@test.com",
      source: "COMMAND" as any,
    };

    runWithAuditContext(ctx, () => {
      expect(getAuditContext()).toEqual(ctx);
    });
  });

  it("returns the callback result", () => {
    const ctx: AuditContext = { userId: null, userEmail: null, source: "SYSTEM" as any };
    const result = runWithAuditContext(ctx, () => 42);
    expect(result).toBe(42);
  });

  it("context is not available outside runWithAuditContext", () => {
    const ctx: AuditContext = { userId: "user-1", userEmail: null, source: "API" as any };
    runWithAuditContext(ctx, () => {});
    expect(getAuditContext()).toBeUndefined();
  });
});

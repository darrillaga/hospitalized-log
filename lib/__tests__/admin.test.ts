import { describe, it, expect } from "vitest";
import { isAdmin, isPremiumEmail, ADMIN_EMAILS, PREMIUM_EMAILS } from "../admin";

describe("admin", () => {
  describe("isAdmin", () => {
    it("returns true for admin email", () => {
      expect(isAdmin("damian.arrillaga@gmail.com")).toBe(true);
    });

    it("returns true for admin email case-insensitive", () => {
      expect(isAdmin("DAMIAN.ARRILLAGA@GMAIL.COM")).toBe(true);
    });

    it("returns false for non-admin email", () => {
      expect(isAdmin("random@example.com")).toBe(false);
    });

    it("returns false for null", () => {
      expect(isAdmin(null)).toBe(false);
    });

    it("returns false for undefined", () => {
      expect(isAdmin(undefined)).toBe(false);
    });

    it("returns false for empty string", () => {
      expect(isAdmin("")).toBe(false);
    });
  });

  describe("isPremiumEmail", () => {
    it("returns true for premium email", () => {
      expect(isPremiumEmail("damian.arrillaga@gmail.com")).toBe(true);
    });

    it("returns true for premium email case-insensitive", () => {
      expect(isPremiumEmail("DAMIAN.ARRILLAGA@GMAIL.COM")).toBe(true);
    });

    it("returns false for non-premium email", () => {
      expect(isPremiumEmail("random@example.com")).toBe(false);
    });

    it("returns false for null", () => {
      expect(isPremiumEmail(null)).toBe(false);
    });

    it("returns false for undefined", () => {
      expect(isPremiumEmail(undefined)).toBe(false);
    });
  });

  describe("exports", () => {
    it("exports ADMIN_EMAILS array", () => {
      expect(Array.isArray(ADMIN_EMAILS)).toBe(true);
      expect(ADMIN_EMAILS.length).toBeGreaterThan(0);
    });

    it("exports PREMIUM_EMAILS array", () => {
      expect(Array.isArray(PREMIUM_EMAILS)).toBe(true);
      expect(PREMIUM_EMAILS.length).toBeGreaterThan(0);
    });
  });
});

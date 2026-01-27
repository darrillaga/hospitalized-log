import { describe, it, expect } from "vitest";
import { cn } from "../utils";

describe("utils", () => {
  describe("cn", () => {
    it("merges class names", () => {
      expect(cn("foo", "bar")).toBe("foo bar");
    });

    it("handles conditional classes", () => {
      expect(cn("foo", false && "bar", "baz")).toBe("foo baz");
    });

    it("merges tailwind classes", () => {
      const result = cn("p-4", "p-2");
      expect(result).toBe("p-2");
    });

    it("handles empty input", () => {
      expect(cn()).toBe("");
    });

    it("handles undefined and null values", () => {
      expect(cn("foo", undefined, null, "bar")).toBe("foo bar");
    });
  });
});

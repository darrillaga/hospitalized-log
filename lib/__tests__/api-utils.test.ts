import { describe, it, expect, vi } from "vitest";
import {
  unauthorized,
  badRequest,
  notFound,
  forbidden,
  serverError,
} from "../api-utils";

describe("api-utils", () => {
  describe("response helpers", () => {
    it("unauthorized returns 401", () => {
      const response = unauthorized();
      expect(response.status).toBe(401);
    });

    it("badRequest returns 400 with message", () => {
      const response = badRequest("Invalid input");
      expect(response.status).toBe(400);
    });

    it("notFound returns 404", () => {
      const response = notFound("Resource not found");
      expect(response.status).toBe(404);
    });

    it("notFound returns 404 with default message", () => {
      const response = notFound();
      expect(response.status).toBe(404);
    });

    it("forbidden returns 403", () => {
      const response = forbidden("Access denied");
      expect(response.status).toBe(403);
    });

    it("forbidden returns 403 with default message", () => {
      const response = forbidden();
      expect(response.status).toBe(403);
    });

    it("serverError returns 500", () => {
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      const response = serverError("Something went wrong");
      expect(response.status).toBe(500);
      consoleSpy.mockRestore();
    });

    it("serverError returns 500 with default message", () => {
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      const response = serverError();
      expect(response.status).toBe(500);
      consoleSpy.mockRestore();
    });
  });
});

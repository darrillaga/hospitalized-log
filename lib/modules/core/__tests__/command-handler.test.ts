import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { z, ZodError, ZodIssue } from "zod";
import { handleCommand, handleCommandWithParams } from "../handlers/command-handler";
import { AppError, ForbiddenError, NotFoundError } from "../errors";

vi.mock("@/lib/api-utils", () => ({
  getAuthenticatedUser: vi.fn(),
  validatePatientAccess: vi.fn(),
}));

import { getAuthenticatedUser, validatePatientAccess } from "@/lib/api-utils";

const testSchema = z.object({
  name: z.string().min(1),
  patientId: z.string().optional(),
});

function makeRequest(opts: {
  method?: string;
  body?: Record<string, unknown>;
  searchParams?: Record<string, string>;
}): NextRequest {
  const url = new URL("http://localhost/api/test");
  if (opts.searchParams) {
    for (const [k, v] of Object.entries(opts.searchParams)) {
      url.searchParams.set(k, v);
    }
  }
  const req = new NextRequest(url, { method: opts.method ?? "POST" });
  if (opts.body) {
    vi.spyOn(req, "json").mockResolvedValue(opts.body);
  }
  return req;
}

const mockUser = {
  id: "user-1",
  email: "test@test.com",
  name: "Test",
  image: null,
  role: "USER" as const,
  emailVerified: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("handleCommand", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when auth required and no user", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(null);

    const handler = vi.fn();
    const res = await handleCommand(makeRequest({ body: { name: "test" } }), {
      schema: testSchema,
      handler,
    });

    expect(res.status).toBe(401);
    expect(handler).not.toHaveBeenCalled();
  });

  it("parses input from body", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(mockUser);
    const handler = vi.fn().mockResolvedValue({ ok: true });

    const res = await handleCommand(makeRequest({ body: { name: "hello" } }), {
      schema: testSchema,
      handler,
    });

    expect(res.status).toBe(200);
    expect(handler).toHaveBeenCalledWith(
      { name: "hello" },
      expect.objectContaining({ user: expect.objectContaining({ id: "user-1" }) })
    );
  });

  it("parses input from query params on GET", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(mockUser);
    const handler = vi.fn().mockResolvedValue({ ok: true });

    const res = await handleCommand(
      makeRequest({ method: "GET", searchParams: { name: "fromQuery" } }),
      { schema: testSchema, handler }
    );

    expect(res.status).toBe(200);
    expect(handler).toHaveBeenCalledWith(
      expect.objectContaining({ name: "fromQuery" }),
      expect.anything()
    );
  });

  it("merges route params into input", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(mockUser);
    const handler = vi.fn().mockResolvedValue({ ok: true });

    await handleCommand(makeRequest({ body: {} }), {
      schema: testSchema,
      handler,
      routeParams: { name: "fromRoute" },
    });

    expect(handler).toHaveBeenCalledWith(
      expect.objectContaining({ name: "fromRoute" }),
      expect.anything()
    );
  });

  it("returns 400 on Zod validation failure", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(mockUser);
    const handler = vi.fn();

    const res = await handleCommand(makeRequest({ body: { name: "" } }), {
      schema: testSchema,
      handler,
    });

    expect(res.status).toBe(400);
    expect(handler).not.toHaveBeenCalled();
  });

  it("validates patient access when patientId present", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(mockUser);
    vi.mocked(validatePatientAccess).mockResolvedValue({
      id: "up-1",
      userId: "user-1",
      patientId: "pat-1",
      role: "OWNER",
      isPrimary: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      patient: { id: "pat-1", name: "P" } as never,
    });
    const handler = vi.fn().mockResolvedValue({ ok: true });

    await handleCommand(makeRequest({ body: { name: "test", patientId: "pat-1" } }), {
      schema: testSchema,
      handler,
    });

    expect(validatePatientAccess).toHaveBeenCalledWith("user-1", "pat-1", undefined);
    expect(handler).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        patientAccess: expect.objectContaining({ patientId: "pat-1", role: "OWNER" }),
      })
    );
  });

  it("returns 403 when patient access denied", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(mockUser);
    vi.mocked(validatePatientAccess).mockResolvedValue(null);
    const handler = vi.fn();

    const res = await handleCommand(makeRequest({ body: { name: "test", patientId: "pat-1" } }), {
      schema: testSchema,
      handler,
    });

    expect(res.status).toBe(403);
    expect(handler).not.toHaveBeenCalled();
  });

  it("uses custom success status", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(mockUser);
    const handler = vi.fn().mockResolvedValue({ created: true });

    const res = await handleCommand(makeRequest({ body: { name: "test" } }), {
      schema: testSchema,
      handler,
      successStatus: 201,
    });

    expect(res.status).toBe(201);
  });

  it("skips auth when requireAuth=false", async () => {
    const handler = vi.fn().mockResolvedValue({ ok: true });

    const res = await handleCommand(makeRequest({ body: { name: "test" } }), {
      schema: testSchema,
      handler,
      requireAuth: false,
    });

    expect(res.status).toBe(200);
    expect(getAuthenticatedUser).not.toHaveBeenCalled();
    expect(handler).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ user: null })
    );
  });

  it("handles AppError with correct status", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(mockUser);
    const handler = vi.fn().mockRejectedValue(new NotFoundError("Gone"));

    const res = await handleCommand(makeRequest({ body: { name: "test" } }), {
      schema: testSchema,
      handler,
    });

    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error).toBe("Gone");
  });

  it("handles request.json() failure gracefully", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(mockUser);
    const handler = vi.fn().mockResolvedValue({ ok: true });

    // Create request where json() rejects
    const url = new URL("http://localhost/api/test");
    url.searchParams.set("name", "from-query");
    const req = new NextRequest(url, { method: "POST" });
    vi.spyOn(req, "json").mockRejectedValue(new Error("Invalid JSON"));

    const res = await handleCommand(req, {
      schema: testSchema,
      handler,
    });

    expect(res.status).toBe(200);
    // Should still work - falls back to empty object from catch(() => ({}))
    const body = await res.json();
    expect(body.ok).toBe(true);
  });

  it("uses fallback message when ZodError has no issues", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(mockUser);
    const handler = vi.fn().mockRejectedValue(new ZodError([]));

    const res = await handleCommand(makeRequest({ body: { name: "test" } }), {
      schema: testSchema,
      handler,
    });

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("Validation failed");
  });

  it("handles unknown errors as 500", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(mockUser);
    const handler = vi.fn().mockRejectedValue(new TypeError("oops"));
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const res = await handleCommand(makeRequest({ body: { name: "test" } }), {
      schema: testSchema,
      handler,
    });

    expect(res.status).toBe(500);
    consoleSpy.mockRestore();
  });
});

describe("handleCommandWithParams", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("resolves params and delegates to handleCommand", async () => {
    vi.mocked(getAuthenticatedUser).mockResolvedValue(mockUser);
    const handler = vi.fn().mockResolvedValue({ ok: true });

    const res = await handleCommandWithParams(
      makeRequest({ body: {} }),
      Promise.resolve({ name: "fromParams" }),
      { schema: testSchema, handler }
    );

    expect(res.status).toBe(200);
    expect(handler).toHaveBeenCalledWith(
      expect.objectContaining({ name: "fromParams" }),
      expect.anything()
    );
  });
});

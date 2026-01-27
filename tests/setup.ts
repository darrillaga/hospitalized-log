import { vi, beforeEach, afterEach } from "vitest";

// Mock Next.js modules before any imports
vi.mock("next/server", async () => {
  const actual = await vi.importActual("next/server");
  return {
    ...actual,
    NextResponse: class MockNextResponse extends Response {
      static json(data: unknown, init?: ResponseInit) {
        const body = JSON.stringify(data);
        return new Response(body, {
          ...init,
          headers: {
            "content-type": "application/json",
            ...(init?.headers || {}),
          },
        });
      }

      constructor(body?: BodyInit | null, init?: ResponseInit) {
        super(body, init);
      }
    },
  };
});

// Mock Prisma
vi.mock("@/lib/db", () => import("./__mocks__/prisma"));

// Mock next-auth
vi.mock("next-auth", () => import("./__mocks__/next-auth"));
vi.mock("next-auth/next", () => import("./__mocks__/next-auth"));
vi.mock("@/lib/auth/options", () => ({
  authOptions: {},
}));

// Mock OpenAI
vi.mock("openai", () => import("./__mocks__/openai"));

// Mock WhatsApp
vi.mock("@/lib/whatsapp", () => import("./__mocks__/whatsapp"));

// Reset mocks between tests
beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.clearAllMocks();
});

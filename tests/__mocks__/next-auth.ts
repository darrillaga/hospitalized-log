import { vi } from "vitest";

// Session state storage
interface MockSession {
  user: {
    id: string;
    email: string;
    name: string | null;
    image: string | null;
  } | null;
  expires: string;
}

let mockSessionState: MockSession | null = null;

/**
 * Set the mock session for authenticated tests
 */
export function setMockSession(config: {
  userId: string;
  email: string;
  name?: string;
  image?: string;
}) {
  mockSessionState = {
    user: {
      id: config.userId,
      email: config.email,
      name: config.name || "Test User",
      image: config.image || null,
    },
    expires: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  };
}

/**
 * Clear the mock session for unauthenticated tests
 */
export function clearMockSession() {
  mockSessionState = null;
}

/**
 * Get the current mock session state
 */
export function getMockSession() {
  return mockSessionState;
}

// Mock getServerSession
export const getServerSession = vi.fn().mockImplementation(async () => {
  return mockSessionState;
});

// Mock useSession hook (client-side)
export const useSession = vi.fn().mockImplementation(() => ({
  data: mockSessionState,
  status: mockSessionState ? "authenticated" : "unauthenticated",
  update: vi.fn(),
}));

// Mock signIn
export const signIn = vi.fn().mockResolvedValue({ ok: true });

// Mock signOut
export const signOut = vi.fn().mockResolvedValue({ url: "/" });

// Mock SessionProvider
export const SessionProvider = vi.fn().mockImplementation(({ children }) => children);

// Default export for next-auth
export default {
  getServerSession,
  useSession,
  signIn,
  signOut,
  SessionProvider,
};

import { NextRequest } from "next/server";

/**
 * Configuration for creating a test request
 */
interface TestRequestConfig {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: Record<string, unknown> | string | null;
  searchParams?: Record<string, string>;
  headers?: Record<string, string>;
}

/**
 * Creates a NextRequest-like object for testing API routes
 * This creates a proper NextRequest with nextUrl property
 */
export function createTestRequest(
  path: string,
  config: TestRequestConfig = {}
): NextRequest {
  const { method = "GET", body, searchParams, headers = {} } = config;

  // Build URL with search params
  const url = new URL(path, "http://localhost:3000");
  if (searchParams) {
    Object.entries(searchParams).forEach(([key, value]) => {
      url.searchParams.set(key, value);
    });
  }

  // Build request init
  const requestInit: RequestInit = {
    method,
    headers: {
      "content-type": "application/json",
      ...headers,
    },
  };

  // Add body for non-GET requests
  if (body !== null && body !== undefined && method !== "GET") {
    requestInit.body = typeof body === "string" ? body : JSON.stringify(body);
  }

  // Create NextRequest which has nextUrl property
  return new NextRequest(url.toString(), requestInit);
}

/**
 * Helper to parse response JSON
 */
export async function parseResponse<T>(response: Response): Promise<T> {
  const text = await response.text();
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(`Failed to parse response: ${text}`);
  }
}

/**
 * Helper to assert response status and parse body
 */
export async function assertResponse<T>(
  response: Response,
  expectedStatus: number
): Promise<T> {
  if (response.status !== expectedStatus) {
    const body = await response.text();
    throw new Error(
      `Expected status ${expectedStatus}, got ${response.status}. Body: ${body}`
    );
  }
  return parseResponse<T>(response);
}

/**
 * Helper to create route context (params)
 */
export function createRouteContext<T extends Record<string, string>>(params: T) {
  return { params: Promise.resolve(params) };
}

/**
 * Helper for testing with patientId query param
 */
export function withPatientId(patientId: string, config: TestRequestConfig = {}): TestRequestConfig {
  return {
    ...config,
    searchParams: {
      ...config.searchParams,
      patientId,
    },
  };
}

/**
 * Helper for testing with pagination params
 */
export function withPagination(
  page: number,
  limit: number,
  config: TestRequestConfig = {}
): TestRequestConfig {
  return {
    ...config,
    searchParams: {
      ...config.searchParams,
      page: page.toString(),
      limit: limit.toString(),
    },
  };
}

/**
 * Helper for testing with authorization header
 */
export function withAuthHeader(
  token: string,
  config: TestRequestConfig = {}
): TestRequestConfig {
  return {
    ...config,
    headers: {
      ...config.headers,
      authorization: `Bearer ${token}`,
    },
  };
}

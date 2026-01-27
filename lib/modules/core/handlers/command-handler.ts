import { NextRequest, NextResponse } from "next/server";
import { ZodSchema, ZodError } from "zod";
import { PatientRole } from "@prisma/client";
import { getAuthenticatedUser, validatePatientAccess } from "@/lib/api-utils";
import { CommandContext, AuthenticatedUser, PatientAccess } from "../types/context";
import { AppError, UnauthorizedError, ForbiddenError } from "../errors";
import { runWithAuditContext, AuditContext } from "@/lib/modules/audit/services/audit-context.service";

interface CommandConfig<TInput, TOutput> {
  schema: ZodSchema<TInput>;
  requiredRole?: PatientRole;
  requireAuth?: boolean; // default: true
  handler: (input: TInput, context: CommandContext) => Promise<TOutput>;
  successStatus?: number; // default: 200
}

interface RouteCommandConfig<TInput, TOutput> extends CommandConfig<TInput, TOutput> {
  routeParams?: Record<string, string>;
}

/**
 * Main handler for API routes that executes commands with proper auth and validation
 */
export async function handleCommand<TInput, TOutput>(
  request: NextRequest,
  config: RouteCommandConfig<TInput, TOutput>
): Promise<NextResponse> {
  try {
    const requireAuth = config.requireAuth !== false;

    // 1. Auth check
    let user: AuthenticatedUser | null = null;
    if (requireAuth) {
      const dbUser = await getAuthenticatedUser();
      if (!dbUser) {
        throw new UnauthorizedError();
      }
      user = {
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
        image: dbUser.image,
        role: dbUser.role,
      };
    }

    // 2. Parse input (body + query params + route params)
    const body =
      request.method !== "GET" ? await request.json().catch(() => ({})) : {};
    const queryParams = Object.fromEntries(request.nextUrl.searchParams);
    const rawInput = { ...queryParams, ...config.routeParams, ...body };

    // 3. Validate input
    const input = config.schema.parse(rawInput);

    // 4. Patient access check (if patientId present in input)
    let patientAccess: PatientAccess | null = null;
    const patientId = (input as Record<string, unknown>).patientId as
      | string
      | undefined;
    if (patientId && user) {
      const access = await validatePatientAccess(
        user.id,
        patientId,
        config.requiredRole
      );
      if (!access) {
        throw new ForbiddenError("No access to this patient");
      }
      patientAccess = {
        patientId,
        role: access.role,
        isPrimary: access.isPrimary,
        patient: access.patient,
      };
    }

    // 5. Execute command (wrapped in audit context)
    const context: CommandContext = { user, patientAccess };
    const auditCtx: AuditContext = {
      userId: user?.id ?? null,
      userEmail: user?.email ?? null,
      source: "COMMAND",
      patientId: patientId ?? undefined,
      ipAddress: request.headers.get("x-forwarded-for") ?? request.headers.get("x-real-ip") ?? undefined,
      userAgent: request.headers.get("user-agent") ?? undefined,
      requestPath: request.nextUrl.pathname,
    };
    const result = await runWithAuditContext(auditCtx, () =>
      config.handler(input, context)
    );

    // 6. Success response
    return NextResponse.json(result, { status: config.successStatus ?? 200 });
  } catch (error) {
    return handleError(error);
  }
}

/**
 * Handler for routes with dynamic route params (e.g., /api/notes/[id])
 */
export async function handleCommandWithParams<TInput, TOutput>(
  request: NextRequest,
  params: Promise<Record<string, string>>,
  config: CommandConfig<TInput, TOutput>
): Promise<NextResponse> {
  const resolvedParams = await params;
  return handleCommand(request, { ...config, routeParams: resolvedParams });
}

/**
 * Standardized error response handler
 */
function handleError(error: unknown): NextResponse {
  // Zod validation errors
  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: error.issues[0]?.message ?? "Validation failed" },
      { status: 400 }
    );
  }

  // Application errors
  if (error instanceof AppError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.statusCode }
    );
  }

  // Unexpected errors
  console.error("Unhandled error:", error);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}

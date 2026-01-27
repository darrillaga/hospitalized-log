import { AuditAction } from "@prisma/client";
import { getAuditContext } from "./audit-context.service";

const SKIPPED_MODELS = new Set(["AuditLog", "Session", "Account", "VerificationToken"]);

const SENSITIVE_FIELDS = new Set([
  "access_token",
  "refresh_token",
  "id_token",
  "session_state",
  "sessionToken",
  "token",
  "password",
  "secret",
]);

function sanitize(data: unknown): unknown {
  if (data === null || data === undefined) return data;
  if (typeof data !== "object") return data;
  if (Array.isArray(data)) return data.map(sanitize);

  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
    if (SENSITIVE_FIELDS.has(key)) {
      result[key] = "[REDACTED]";
    } else if (typeof value === "object" && value !== null) {
      result[key] = sanitize(value);
    } else {
      result[key] = value;
    }
  }
  return result;
}

function extractPatientId(data: unknown): string | null {
  if (data && typeof data === "object" && "patientId" in data) {
    const pid = (data as Record<string, unknown>).patientId;
    if (typeof pid === "string") return pid;
  }
  return null;
}

export interface AuditLogEntry {
  action: AuditAction;
  entityType: string;
  entityId: string;
  dataBefore?: unknown;
  dataAfter?: unknown;
}

export function shouldSkipModel(model: string): boolean {
  return SKIPPED_MODELS.has(model);
}

/**
 * Fire-and-forget audit log writer.
 * Uses a lazy import of prismaBase to avoid circular dependency with lib/db.ts.
 */
export function writeAuditLog(entry: AuditLogEntry): void {
  const ctx = getAuditContext();

  const patientId =
    ctx?.patientId ?? extractPatientId(entry.dataAfter) ?? extractPatientId(entry.dataBefore);

  // Fire-and-forget: import prismaBase lazily to avoid circular dep
  import("@/lib/db")
    .then(({ prismaBase }) => {
      prismaBase.auditLog
        .create({
          data: {
            userId: ctx?.userId ?? null,
            userEmail: ctx?.userEmail ?? null,
            source: ctx?.source ?? "SYSTEM",
            action: entry.action,
            entityType: entry.entityType,
            entityId: entry.entityId,
            patientId: patientId ?? null,
            dataBefore: entry.dataBefore ? (sanitize(entry.dataBefore) as object) : undefined,
            dataAfter: entry.dataAfter ? (sanitize(entry.dataAfter) as object) : undefined,
            ipAddress: ctx?.ipAddress ?? null,
            userAgent: ctx?.userAgent ?? null,
            requestPath: ctx?.requestPath ?? null,
          },
        })
        .catch((err: unknown) => {
          console.error("Failed to write audit log:", err);
        });
    })
    .catch((err: unknown) => {
      console.error("Failed to import prismaBase for audit log:", err);
    });
}

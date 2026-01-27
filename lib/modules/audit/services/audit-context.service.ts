import { AsyncLocalStorage } from "async_hooks";
import { AuditSource } from "@prisma/client";

export interface AuditContext {
  userId: string | null;
  userEmail: string | null;
  source: AuditSource;
  patientId?: string;
  ipAddress?: string;
  userAgent?: string;
  requestPath?: string;
}

const auditStore = new AsyncLocalStorage<AuditContext>();

export function runWithAuditContext<T>(
  ctx: AuditContext,
  fn: () => T
): T {
  return auditStore.run(ctx, fn);
}

export function getAuditContext(): AuditContext | undefined {
  return auditStore.getStore();
}

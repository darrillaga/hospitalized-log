import { z } from "zod";
import { AuditAction, AuditSource } from "@prisma/client";

export const listAuditLogsSchema = z.object({
  patientId: z.string().min(1, "patientId is required"),
  entityType: z.string().optional(),
  action: z.nativeEnum(AuditAction).optional(),
  source: z.nativeEnum(AuditSource).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type ListAuditLogsInput = z.infer<typeof listAuditLogsSchema>;

export interface AuditLogOutput {
  id: string;
  timestamp: Date;
  userId: string | null;
  userEmail: string | null;
  source: AuditSource;
  action: AuditAction;
  entityType: string;
  entityId: string;
  patientId: string | null;
  dataBefore: unknown;
  dataAfter: unknown;
  ipAddress: string | null;
  userAgent: string | null;
  requestPath: string | null;
}

export interface ListAuditLogsOutput {
  logs: AuditLogOutput[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

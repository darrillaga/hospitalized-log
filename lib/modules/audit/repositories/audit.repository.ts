import { prisma } from "@/lib/db";
import { AuditAction, AuditSource, Prisma } from "@prisma/client";

export interface AuditLogFilters {
  userId?: string;
  entityType?: string;
  entityId?: string;
  patientId?: string;
  action?: AuditAction;
  source?: AuditSource;
  startDate?: Date;
  endDate?: Date;
  page?: number;
  limit?: number;
}

class AuditRepository {
  async create(data: Prisma.AuditLogUncheckedCreateInput) {
    return prisma.auditLog.create({ data });
  }

  async findMany(filters: AuditLogFilters) {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.AuditLogWhereInput = {};

    if (filters.userId) where.userId = filters.userId;
    if (filters.entityType) where.entityType = filters.entityType;
    if (filters.entityId) where.entityId = filters.entityId;
    if (filters.patientId) where.patientId = filters.patientId;
    if (filters.action) where.action = filters.action;
    if (filters.source) where.source = filters.source;

    if (filters.startDate || filters.endDate) {
      where.timestamp = {};
      if (filters.startDate) where.timestamp.gte = filters.startDate;
      if (filters.endDate) where.timestamp.lte = filters.endDate;
    }

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { timestamp: "desc" },
        skip,
        take: limit,
      }),
      prisma.auditLog.count({ where }),
    ]);

    return {
      logs,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}

export const auditRepository = new AuditRepository();

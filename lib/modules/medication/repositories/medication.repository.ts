import { prisma } from "@/lib/db";
import { Prisma } from "@prisma/client";

const medicationWithLogs = {
  include: {
    logs: {
      orderBy: { administeredAt: "desc" as const },
      take: 5,
      include: {
        administeredByUser: {
          select: { id: true, name: true },
        },
      },
    },
  },
} as const;

const medicationWithAllLogs = {
  include: {
    logs: {
      orderBy: { administeredAt: "desc" as const },
      include: {
        administeredByUser: {
          select: { id: true, name: true },
        },
      },
    },
  },
} as const;

const logWithUser = {
  include: {
    administeredByUser: {
      select: { id: true, name: true, image: true },
    },
  },
} as const;

class MedicationRepository {
  async findMany(filters: { patientId: string; activeOnly?: boolean }) {
    return prisma.medication.findMany({
      where: {
        patientId: filters.patientId,
        ...(filters.activeOnly && { active: true }),
      },
      orderBy: { createdAt: "desc" },
      ...medicationWithLogs,
    });
  }

  async findById(id: string) {
    return prisma.medication.findUnique({
      where: { id },
      ...medicationWithAllLogs,
    });
  }

  async create(data: Prisma.MedicationUncheckedCreateInput) {
    return prisma.medication.create({ data });
  }

  async update(id: string, data: Prisma.MedicationUpdateInput) {
    return prisma.medication.update({ where: { id }, data });
  }

  async delete(id: string) {
    return prisma.medication.delete({ where: { id } });
  }

  // Log methods
  async findLogs(medicationId: string) {
    return prisma.medicationLog.findMany({
      where: { medicationId },
      orderBy: { administeredAt: "desc" },
      ...logWithUser,
    });
  }

  async createLog(data: Prisma.MedicationLogUncheckedCreateInput) {
    return prisma.medicationLog.create({
      data,
      ...logWithUser,
    });
  }
}

export const medicationRepository = new MedicationRepository();

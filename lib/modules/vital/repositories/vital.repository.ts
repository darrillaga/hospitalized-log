import { prisma } from "@/lib/db";
import { Prisma, VitalSignType } from "@prisma/client";

const vitalWithUser = {
  include: {
    recordedByUser: {
      select: { id: true, name: true },
    },
  },
} as const;

class VitalRepository {
  async findMany(filters: { patientId: string; type?: string; take?: number }) {
    return prisma.vitalSign.findMany({
      where: {
        patientId: filters.patientId,
        ...(filters.type && { type: filters.type as VitalSignType }),
      },
      orderBy: { recordedAt: "desc" },
      take: filters.take,
      ...vitalWithUser,
    });
  }

  async create(data: Prisma.VitalSignUncheckedCreateInput) {
    return prisma.vitalSign.create({
      data,
      ...vitalWithUser,
    });
  }
}

export const vitalRepository = new VitalRepository();

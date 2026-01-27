import { prisma } from "@/lib/db";
import { Prisma } from "@prisma/client";

const roundWithCreator = {
  include: {
    createdBy: {
      select: { id: true, name: true, image: true },
    },
  },
} as const;

const roundWithCreatorAndPatient = {
  include: {
    createdBy: {
      select: { id: true, name: true, image: true },
    },
    patient: {
      select: { id: true, name: true },
    },
  },
} as const;

class RoundRepository {
  async findMany(filters: { patientId: string; type?: string }) {
    const now = new Date();
    const where: Prisma.MedicalRoundWhereInput = {
      patientId: filters.patientId,
    };

    if (filters.type === "past") {
      where.completedAt = { not: null };
    } else if (filters.type === "scheduled") {
      where.completedAt = null;
      where.scheduledAt = { gte: now };
    }

    return prisma.medicalRound.findMany({
      where,
      orderBy: [{ scheduledAt: "asc" }, { completedAt: "desc" }, { createdAt: "desc" }],
      ...roundWithCreator,
    });
  }

  async findById(id: string) {
    return prisma.medicalRound.findUnique({
      where: { id },
      ...roundWithCreatorAndPatient,
    });
  }

  async create(data: Prisma.MedicalRoundUncheckedCreateInput) {
    return prisma.medicalRound.create({
      data,
      ...roundWithCreator,
    });
  }

  async update(id: string, data: Prisma.MedicalRoundUpdateInput) {
    return prisma.medicalRound.update({
      where: { id },
      data,
      ...roundWithCreator,
    });
  }

  async delete(id: string) {
    return prisma.medicalRound.delete({ where: { id } });
  }
}

export const roundRepository = new RoundRepository();

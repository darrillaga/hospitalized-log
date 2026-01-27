import { prisma } from "@/lib/db";
import { Prisma } from "@prisma/client";

const visitorWithUser = {
  include: {
    loggedByUser: {
      select: { id: true, name: true },
    },
  },
} as const;

class VisitorRepository {
  async findMany(filters: { patientId: string; take?: number }) {
    return prisma.visitor.findMany({
      where: { patientId: filters.patientId },
      orderBy: { visitedAt: "desc" },
      take: filters.take,
      ...visitorWithUser,
    });
  }

  async findById(id: string) {
    return prisma.visitor.findUnique({
      where: { id },
    });
  }

  async create(data: Prisma.VisitorUncheckedCreateInput) {
    return prisma.visitor.create({
      data,
      ...visitorWithUser,
    });
  }

  async update(id: string, data: Prisma.VisitorUpdateInput) {
    return prisma.visitor.update({
      where: { id },
      data,
      ...visitorWithUser,
    });
  }

  async delete(id: string) {
    return prisma.visitor.delete({ where: { id } });
  }
}

export const visitorRepository = new VisitorRepository();

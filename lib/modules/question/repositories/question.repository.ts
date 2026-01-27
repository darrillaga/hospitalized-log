import { prisma } from "@/lib/db";
import { Prisma, QuestionStatus } from "@prisma/client";

const questionWithRelations = {
  include: {
    createdBy: {
      select: { id: true, name: true, image: true },
    },
    answeredBy: {
      select: { id: true, name: true },
    },
  },
} as const;

const questionWithCreator = {
  include: {
    createdBy: {
      select: { id: true, name: true, image: true },
    },
  },
} as const;

class QuestionRepository {
  async findMany(filters: { patientId: string; status?: string }) {
    return prisma.question.findMany({
      where: {
        patientId: filters.patientId,
        ...(filters.status && { status: filters.status as QuestionStatus }),
      },
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
      ...questionWithRelations,
    });
  }

  async findById(id: string) {
    return prisma.question.findUnique({
      where: { id },
      ...questionWithRelations,
    });
  }

  async create(data: Prisma.QuestionUncheckedCreateInput) {
    return prisma.question.create({
      data,
      ...questionWithCreator,
    });
  }

  async update(id: string, data: Prisma.QuestionUpdateInput) {
    return prisma.question.update({
      where: { id },
      data,
      ...questionWithRelations,
    });
  }

  async delete(id: string) {
    return prisma.question.delete({ where: { id } });
  }
}

export const questionRepository = new QuestionRepository();

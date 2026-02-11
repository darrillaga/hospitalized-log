import { prisma } from "@/lib/db";
import { Prisma } from "@prisma/client";

// Include author in all queries
const noteWithAuthor = {
  include: {
    author: {
      select: { id: true, name: true, image: true },
    },
  },
} as const;

// Extended include for single note (includes patient info)
const noteWithAuthorAndPatient = {
  include: {
    author: {
      select: { id: true, name: true, image: true },
    },
    patient: {
      select: { id: true, name: true },
    },
  },
} as const;

class NoteRepository {
  async findMany(filters: { patientId: string; skip?: number; take?: number }) {
    return prisma.note.findMany({
      where: { patientId: filters.patientId },
      orderBy: { createdAt: "desc" },
      skip: filters.skip,
      take: filters.take,
      ...noteWithAuthor,
    });
  }

  async findById(id: string) {
    return prisma.note.findUnique({
      where: { id },
      ...noteWithAuthorAndPatient,
    });
  }

  async create(data: Prisma.NoteUncheckedCreateInput) {
    return prisma.note.create({
      data,
      ...noteWithAuthor,
    });
  }

  async update(id: string, data: Prisma.NoteUpdateInput) {
    return prisma.note.update({
      where: { id },
      data,
      ...noteWithAuthor,
    });
  }

  async delete(id: string) {
    return prisma.note.delete({
      where: { id },
    });
  }

  async count(filters: { patientId: string }) {
    return prisma.note.count({
      where: { patientId: filters.patientId },
    });
  }

  async createManySkipDuplicates(data: Prisma.NoteCreateManyInput[]) {
    return prisma.note.createMany({
      data,
      skipDuplicates: true,
    });
  }
}

export const noteRepository = new NoteRepository();

import { prisma } from "@/lib/db";
import { PatientRole } from "@prisma/client";

const memberWithUser = {
  include: {
    user: {
      select: { id: true, name: true, email: true, image: true },
    },
  },
} as const;

class MemberRepository {
  async findByPatientId(patientId: string) {
    return prisma.userPatient.findMany({
      where: { patientId },
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
      ...memberWithUser,
    });
  }

  async findById(id: string, patientId: string) {
    return prisma.userPatient.findFirst({
      where: { id, patientId },
      ...memberWithUser,
    });
  }

  async create(data: { userId: string; patientId: string; role: PatientRole }) {
    return prisma.userPatient.create({
      data: {
        userId: data.userId,
        patientId: data.patientId,
        role: data.role,
        isPrimary: false,
      },
      ...memberWithUser,
    });
  }

  async updateRole(id: string, role: PatientRole) {
    return prisma.userPatient.update({
      where: { id },
      data: { role },
      ...memberWithUser,
    });
  }

  async delete(id: string) {
    return prisma.userPatient.delete({
      where: { id },
    });
  }

  async countByPatientId(patientId: string) {
    return prisma.userPatient.count({
      where: { patientId },
    });
  }

  async countOwners(patientId: string) {
    return prisma.userPatient.count({
      where: { patientId, role: "OWNER" },
    });
  }

  async existsByEmail(email: string, patientId: string) {
    const record = await prisma.userPatient.findFirst({
      where: {
        patientId,
        user: { email },
      },
    });
    return !!record;
  }

  async searchUsers(query: string, patientId: string) {
    // Find existing member user IDs to exclude
    const existingMembers = await prisma.userPatient.findMany({
      where: { patientId },
      select: { userId: true },
    });
    const excludeUserIds = existingMembers.map((m) => m.userId);

    return prisma.user.findMany({
      where: {
        id: { notIn: excludeUserIds },
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { email: { contains: query, mode: "insensitive" } },
        ],
      },
      select: { id: true, name: true, email: true, image: true },
      take: 10,
    });
  }
}

export const memberRepository = new MemberRepository();

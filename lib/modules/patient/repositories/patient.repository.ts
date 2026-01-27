import { prisma } from "@/lib/db";
import { Prisma } from "@prisma/client";

const patientWithContacts = {
  include: {
    emergencyContacts: true,
  },
} as const;

class PatientRepository {
  async findById(id: string) {
    return prisma.patient.findUnique({
      where: { id },
      ...patientWithContacts,
    });
  }

  async create(data: Prisma.PatientUncheckedCreateInput) {
    return prisma.patient.create({
      data,
      ...patientWithContacts,
    });
  }

  async update(id: string, data: Prisma.PatientUpdateInput) {
    return prisma.patient.update({
      where: { id },
      data,
      ...patientWithContacts,
    });
  }

  async delete(id: string) {
    return prisma.patient.delete({ where: { id } });
  }

  // User-Patient relationship methods
  async findPrimaryPatientId(userId: string): Promise<string | null> {
    const primary = await prisma.userPatient.findFirst({
      where: { userId, isPrimary: true },
      select: { patientId: true },
    });
    if (primary) return primary.patientId;

    const first = await prisma.userPatient.findFirst({
      where: { userId },
      orderBy: { createdAt: "asc" },
      select: { patientId: true },
    });
    return first?.patientId ?? null;
  }

  async findUserPatients(userId: string) {
    const userPatients = await prisma.userPatient.findMany({
      where: { userId },
      include: { patient: true },
      orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
    });
    return userPatients.map((up) => ({
      ...up.patient,
      role: up.role,
      isPrimary: up.isPrimary,
    }));
  }

  async canCreatePatient(userId: string) {
    const featureFlags = await prisma.featureFlag.findUnique({
      where: { userId },
    });
    const maxPatients = featureFlags?.maxPatients ?? 1;
    const currentCount = await prisma.userPatient.count({
      where: { userId, role: "OWNER" },
    });
    return { canCreate: currentCount < maxPatients, currentCount, maxPatients };
  }

  async createPatientWithOwner(
    data: Prisma.PatientUncheckedCreateInput,
    userId: string
  ) {
    return prisma.$transaction(async (tx) => {
      const patient = await tx.patient.create({
        data,
        ...patientWithContacts,
      });

      const existingCount = await tx.userPatient.count({
        where: { userId },
      });

      await tx.userPatient.create({
        data: {
          userId,
          patientId: patient.id,
          role: "OWNER",
          isPrimary: existingCount === 0,
        },
      });

      return patient;
    });
  }

  async setPrimaryPatient(userId: string, patientId: string) {
    await prisma.userPatient.updateMany({
      where: { userId, patientId: { not: patientId } },
      data: { isPrimary: false },
    });
    await prisma.userPatient.update({
      where: { userId_patientId: { userId, patientId } },
      data: { isPrimary: true },
    });
  }

  async getUserPatientAccess(userId: string, patientId: string) {
    return prisma.userPatient.findUnique({
      where: { userId_patientId: { userId, patientId } },
    });
  }

  async reassignPrimaryAfterDelete(userId: string) {
    const remaining = await prisma.userPatient.findFirst({
      where: { userId },
      orderBy: { createdAt: "asc" },
    });
    if (remaining) {
      await prisma.userPatient.update({
        where: { userId_patientId: { userId, patientId: remaining.patientId } },
        data: { isPrimary: true },
      });
    }
    return remaining;
  }

  // Emergency contacts
  async createContact(data: Prisma.EmergencyContactUncheckedCreateInput) {
    return prisma.emergencyContact.create({ data });
  }

  async findContactById(id: string) {
    return prisma.emergencyContact.findUnique({ where: { id } });
  }

  async deleteContact(id: string) {
    return prisma.emergencyContact.delete({ where: { id } });
  }
}

export const patientRepository = new PatientRepository();

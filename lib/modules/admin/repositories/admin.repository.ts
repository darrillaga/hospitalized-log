import { prisma } from "@/lib/db";

class AdminRepository {
  // Whitelist
  async findAllWhitelistEntries() {
    return prisma.whitelistEntry.findMany({
      orderBy: { createdAt: "desc" },
    });
  }

  async findWhitelistByEmail(email: string) {
    return prisma.whitelistEntry.findUnique({
      where: { email },
    });
  }

  async findWhitelistById(id: string) {
    return prisma.whitelistEntry.findUnique({
      where: { id },
    });
  }

  async createWhitelistEntry(data: {
    email: string;
    approvedBy: string;
  }) {
    return prisma.whitelistEntry.create({
      data: {
        email: data.email,
        approved: true,
        approvedBy: data.approvedBy,
        approvedAt: new Date(),
      },
    });
  }

  async deleteWhitelistEntry(id: string) {
    return prisma.whitelistEntry.delete({ where: { id } });
  }

  // Feature flags
  async findAllUsersWithFlags() {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        featureFlags: true,
      },
      orderBy: { email: "asc" },
    });

    return users.map((user) => ({
      ...user,
      featureFlags: user.featureFlags[0] ?? null,
    }));
  }

  async findUserById(id: string) {
    return prisma.user.findUnique({ where: { id } });
  }

  async upsertFeatureFlags(
    userId: string,
    data: {
      isPremium?: boolean;
      premiumUntil?: Date | null;
      maxPatients?: number;
      aiChat?: boolean;
      aiAutoExtract?: boolean;
      aiRecap?: boolean;
      whatsappNotifications?: boolean;
      multiPatient?: boolean;
      unlimitedMembers?: boolean;
    }
  ) {
    return prisma.featureFlag.upsert({
      where: { userId },
      update: data,
      create: {
        userId,
        isPremium: data.isPremium ?? false,
        premiumUntil: data.premiumUntil ?? null,
        maxPatients: data.maxPatients ?? 1,
        aiChat: data.aiChat ?? false,
        aiAutoExtract: data.aiAutoExtract ?? false,
        aiRecap: data.aiRecap ?? false,
        whatsappNotifications: data.whatsappNotifications ?? false,
        multiPatient: data.multiPatient ?? false,
        unlimitedMembers: data.unlimitedMembers ?? false,
      },
    });
  }
}

export const adminRepository = new AdminRepository();

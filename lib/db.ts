import { PrismaClient } from "@prisma/client";
import { createAuditExtension } from "@/lib/modules/audit/extensions/audit.extension";

const globalForPrisma = globalThis as unknown as {
  prismaBase: PrismaClient | undefined;
};

/** Raw PrismaClient without extensions — used internally by audit writer */
export const prismaBase =
  globalForPrisma.prismaBase ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prismaBase = prismaBase;

/** Extended PrismaClient with audit logging — use this throughout the app */
export const prisma = prismaBase.$extends(createAuditExtension(prismaBase));

export default prisma;

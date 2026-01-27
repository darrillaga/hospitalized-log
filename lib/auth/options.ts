import { PrismaAdapter } from "@auth/prisma-adapter";
import { type NextAuthOptions } from "next-auth";
import { type Adapter } from "next-auth/adapters";
import GoogleProvider from "next-auth/providers/google";
import { prisma } from "@/lib/db";
import { isPremiumEmail } from "@/lib/admin";
import { runWithAuditContext } from "@/lib/modules/audit/services/audit-context.service";

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as Adapter,
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
  ],
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/es/login",
    error: "/es/login",
  },
  callbacks: {
    async signIn({ user }) {
      // Check if user email is whitelisted
      if (!user.email) {
        return false;
      }

      const whitelistEntry = await prisma.whitelistEntry.findUnique({
        where: { email: user.email.toLowerCase() },
      });

      if (!whitelistEntry || !whitelistEntry.approved) {
        return "/unauthorized";
      }

      // Wrap mutations in audit context
      return runWithAuditContext(
        {
          userId: user.id ?? null,
          userEmail: user.email ?? null,
          source: "AUTH",
          requestPath: "/api/auth/callback",
        },
        async () => {
          // Auto-assign invited users to the patient
          if (whitelistEntry.invitedForPatientId && whitelistEntry.invitedRole && user.id) {
            try {
              await prisma.userPatient.upsert({
                where: {
                  userId_patientId: {
                    userId: user.id,
                    patientId: whitelistEntry.invitedForPatientId,
                  },
                },
                update: {},
                create: {
                  userId: user.id,
                  patientId: whitelistEntry.invitedForPatientId,
                  role: whitelistEntry.invitedRole,
                  isPrimary: false,
                },
              });

              // Clear invitation fields
              await prisma.whitelistEntry.update({
                where: { id: whitelistEntry.id },
                data: {
                  invitedForPatientId: null,
                  invitedRole: null,
                  invitedByUserId: null,
                },
              });
            } catch {
              // Don't block sign-in if auto-assignment fails
              console.error("Failed to auto-assign invited user to patient");
            }
          }

          // Auto-provision premium status for designated emails
          if (user.id && isPremiumEmail(user.email!)) {
            await prisma.featureFlag.upsert({
              where: { userId: user.id },
              update: {
                isPremium: true,
                aiChat: true,
                aiAutoExtract: true,
                aiRecap: true,
                whatsappNotifications: true,
                multiPatient: true,
                unlimitedMembers: true,
                maxPatients: 10,
              },
              create: {
                userId: user.id,
                isPremium: true,
                aiChat: true,
                aiAutoExtract: true,
                aiRecap: true,
                whatsappNotifications: true,
                multiPatient: true,
                unlimitedMembers: true,
                maxPatients: 10,
              },
            });
          }

          return true;
        }
      );
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.name = user.name;
        token.picture = user.image;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
};

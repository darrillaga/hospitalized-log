import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/db";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  let locale = "es";
  try {
    const session = await getServerSession(authOptions);
    locale = (await params).locale;

    // If not logged in, redirect to login
    if (!session?.user?.email) {
      redirect(`/${locale}/login`);
    }

    // Get user and their primary patient
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      include: {
        patients: {
          orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
          take: 1,
          include: { patient: true },
        },
      },
    });

    // If user has a patient, redirect to that patient's dashboard
    if (user?.patients[0]) {
      redirect(`/${locale}/p/${user.patients[0].patientId}/dashboard`);
    }

    // If no patients, redirect to patients list to create one
    redirect(`/${locale}/patients`);
  } catch (error) {
    // Re-throw Next.js redirect errors (they use throw internally)
    if (
      error instanceof Error &&
      "digest" in error &&
      typeof (error as { digest: unknown }).digest === "string" &&
      (error as { digest: string }).digest.startsWith("NEXT_REDIRECT")
    ) {
      throw error;
    }
    console.error("[HomePage] Server component error:", error);
    throw error;
  }
}

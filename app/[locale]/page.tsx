import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/db";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const session = await getServerSession(authOptions);
  const { locale } = await params;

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
}

import { redirect, notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/db";
import { PatientProvider, type PatientWithRole } from "@/components/providers/patient-provider";

interface PatientLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string; patientId: string }>;
}

export default async function PatientLayout({ children, params }: PatientLayoutProps) {
  const { locale, patientId } = await params;

  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    redirect(`/${locale}/login`);
  }

  // Get user
  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  });

  if (!user) {
    redirect(`/${locale}/login`);
  }

  // Validate user has access to this patient
  const userPatient = await prisma.userPatient.findUnique({
    where: {
      userId_patientId: {
        userId: user.id,
        patientId,
      },
    },
    include: {
      patient: true,
    },
  });

  if (!userPatient) {
    notFound();
  }

  // Get all patients for the user (for the patient selector)
  const userPatients = await prisma.userPatient.findMany({
    where: { userId: user.id },
    include: { patient: true },
    orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
  });

  // Transform to PatientWithRole format
  const currentPatient: PatientWithRole = {
    id: userPatient.patient.id,
    name: userPatient.patient.name,
    roomNumber: userPatient.patient.roomNumber,
    floor: userPatient.patient.floor,
    hospital: userPatient.patient.hospital,
    admissionDate: userPatient.patient.admissionDate.toISOString(),
    createdAt: userPatient.patient.createdAt.toISOString(),
    updatedAt: userPatient.patient.updatedAt.toISOString(),
    role: userPatient.role,
    isPrimary: userPatient.isPrimary,
  };

  const allPatients: PatientWithRole[] = userPatients.map((up) => ({
    id: up.patient.id,
    name: up.patient.name,
    roomNumber: up.patient.roomNumber,
    floor: up.patient.floor,
    hospital: up.patient.hospital,
    admissionDate: up.patient.admissionDate.toISOString(),
    createdAt: up.patient.createdAt.toISOString(),
    updatedAt: up.patient.updatedAt.toISOString(),
    role: up.role,
    isPrimary: up.isPrimary,
  }));

  return (
    <PatientProvider initialPatient={currentPatient} initialPatients={allPatients}>
      {children}
    </PatientProvider>
  );
}

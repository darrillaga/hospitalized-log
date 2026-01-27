import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/db";
import { PatientRole } from "@prisma/client";

export async function getAuthenticatedUser() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  });

  return user;
}

export function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

export function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export function notFound(message = "Not found") {
  return NextResponse.json({ error: message }, { status: 404 });
}

export function forbidden(message = "Access denied") {
  return NextResponse.json({ error: message }, { status: 403 });
}

export function serverError(message = "Internal server error") {
  console.error(message);
  return NextResponse.json({ error: message }, { status: 500 });
}

/**
 * Validates that a user has access to a specific patient
 * @param userId - The user's ID
 * @param patientId - The patient's ID
 * @param requiredRole - Optional minimum role required (VIEWER < CAREGIVER < OWNER)
 * @returns The UserPatient record if access is granted, null otherwise
 */
export async function validatePatientAccess(
  userId: string,
  patientId: string,
  requiredRole?: PatientRole
) {
  const userPatient = await prisma.userPatient.findUnique({
    where: {
      userId_patientId: {
        userId,
        patientId,
      },
    },
    include: {
      patient: true,
    },
  });

  if (!userPatient) {
    return null;
  }

  // If a required role is specified, check role hierarchy
  if (requiredRole) {
    const roleHierarchy: Record<PatientRole, number> = {
      VIEWER: 1,
      CAREGIVER: 2,
      OWNER: 3,
    };

    if (roleHierarchy[userPatient.role] < roleHierarchy[requiredRole]) {
      return null;
    }
  }

  return userPatient;
}

/**
 * Checks if a user can create a new patient based on their limits
 * @param userId - The user's ID
 * @returns Object with canCreate boolean and current/max counts
 */
export async function canCreatePatient(userId: string) {
  // Get user's feature flags
  const featureFlags = await prisma.featureFlag.findUnique({
    where: { userId },
  });

  const maxPatients = featureFlags?.maxPatients ?? 1;

  // Count user's current patients where they are the owner
  const currentCount = await prisma.userPatient.count({
    where: {
      userId,
      role: "OWNER",
    },
  });

  return {
    canCreate: currentCount < maxPatients,
    currentCount,
    maxPatients,
  };
}

/**
 * Gets the user's primary patient ID, or their first patient if no primary is set
 * @param userId - The user's ID
 * @returns The primary patient ID or null if no patients
 */
export async function getPrimaryPatientId(userId: string): Promise<string | null> {
  // First try to find the primary patient
  const primaryPatient = await prisma.userPatient.findFirst({
    where: {
      userId,
      isPrimary: true,
    },
    select: {
      patientId: true,
    },
  });

  if (primaryPatient) {
    return primaryPatient.patientId;
  }

  // Fall back to the first patient (oldest by creation)
  const firstPatient = await prisma.userPatient.findFirst({
    where: {
      userId,
    },
    orderBy: {
      createdAt: "asc",
    },
    select: {
      patientId: true,
    },
  });

  return firstPatient?.patientId ?? null;
}

/**
 * Gets all patients for a user
 * @param userId - The user's ID
 * @returns Array of patients with role information
 */
export async function getUserPatients(userId: string) {
  const userPatients = await prisma.userPatient.findMany({
    where: {
      userId,
    },
    include: {
      patient: true,
    },
    orderBy: [
      { isPrimary: "desc" },
      { createdAt: "asc" },
    ],
  });

  return userPatients.map((up) => ({
    ...up.patient,
    role: up.role,
    isPrimary: up.isPrimary,
  }));
}

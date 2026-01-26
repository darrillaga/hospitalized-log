import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthenticatedUser, unauthorized, badRequest, serverError } from "@/lib/api-utils";

const createPatientSchema = z.object({
  name: z.string().min(1),
  roomNumber: z.string().optional(),
  floor: z.string().optional(),
  hospital: z.string().min(1),
  admissionDate: z.string().datetime(),
});

const updatePatientSchema = z.object({
  name: z.string().min(1).optional(),
  roomNumber: z.string().optional(),
  floor: z.string().optional(),
  hospital: z.string().min(1).optional(),
  admissionDate: z.string().datetime().optional(),
});

// GET /api/patient - Get the current patient (first one for now)
export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    // For now, get the first patient (single patient per account in free tier)
    const patient = await prisma.patient.findFirst({
      include: {
        emergencyContacts: true,
      },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({ patient });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to fetch patient");
  }
}

// POST /api/patient - Create a new patient
export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const body = await request.json();
    const result = createPatientSchema.safeParse(body);

    if (!result.success) {
      return badRequest(result.error.issues[0]?.message ?? "Invalid input");
    }

    const { name, roomNumber, floor, hospital, admissionDate } = result.data;

    const patient = await prisma.patient.create({
      data: {
        name,
        roomNumber,
        floor,
        hospital,
        admissionDate: new Date(admissionDate),
      },
      include: {
        emergencyContacts: true,
      },
    });

    return NextResponse.json(patient, { status: 201 });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to create patient");
  }
}

// PUT /api/patient - Update the current patient
export async function PUT(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const body = await request.json();
    const result = updatePatientSchema.safeParse(body);

    if (!result.success) {
      return badRequest(result.error.issues[0]?.message ?? "Invalid input");
    }

    // Get the current patient
    const currentPatient = await prisma.patient.findFirst({
      orderBy: { createdAt: "asc" },
    });

    if (!currentPatient) {
      return badRequest("No patient found");
    }

    const { name, roomNumber, floor, hospital, admissionDate } = result.data;

    const patient = await prisma.patient.update({
      where: { id: currentPatient.id },
      data: {
        ...(name !== undefined && { name }),
        ...(roomNumber !== undefined && { roomNumber }),
        ...(floor !== undefined && { floor }),
        ...(hospital !== undefined && { hospital }),
        ...(admissionDate !== undefined && { admissionDate: new Date(admissionDate) }),
      },
      include: {
        emergencyContacts: true,
      },
    });

    return NextResponse.json(patient);
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to update patient");
  }
}

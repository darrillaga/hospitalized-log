import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthenticatedUser, unauthorized, badRequest, serverError } from "@/lib/api-utils";

const createMedicationSchema = z.object({
  patientId: z.string().min(1),
  name: z.string().min(1),
  dosage: z.string().min(1),
  frequency: z.string().min(1),
  startDate: z.string().datetime(),
  endDate: z.string().datetime().optional(),
});

// GET /api/medications - List all medications for a patient
export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const searchParams = request.nextUrl.searchParams;
    const patientId = searchParams.get("patientId");
    const activeOnly = searchParams.get("active") === "true";

    if (!patientId) {
      return badRequest("Patient ID is required");
    }

    const medications = await prisma.medication.findMany({
      where: {
        patientId,
        ...(activeOnly && { active: true }),
      },
      orderBy: { createdAt: "desc" },
      include: {
        logs: {
          orderBy: { administeredAt: "desc" },
          take: 5,
          include: {
            administeredByUser: {
              select: { id: true, name: true },
            },
          },
        },
      },
    });

    return NextResponse.json({ medications });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to fetch medications");
  }
}

// POST /api/medications - Create a new medication
export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const body = await request.json();
    const result = createMedicationSchema.safeParse(body);

    if (!result.success) {
      return badRequest(result.error.issues[0]?.message ?? "Invalid input");
    }

    const { patientId, name, dosage, frequency, startDate, endDate } = result.data;

    const medication = await prisma.medication.create({
      data: {
        patientId,
        name,
        dosage,
        frequency,
        startDate: new Date(startDate),
        endDate: endDate ? new Date(endDate) : null,
      },
    });

    return NextResponse.json(medication, { status: 201 });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to create medication");
  }
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthenticatedUser, unauthorized, badRequest, serverError } from "@/lib/api-utils";

const createRoundSchema = z.object({
  patientId: z.string().min(1),
  doctorName: z.string().min(1),
  specialty: z.string().optional(),
  notes: z.string().min(1),
  scheduledAt: z.string().datetime().optional(),
  completedAt: z.string().datetime().optional(),
});

// GET /api/rounds - List all rounds for a patient
export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const searchParams = request.nextUrl.searchParams;
    const patientId = searchParams.get("patientId");
    const type = searchParams.get("type"); // "past" | "scheduled" | "all"

    if (!patientId) {
      return badRequest("Patient ID is required");
    }

    const now = new Date();

    let whereClause: {
      patientId: string;
      completedAt?: { not: null } | null;
      scheduledAt?: { gte: Date } | null;
    } = { patientId };

    if (type === "past") {
      whereClause.completedAt = { not: null };
    } else if (type === "scheduled") {
      whereClause.completedAt = null;
      whereClause.scheduledAt = { gte: now };
    }

    const rounds = await prisma.medicalRound.findMany({
      where: whereClause,
      orderBy: [
        { scheduledAt: "asc" },
        { completedAt: "desc" },
        { createdAt: "desc" },
      ],
      include: {
        createdBy: {
          select: { id: true, name: true, image: true },
        },
      },
    });

    return NextResponse.json({ rounds });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to fetch rounds");
  }
}

// POST /api/rounds - Create a new medical round
export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const body = await request.json();
    const result = createRoundSchema.safeParse(body);

    if (!result.success) {
      return badRequest(result.error.issues[0]?.message ?? "Invalid input");
    }

    const { patientId, doctorName, specialty, notes, scheduledAt, completedAt } = result.data;

    // Verify patient exists
    const patient = await prisma.patient.findUnique({
      where: { id: patientId },
    });

    if (!patient) {
      return badRequest("Patient not found");
    }

    const round = await prisma.medicalRound.create({
      data: {
        patientId,
        doctorName,
        specialty,
        notes,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
        completedAt: completedAt ? new Date(completedAt) : null,
        createdById: user.id,
      },
      include: {
        createdBy: {
          select: { id: true, name: true, image: true },
        },
      },
    });

    return NextResponse.json(round, { status: 201 });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to create round");
  }
}

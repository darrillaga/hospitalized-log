import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthenticatedUser, unauthorized, badRequest, serverError } from "@/lib/api-utils";

const vitalSignTypes = ["BLOOD_PRESSURE", "TEMPERATURE", "OXYGEN", "HEART_RATE", "PAIN_LEVEL"] as const;

const createVitalSchema = z.object({
  patientId: z.string().min(1),
  type: z.enum(vitalSignTypes),
  value: z.string().min(1),
  unit: z.string().min(1),
  notes: z.string().optional(),
  recordedAt: z.string().datetime().optional(),
});

// GET /api/vitals - List vital signs for a patient
export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const searchParams = request.nextUrl.searchParams;
    const patientId = searchParams.get("patientId");
    const type = searchParams.get("type");
    const limit = parseInt(searchParams.get("limit") ?? "50", 10);

    if (!patientId) {
      return badRequest("Patient ID is required");
    }

    const vitals = await prisma.vitalSign.findMany({
      where: {
        patientId,
        ...(type && { type: type as typeof vitalSignTypes[number] }),
      },
      orderBy: { recordedAt: "desc" },
      take: limit,
      include: {
        recordedByUser: {
          select: { id: true, name: true },
        },
      },
    });

    return NextResponse.json({ vitals });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to fetch vitals");
  }
}

// POST /api/vitals - Record a vital sign
export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const body = await request.json();
    const result = createVitalSchema.safeParse(body);

    if (!result.success) {
      return badRequest(result.error.issues[0]?.message ?? "Invalid input");
    }

    const { patientId, type, value, unit, notes, recordedAt } = result.data;

    const vital = await prisma.vitalSign.create({
      data: {
        patientId,
        type,
        value,
        unit,
        notes,
        recordedBy: user.id,
        recordedAt: recordedAt ? new Date(recordedAt) : new Date(),
      },
      include: {
        recordedByUser: {
          select: { id: true, name: true },
        },
      },
    });

    return NextResponse.json(vital, { status: 201 });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to record vital sign");
  }
}

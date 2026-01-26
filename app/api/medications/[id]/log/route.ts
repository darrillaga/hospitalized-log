import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthenticatedUser, unauthorized, badRequest, notFound, serverError } from "@/lib/api-utils";

interface RouteParams {
  params: Promise<{ id: string }>;
}

const createLogSchema = z.object({
  notes: z.string().optional(),
  administeredAt: z.string().datetime().optional(),
});

// GET /api/medications/[id]/log - Get medication logs
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const { id } = await params;

    const medication = await prisma.medication.findUnique({
      where: { id },
    });

    if (!medication) {
      return notFound("Medication not found");
    }

    const logs = await prisma.medicationLog.findMany({
      where: { medicationId: id },
      orderBy: { administeredAt: "desc" },
      include: {
        administeredByUser: {
          select: { id: true, name: true, image: true },
        },
      },
    });

    return NextResponse.json({ logs });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to fetch medication logs");
  }
}

// POST /api/medications/[id]/log - Log medication administration
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const { id } = await params;

    const medication = await prisma.medication.findUnique({
      where: { id },
    });

    if (!medication) {
      return notFound("Medication not found");
    }

    const body = await request.json();
    const result = createLogSchema.safeParse(body);

    if (!result.success) {
      return badRequest(result.error.issues[0]?.message ?? "Invalid input");
    }

    const { notes, administeredAt } = result.data;

    const log = await prisma.medicationLog.create({
      data: {
        medicationId: id,
        administeredBy: user.id,
        administeredAt: administeredAt ? new Date(administeredAt) : new Date(),
        notes,
      },
      include: {
        administeredByUser: {
          select: { id: true, name: true, image: true },
        },
      },
    });

    return NextResponse.json(log, { status: 201 });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to log medication");
  }
}

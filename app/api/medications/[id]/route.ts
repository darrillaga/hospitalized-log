import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthenticatedUser, unauthorized, badRequest, notFound, serverError } from "@/lib/api-utils";

interface RouteParams {
  params: Promise<{ id: string }>;
}

const updateMedicationSchema = z.object({
  name: z.string().min(1).optional(),
  dosage: z.string().min(1).optional(),
  frequency: z.string().min(1).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().nullable().optional(),
  active: z.boolean().optional(),
});

// GET /api/medications/[id] - Get a single medication with logs
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const { id } = await params;

    const medication = await prisma.medication.findUnique({
      where: { id },
      include: {
        logs: {
          orderBy: { administeredAt: "desc" },
          include: {
            administeredByUser: {
              select: { id: true, name: true },
            },
          },
        },
      },
    });

    if (!medication) {
      return notFound("Medication not found");
    }

    return NextResponse.json(medication);
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to fetch medication");
  }
}

// PUT /api/medications/[id] - Update a medication
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const { id } = await params;

    const existing = await prisma.medication.findUnique({
      where: { id },
    });

    if (!existing) {
      return notFound("Medication not found");
    }

    const body = await request.json();
    const result = updateMedicationSchema.safeParse(body);

    if (!result.success) {
      return badRequest(result.error.issues[0]?.message ?? "Invalid input");
    }

    const { name, dosage, frequency, startDate, endDate, active } = result.data;

    const medication = await prisma.medication.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(dosage !== undefined && { dosage }),
        ...(frequency !== undefined && { frequency }),
        ...(startDate !== undefined && { startDate: new Date(startDate) }),
        ...(endDate !== undefined && { endDate: endDate ? new Date(endDate) : null }),
        ...(active !== undefined && { active }),
      },
    });

    return NextResponse.json(medication);
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to update medication");
  }
}

// DELETE /api/medications/[id] - Delete a medication
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const { id } = await params;

    const existing = await prisma.medication.findUnique({
      where: { id },
    });

    if (!existing) {
      return notFound("Medication not found");
    }

    await prisma.medication.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to delete medication");
  }
}

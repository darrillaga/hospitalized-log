import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthenticatedUser, unauthorized, badRequest, notFound, serverError } from "@/lib/api-utils";

interface RouteParams {
  params: Promise<{ id: string }>;
}

const updateRoundSchema = z.object({
  doctorName: z.string().min(1).optional(),
  specialty: z.string().optional(),
  notes: z.string().min(1).optional(),
  scheduledAt: z.string().datetime().nullable().optional(),
  completedAt: z.string().datetime().nullable().optional(),
});

// GET /api/rounds/[id] - Get a single round
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const { id } = await params;

    const round = await prisma.medicalRound.findUnique({
      where: { id },
      include: {
        createdBy: {
          select: { id: true, name: true, image: true },
        },
        patient: {
          select: { id: true, name: true },
        },
      },
    });

    if (!round) {
      return notFound("Round not found");
    }

    return NextResponse.json(round);
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to fetch round");
  }
}

// PUT /api/rounds/[id] - Update a round
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const { id } = await params;

    const existing = await prisma.medicalRound.findUnique({
      where: { id },
    });

    if (!existing) {
      return notFound("Round not found");
    }

    const body = await request.json();
    const result = updateRoundSchema.safeParse(body);

    if (!result.success) {
      return badRequest(result.error.issues[0]?.message ?? "Invalid input");
    }

    const { doctorName, specialty, notes, scheduledAt, completedAt } = result.data;

    const round = await prisma.medicalRound.update({
      where: { id },
      data: {
        ...(doctorName !== undefined && { doctorName }),
        ...(specialty !== undefined && { specialty }),
        ...(notes !== undefined && { notes }),
        ...(scheduledAt !== undefined && {
          scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
        }),
        ...(completedAt !== undefined && {
          completedAt: completedAt ? new Date(completedAt) : null,
        }),
      },
      include: {
        createdBy: {
          select: { id: true, name: true, image: true },
        },
      },
    });

    return NextResponse.json(round);
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to update round");
  }
}

// DELETE /api/rounds/[id] - Delete a round
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const { id } = await params;

    const existing = await prisma.medicalRound.findUnique({
      where: { id },
    });

    if (!existing) {
      return notFound("Round not found");
    }

    await prisma.medicalRound.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to delete round");
  }
}

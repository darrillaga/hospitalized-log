import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthenticatedUser, unauthorized, badRequest, notFound, serverError } from "@/lib/api-utils";

interface RouteParams {
  params: Promise<{ id: string }>;
}

const updateVisitorSchema = z.object({
  name: z.string().min(1).optional(),
  relationship: z.string().optional(),
  leftAt: z.string().datetime().nullable().optional(),
  notes: z.string().optional(),
});

// PUT /api/visitors/[id] - Update a visitor (e.g., mark as left)
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const { id } = await params;

    const existing = await prisma.visitor.findUnique({
      where: { id },
    });

    if (!existing) {
      return notFound("Visitor not found");
    }

    const body = await request.json();
    const result = updateVisitorSchema.safeParse(body);

    if (!result.success) {
      return badRequest(result.error.issues[0]?.message ?? "Invalid input");
    }

    const { name, relationship, leftAt, notes } = result.data;

    const visitor = await prisma.visitor.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(relationship !== undefined && { relationship }),
        ...(leftAt !== undefined && { leftAt: leftAt ? new Date(leftAt) : null }),
        ...(notes !== undefined && { notes }),
      },
      include: {
        loggedByUser: {
          select: { id: true, name: true },
        },
      },
    });

    return NextResponse.json(visitor);
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to update visitor");
  }
}

// DELETE /api/visitors/[id] - Delete a visitor entry
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const { id } = await params;

    const existing = await prisma.visitor.findUnique({
      where: { id },
    });

    if (!existing) {
      return notFound("Visitor not found");
    }

    await prisma.visitor.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to delete visitor");
  }
}

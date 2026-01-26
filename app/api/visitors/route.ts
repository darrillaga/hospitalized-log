import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthenticatedUser, unauthorized, badRequest, serverError } from "@/lib/api-utils";

const createVisitorSchema = z.object({
  patientId: z.string().min(1),
  name: z.string().min(1),
  relationship: z.string().optional(),
  visitedAt: z.string().datetime().optional(),
  notes: z.string().optional(),
});

// GET /api/visitors - List visitors for a patient
export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const searchParams = request.nextUrl.searchParams;
    const patientId = searchParams.get("patientId");
    const limit = parseInt(searchParams.get("limit") ?? "50", 10);

    if (!patientId) {
      return badRequest("Patient ID is required");
    }

    const visitors = await prisma.visitor.findMany({
      where: { patientId },
      orderBy: { visitedAt: "desc" },
      take: limit,
      include: {
        loggedByUser: {
          select: { id: true, name: true },
        },
      },
    });

    return NextResponse.json({ visitors });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to fetch visitors");
  }
}

// POST /api/visitors - Log a visitor
export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const body = await request.json();
    const result = createVisitorSchema.safeParse(body);

    if (!result.success) {
      return badRequest(result.error.issues[0]?.message ?? "Invalid input");
    }

    const { patientId, name, relationship, visitedAt, notes } = result.data;

    const visitor = await prisma.visitor.create({
      data: {
        patientId,
        name,
        relationship,
        visitedAt: visitedAt ? new Date(visitedAt) : new Date(),
        notes,
        loggedBy: user.id,
      },
      include: {
        loggedByUser: {
          select: { id: true, name: true },
        },
      },
    });

    return NextResponse.json(visitor, { status: 201 });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to log visitor");
  }
}

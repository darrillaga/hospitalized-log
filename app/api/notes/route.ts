import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthenticatedUser, unauthorized, badRequest, serverError } from "@/lib/api-utils";

const createNoteSchema = z.object({
  patientId: z.string().min(1),
  content: z.string().min(1).max(10000),
  type: z.enum(["TEXT", "VOICE"]).default("TEXT"),
  audioUrl: z.string().url().optional(),
});

// GET /api/notes - List notes with pagination
export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorized();

    const searchParams = request.nextUrl.searchParams;
    const patientId = searchParams.get("patientId");
    const page = parseInt(searchParams.get("page") ?? "1");
    const limit = parseInt(searchParams.get("limit") ?? "20");
    const skip = (page - 1) * limit;

    if (!patientId) {
      return badRequest("patientId is required");
    }

    const [notes, total] = await Promise.all([
      prisma.note.findMany({
        where: { patientId },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        include: {
          author: {
            select: { id: true, name: true, image: true },
          },
        },
      }),
      prisma.note.count({ where: { patientId } }),
    ]);

    return NextResponse.json({
      notes,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to fetch notes");
  }
}

// POST /api/notes - Create a new note
export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorized();

    const body = await request.json();
    const result = createNoteSchema.safeParse(body);

    if (!result.success) {
      return badRequest(result.error.issues[0]?.message ?? "Invalid input");
    }

    const { patientId, content, type, audioUrl } = result.data;

    // Verify patient exists
    const patient = await prisma.patient.findUnique({
      where: { id: patientId },
    });

    if (!patient) {
      return badRequest("Patient not found");
    }

    const note = await prisma.note.create({
      data: {
        patientId,
        authorId: user.id,
        content,
        type,
        audioUrl,
      },
      include: {
        author: {
          select: { id: true, name: true, image: true },
        },
      },
    });

    return NextResponse.json(note, { status: 201 });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to create note");
  }
}

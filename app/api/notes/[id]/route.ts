import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  getAuthenticatedUser,
  unauthorized,
  badRequest,
  notFound,
  serverError,
} from "@/lib/api-utils";

const updateNoteSchema = z.object({
  content: z.string().min(1).max(10000).optional(),
  type: z.enum(["TEXT", "VOICE"]).optional(),
  audioUrl: z.string().url().nullable().optional(),
});

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/notes/[id] - Get a single note
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorized();

    const { id } = await params;

    const note = await prisma.note.findUnique({
      where: { id },
      include: {
        author: {
          select: { id: true, name: true, image: true },
        },
        patient: {
          select: { id: true, name: true },
        },
      },
    });

    if (!note) {
      return notFound("Note not found");
    }

    return NextResponse.json(note);
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to fetch note");
  }
}

// PUT /api/notes/[id] - Update a note
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorized();

    const { id } = await params;
    const body = await request.json();
    const result = updateNoteSchema.safeParse(body);

    if (!result.success) {
      return badRequest(result.error.issues[0]?.message ?? "Invalid input");
    }

    // Check if note exists
    const existingNote = await prisma.note.findUnique({
      where: { id },
    });

    if (!existingNote) {
      return notFound("Note not found");
    }

    const note = await prisma.note.update({
      where: { id },
      data: result.data,
      include: {
        author: {
          select: { id: true, name: true, image: true },
        },
      },
    });

    return NextResponse.json(note);
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to update note");
  }
}

// DELETE /api/notes/[id] - Delete a note
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return unauthorized();

    const { id } = await params;

    // Check if note exists
    const existingNote = await prisma.note.findUnique({
      where: { id },
    });

    if (!existingNote) {
      return notFound("Note not found");
    }

    await prisma.note.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to delete note");
  }
}
